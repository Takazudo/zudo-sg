import type { TagVocabularyEntry } from "./tag-vocabulary-types";

/**
 * Canonical tag vocabulary for this documentation base.
 *
 * Populate this array with the tags you use in `src/content/docs/**`.
 * Then enable `tagGovernance: "warn"` (or `"strict"`) and
 * `tagVocabulary: true` in `settings.ts` to activate alias resolution,
 * deprecation filtering, and grouped tag rendering.
 *
 * Example entry. zudo-doc 16 requires a nonblank `label` and an ID of
 * lowercase letters, digits, and single hyphens (`guide`, not `type:guide`).
 * The ID is the tag-page URL segment.
 *
 *     {
 *       id: "guide",
 *       label: "Guide",
 *       group: "type",
 *       aliases: ["guides"],
 *     }
 */
export const tagVocabulary: readonly TagVocabularyEntry[] = [];
