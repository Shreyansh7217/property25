/** Lets the header refresh its saved count after any save or remove. */
export const SAVED_PROPERTIES_CHANGED_EVENT = "property25:saved-properties-changed";

export function notifySavedPropertiesChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SAVED_PROPERTIES_CHANGED_EVENT));
}
