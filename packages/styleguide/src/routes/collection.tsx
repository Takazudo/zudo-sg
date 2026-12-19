// Injected at `sgContext.routes.collection` (issue #1162) when the host
// configures a collections module: one page per collection, showing its
// default variant. zfb extracts `paths()` from this `.tsx` source by AST.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { PageContext } from "@takazudo/zfb/content";
import { renderCollectionPage } from "./_collection-page.js";
import { collections } from "./_collections.js";

export const frontmatter = { title: "Collection" };

export function paths(): Array<{ params: { collection: string }; props: { collection: string } }> {
  return collections.map((c) => ({ params: { collection: c.slug }, props: { collection: c.slug } }));
}

export default async function CollectionRoute(
  props: { collection?: string; params: { collection: string } },
  { content }: PageContext,
): Promise<JSX.Element> {
  return renderCollectionPage(content, props.collection ?? props.params.collection, null);
}
