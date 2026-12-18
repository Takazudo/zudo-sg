// Vitest stand-in for `virtual:zudo-sg-collections` (only zfb's bundler
// resolves this plugin virtual module). Tests `vi.mock` it with their own
// definitions when they need collections; this only needs to resolve.
export const collections: unknown = [];
