import { globSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import ts from "typescript";
import {
  externalCatalogKey,
  slugify,
  validateStoryDescriptors,
  type ExternalCatalogEntry,
  type StoryDescriptor,
} from "@takazudo/zudo-sg/registry";
import {
  thumbnailFromExternalCapture,
  validateExternalCatalogOutputs,
} from "@takazudo/zudo-sg/registry/external-catalog-node";
import {
  isSerializableProps,
  type JsonValue,
  type SerializableProps,
} from "@takazudo/zudo-sg/preview/external-runtime";
import type { StoryControl } from "@takazudo/zudo-sg/stories";

export interface DiscoveryOptions {
  root: string;
  stories: string;
  alias?: Record<string, string>;
  capture?: { width: number; height: number };
}

export interface DiscoveredCatalog {
  descriptors: StoryDescriptor[];
  manifest: ExternalCatalogEntry[];
  loaders: ExternalCatalogEntry["loader"][];
  sources: ExternalCatalogEntry["source"][];
}

function fail(node: ts.Node, message: string): never {
  const file = node.getSourceFile();
  const { line, character } = file.getLineAndCharacterOfPosition(node.getStart());
  throw new Error(`${file.fileName}:${line + 1}:${character + 1} ${message}`);
}

function unwrap(node: ts.Expression): ts.Expression {
  while (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    node = node.expression;
  }
  return node;
}

function literal(node: ts.Expression): JsonValue {
  const value = unwrap(node);
  if (ts.isStringLiteralLike(value)) return value.text;
  if (ts.isNumericLiteral(value)) return Number(value.text);
  if (
    ts.isPrefixUnaryExpression(value) &&
    value.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(value.operand)
  )
    return -Number(value.operand.text);
  if (value.kind === ts.SyntaxKind.NullKeyword) return null;
  if (value.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (value.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isArrayLiteralExpression(value)) return value.elements.map(literal);
  if (ts.isObjectLiteralExpression(value)) return fields(value);
  return fail(
    value,
    "Use inline JSON literals for metadata and props. Put runtime behavior in render or wrapper.",
  );
}

function fields(
  node: ts.Expression,
  runtime: readonly string[] = [],
  required?: string,
): SerializableProps {
  const value = unwrap(node);
  if (!ts.isObjectLiteralExpression(value)) return fail(node, "Expected an inline object literal");
  const entries = new Map<string, JsonValue>();
  const names = new Set<string>();
  for (const field of value.properties) {
    if (
      !field.name ||
      !(
        ts.isIdentifier(field.name) ||
        ts.isStringLiteral(field.name) ||
        ts.isNumericLiteral(field.name)
      )
    ) {
      return fail(field, "Use explicit keys, without spreads or computed properties");
    }
    const name = field.name.text;
    if (names.has(name)) return fail(field, `Duplicate property ${name}`);
    names.add(name);
    if (runtime.includes(name)) continue;
    if (!ts.isPropertyAssignment(field))
      return fail(field, `Provide an inline JSON value for ${name}`);
    entries.set(name, literal(field.initializer));
  }
  if (required && !names.has(required)) return fail(node, `Expected a ${required} field`);
  const result = Object.fromEntries(entries);
  if (!isSerializableProps(result))
    return fail(node, "Metadata must contain only safe, serializable JSON data");
  return result;
}

function controlsFor(
  node: ts.Node,
  controls: JsonValue | undefined,
  props: JsonValue | undefined,
): StoryControl[] {
  if (!isSerializableProps(props)) return fail(node, "Expected variant props to be a JSON object");
  if (!isSerializableProps(controls))
    return fail(node, "Expected controls to be an object keyed by prop");
  return Object.entries(controls).map(([prop, control]): StoryControl => {
    if (!isSerializableProps(control)) return fail(node, `Invalid control for ${prop}`);
    const label = control.label ?? prop;
    const defaultValue = props[prop];
    if (typeof label !== "string") return fail(node, `Invalid label for ${prop}`);
    const { type, options } = control;
    if (type === "boolean" && typeof defaultValue === "boolean")
      return { type, prop, label, defaultValue };
    if ((type === "text" || type === "color") && typeof defaultValue === "string") {
      return { type, prop, label, defaultValue };
    }
    if (
      type === "select" &&
      typeof defaultValue === "string" &&
      Array.isArray(options) &&
      options.every((option): option is string => typeof option === "string") &&
      options.includes(defaultValue)
    ) {
      return { type, prop, label, options, defaultValue };
    }
    if (type === "number" && typeof defaultValue === "number") {
      const result: StoryControl = { type, prop, label, defaultValue };
      for (const key of ["min", "max", "step"] as const) {
        const number = control[key];
        if (number === undefined) continue;
        if (typeof number !== "number" || (key === "step" && number <= 0))
          return fail(node, `Invalid ${prop}.${key}`);
        result[key] = number;
      }
      if (control.ui === "range" || control.ui === "input") result.ui = control.ui;
      else if (control.ui !== undefined) return fail(node, `Invalid ${prop}.ui`);
      return result;
    }
    return fail(node, `Invalid control or missing/mismatched initial props.${prop}`);
  });
}

function readStory(sourcePath: string, code: string, capture: DiscoveryOptions["capture"]) {
  const file = ts.createSourceFile(
    sourcePath,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const options = { noLib: true, noResolve: true };
  const program = ts.createProgram([sourcePath], options, {
    ...ts.createCompilerHost(options),
    getSourceFile: () => file,
  });
  const diagnostic = program.getSyntacticDiagnostics(file)[0];
  if (diagnostic) {
    const { line, character } = file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
    throw new Error(
      `${sourcePath}:${line + 1}:${character + 1} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`,
    );
  }
  const definition = file.statements.find(ts.isExportAssignment);
  const call = definition && unwrap(definition.expression);
  if (
    !call ||
    !ts.isCallExpression(call) ||
    !ts.isIdentifier(call.expression) ||
    call.expression.text !== "defineStory" ||
    call.arguments.length !== 1
  ) {
    return fail(file, "Expected export default defineStory({ title, component, ... })");
  }
  const meta = fields(call.arguments[0]!, ["component", "wrapper"], "component");
  if (typeof meta.title !== "string") return fail(call, "Expected a story title");
  const parts = meta.title.split("/");
  const title = parts.pop()!.trim();
  const slug = meta.slug ?? slugify(title);
  if (typeof slug !== "string" || !slug) return fail(call, "Provide a non-empty slug");
  const rows: ExternalCatalogEntry[] = [];
  const variants = [];
  for (const statement of file.statements) {
    if (
      !ts.isVariableStatement(statement) ||
      !statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    )
      continue;
    for (const declaration of statement.declarationList.declarations) {
      if (
        !ts.isIdentifier(declaration.name) ||
        !declaration.initializer ||
        !(statement.declarationList.flags & ts.NodeFlags.Const)
      )
        return fail(declaration, "Use export const for each variant");
      const variant = declaration.name.text;
      const data = fields(declaration.initializer, ["render"]);
      const key = externalCatalogKey(slug, variant);
      const fixture = { module: `./${sourcePath}`, exportName: variant };
      const source = { key, code };
      rows.push({
        slug,
        variant,
        source,
        loader: { ...fixture, key },
        capture: capture
          ? {
              kind: "image",
              key,
              fixture,
              src: `/frame/captures/${slug}/${variant}.png`,
              width: capture.width,
              height: capture.height,
            }
          : { kind: "placeholder", key, note: "Open the interactive preview" },
      });
      variants.push({
        exportName: variant,
        name: data.name ?? variant,
        source,
        controls: controlsFor(
          declaration,
          meta.controls === undefined ? {} : meta.controls,
          data.props,
        ),
      });
    }
  }
  if (!rows[0]) return fail(file, "Expected at least one export const variant");
  return {
    rows,
    descriptor: {
      ...meta,
      id: meta.id ?? slug,
      slug,
      title,
      category: meta.category ?? (parts.join("/") || "Components"),
      sourcePath,
      variants,
      thumbnail: thumbnailFromExternalCapture(rows[0].capture),
    },
  };
}

/** Discover declarations without evaluating the story module or any component imports. */
export function discoverStories({ root, stories, capture }: DiscoveryOptions): DiscoveredCatalog {
  const cwd = realpathSync(root);
  if (isAbsolute(stories) || stories.split(/[\\/]/).includes("..")) {
    throw new Error("Use a stories glob relative to the project root");
  }
  const files = globSync(stories, { cwd, exclude: ["**/node_modules/**", "**/dist/**"] }).sort();
  const catalog = files.map((file) => {
    const path = resolve(cwd, file);
    if (relative(cwd, path).split(sep)[0] === ".." || realpathSync(path) !== path) {
      throw new Error(`Story path must stay inside the project root without symlinks: ${file}`);
    }
    return readStory(relative(cwd, path).split(sep).join("/"), readFileSync(path, "utf8"), capture);
  });
  const descriptors = validateStoryDescriptors(catalog.map(({ descriptor }) => descriptor));
  const manifest = catalog.flatMap(({ rows }) => rows);
  const loaders = manifest.map(({ loader }) => loader);
  const sources = manifest.map(({ source }) => source);
  validateExternalCatalogOutputs({ descriptors, manifest, loaders, sources });
  return { descriptors, manifest, loaders, sources };
}
