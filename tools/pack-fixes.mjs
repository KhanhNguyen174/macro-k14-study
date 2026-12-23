// Explicit repairs for pack text, applied at build time only: the pack itself is never edited.
// Each `find` must match exactly once, or the build fails (so a pack update cannot silently
// skip a fix). Mirror every entry in PROGRESS.md "Pack issues".
export const FIXES = [];
