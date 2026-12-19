// Sole importer of `virtual:zudo-sg-collections` (issue #1162): validates the
// host's collection definitions once, at module evaluation during the build.
// `[]` when the host configured no collections module.

import { collections as rawCollections } from "virtual:zudo-sg-collections";
import { validateCollections, type ResolvedCollection } from "../collections/index.js";

export const collections: ResolvedCollection[] = validateCollections(rawCollections);

export function getCollection(slug: string): ResolvedCollection | undefined {
  return collections.find((collection) => collection.slug === slug);
}
