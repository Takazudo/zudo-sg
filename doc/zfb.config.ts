import { defineConfig } from "zfb/config";
import { zudoDoc } from "@takazudo/zudo-doc/config";

export default defineConfig(
  zudoDoc({
    port: 4323,
    siteName: "zudo-sg",
    logo: "/img/logo.svg",
    headerBrand: { icon: "/img/brand/zudo-sg-symbol-small.svg" },
    favicon: {
      svg: "/favicon.svg",
      png32: "/favicon-32x32.png",
      png16: "/favicon-16x16.png",
      ico: "/favicon.ico",
    },
    // zudoDoc shallow-merges nested settings, so retain every metadata role.
    metaTags: {
      description: true,
      keywords: false,
      ogImage: "/img/social-card.png",
      ogSiteName: true,
      twitterCard: "summary_large_image",
    },
    siteTreeNavSecondary: ["changelog", "claude"],
    siteUrl: "https://zudo-sg-doc.takazudomodular.com",
    // Explicit since zudo-doc 5.17.0 gated /sitemap.xml on this setting; before that
    // the route was emitted unconditionally and this deployed site shipped one.
    sitemap: true,
    base: "/",
    // Keep zudo-wind scoped to this docs workspace. The repo root is also a
    // pnpm workspace package, but its sources belong to the root site's scan.
    wind: { sources: { rootPackage: false } },
    entryDocSlug: "getting-started",
    llmsTxt: true,
    imageEnlarge: true,
    dynamicPageTransition: true,
    // Agent instructions and workflow skills, published from their shared
    // sources: AGENTS.md (each CLAUDE.md only imports it) and .agents/skills
    // (the .claude/.grok skill entries are generated wrappers). The two
    // hand-written Claude skills are added explicitly. The mount stays
    // /docs/claude/ so existing navigation keeps working.
    docSources: [
      {
        id: "claude",
        title: "Agent instructions",
        mappings: [
          {
            id: "instructions",
            root: "..",
            include: [
              "AGENTS.md",
              "doc/AGENTS.md",
              "packages/demo-ui/AGENTS.md",
              "src/content/AGENTS.md",
            ],
            to: "instructions",
            format: "markdown",
          },
          {
            id: "skills",
            root: "../.agents/skills",
            include: ["*/SKILL.md"],
            to: "skills",
            format: "skill",
          },
          {
            id: "claude-skills",
            root: "../.claude/skills",
            include: ["zudo-doc-design-system/SKILL.md", "zudo-doc-translate/SKILL.md"],
            to: "skills",
            format: "skill",
          },
        ],
      },
    ],
    defaultLocaleOnlyPrefixes: ["/docs/claude/"],
    // Package release history for the published engine (@takazudo/zudo-sg).
    // The postBuild `changelog` plugin regenerates packages/styleguide/CHANGELOG.md
    // from these MDX pages every `pnpm build:doc` — outputFile resolves against
    // this workspace's projectRoot (doc/), so the "../" climbs back to the repo
    // root. #668's /l-make-release run appends the next version's entry here.
    changelogs: [
      {
        sourceDir: "src/content/docs/changelog/zudo-sg",
        outputFile: "../packages/styleguide/CHANGELOG.md",
        packageName: "@takazudo/zudo-sg",
      },
    ],
    headerNav: [
      {
        label: "Getting Started",
        path: "/docs/getting-started",
        categoryMatch: "getting-started",
      },
      {
        label: "Architecture",
        path: "/docs/architecture",
        categoryMatch: "architecture",
      },
      {
        label: "Development",
        path: "/docs/development",
        categoryMatch: "development",
      },
      {
        label: "Reference",
        path: "/docs/reference",
        categoryMatch: "reference",
      },
      {
        label: "Changelog",
        path: "/docs/changelog",
        categoryMatch: "changelog",
      },
    ],
    headerRightItems: [
      { type: "component", component: "github-link" },
      { type: "component", component: "theme-toggle" },
      { type: "component", component: "search" },
    ],
    strictContentBridge: true,
  }),
);
