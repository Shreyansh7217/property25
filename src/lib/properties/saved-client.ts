export type SaveResult =
  | { status: "ok" }
  | { status: "auth" }
  | { status: "error"; message: string };

/** The only place the browser saves or removes a property on an account. */
export async function requestSavedPropertyChange(propertyId: string, saved: boolean): Promise<SaveResult> {
  try {
    const response = saved
      ? await fetch("/api/account/saved-properties", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId }),
        })
      : await fetch(`/api/account/saved-properties/${encodeURIComponent(propertyId)}`, { method: "DELETE" });
    if (response.ok) return { status: "ok" };
    if (response.status === 401) return { status: "auth" };
    // Already removed in another tab: the outcome the visitor asked for.
    if (!saved && response.status === 404) return { status: "ok" };
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return { status: "error", message: body?.message ?? "Something went wrong on our side. Please try again." };
  } catch {
    return { status: "error", message: "You appear to be offline. Check your connection and try again." };
  }
}
