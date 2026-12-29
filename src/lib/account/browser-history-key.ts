import { createHash } from "node:crypto";

/** Tells one account's browser history from another's without storing the account id itself. */
export function browserHistoryKey(userId: string) {
  return createHash("sha256").update(`browser-history:${userId}`).digest("hex").slice(0, 16);
}
