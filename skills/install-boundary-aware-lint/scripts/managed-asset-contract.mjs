/**
 * Paths owned by the boundary-aware installation.
 * Keep these patterns narrow: target application and test directories remain
 * part of normal lint and formatting coverage.
 */
export const managedAssetIgnorePatterns = [
  "tools/oxlint/boundary-aware/**",
  "tools/boundary-contracts/**",
];
