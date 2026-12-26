/** Tells every part of the page that shows saved properties about a save or remove. */
export const SAVED_PROPERTIES_CHANGED_EVENT = "property25:saved-properties-changed";

export interface SavedPropertiesChange {
  propertyId: string;
  saved: boolean;
}

export function notifySavedPropertiesChanged(change?: SavedPropertiesChange) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SAVED_PROPERTIES_CHANGED_EVENT, { detail: change ?? null }));
  }
}
