/** Viewer browsing is a context, not a phone-verification or listing entitlement. */
export function isPropertyViewerContext(account: { roles: readonly string[]; activeRole?: string | null; accountType?: string | null }) {
  if (account.roles.some(role => ["SUPER_ADMIN","ADMIN","MODERATOR","SUPPORT_STAFF"].includes(role))) return false;
  if (account.activeRole === "BUYER" || account.activeRole === "TENANT") return true;
  if (account.roles.some(role => ["BROKER","AGENCY_ADMIN","OWNER","BUILDER","BUILDER_STAFF"].includes(role))) return false;
  if (["BROKER","OWNER","BUILDER"].includes(account.accountType ?? "")) return false;
  return account.roles.some(role => role === "BUYER" || role === "TENANT");
}
