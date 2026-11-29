/**
 * Search index — reads the content collection and builds the cross-site
 * search index `pages/search.tsx` embeds as JSON.
 *
 * Design: list the `content` collection the same way `lib/site-tree.ts` does
 * for nav/footer, then read each body with `readSource` (search does not
 * render the document) and hand the rows to `search-index-core.ts`.
 */
import type { ContentView } from "@takazudo/zfb/content";
import type { SearchDoc } from "@zudo-sg/demo-ui/src/search/search-doc.ts";
import { buildContentSchema } from "./content-schema";
import { buildSearchIndex } from "./search-index-core";

/**
 * Reads the search index from the request's content view.
 *
 * Frontmatter is parsed explicitly at this typed boundary in addition to
 * `zfb check`'s collection-schema validation. A ZodError re-throws (fail the
 * build on bad frontmatter); a missing/empty collection falls through to
 * `[]` — until content exists (#233), an empty index is expected, not a bug.
 */
export async function loadSearchIndex(content: ContentView): Promise<SearchDoc[]> {
  try {
    const rawEntries = await content.list<string, Record<string, unknown>>("content");
    const contentSchema = buildContentSchema();
    const entries = [];
    for (const entry of rawEntries) {
      const source = await content.readSource(entry.ref);
      entries.push({
        slug: entry.id,
        data: contentSchema.parse(entry.data),
        body: source.body,
      });
    }
    return buildSearchIndex(entries);
  } catch (err) {
    if (err instanceof Error && err.name === "ZodError") throw err;
    return [];
  }
}
