/**
 * Browsing history lives in this browser, not on the account. When a different person signs in on a
 * shared computer it must not become theirs, so it is cleared once the account changes.
 */
const OWNER_KEY = "property25_history_owner";
const PRIVATE_KEYS = [
  "property25_recently_viewed",
  "lsf_local_recent_searches",
  "lsf_local_saved_searches",
  "lsf_recent_locations",
  "lsf_compare_selection_v1",
];

/** Returns true when another account's history was removed. */
export function claimBrowserHistory(accountKey: string): boolean {
  try {
    const previous = window.localStorage.getItem(OWNER_KEY);
    if (previous === accountKey) return false;
    window.localStorage.setItem(OWNER_KEY, accountKey);
    // No earlier owner: this is what the visitor looked at before signing in, so they keep it.
    if (previous === null) return false;
    for (const key of PRIVATE_KEYS) window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
