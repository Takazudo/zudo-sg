// Injected at `<sgContext.routes.collection>/[variant]` (issue #1162): one
// static page per NON-default variant, so variant switching is plain links
// and works without JavaScript. The default variant lives at the bare
// collection URL only.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { PageContext } from "@takazudo/zfb/content";
import { renderCollectionPage } from "./_collection-page.js";
import { collections } from "./_collections.js";

export const frontmatter = { title: "Collection" };

interface VariantProps {
  collection: string;
  variant: string;
}

export function paths(): Array<{ params: VariantProps; props: VariantProps }> {
  return collections.flatMap((c) =>
    c.variants
      .filter((v) => v.id !== c.defaultVariant)
      .map((v) => ({ params: { collection: c.slug, variant: v.id }, props: { collection: c.slug, variant: v.id } })),
  );
}

export default async function CollectionVariantRoute(
  props: Partial<VariantProps> & { params: VariantProps },
  { content }: PageContext,
): Promise<JSX.Element> {
  return renderCollectionPage(content, props.collection ?? props.params.collection, props.variant ?? props.params.variant);
}
