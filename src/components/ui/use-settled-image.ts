"use client";

import * as React from "react";

/**
 * A server-rendered <img> can load or fail before React attaches onLoad and onError, and those
 * events are not repeated. Put the returned ref on the <img> to have the missed result reported.
 */
export function useSettledImage(
  src: string | null | undefined,
  { onLoad, onError }: { onLoad?: () => void; onError?: () => void }
) {
  const ref = React.useRef<HTMLImageElement>(null);
  const handlers = React.useRef({ onLoad, onError });
  React.useEffect(() => {
    handlers.current = { onLoad, onError };
  });
  React.useEffect(() => {
    const image = ref.current;
    if (!src || !image?.complete || !image.currentSrc) return;
    if (image.naturalWidth > 0) handlers.current.onLoad?.();
    else handlers.current.onError?.();
  }, [src]);
  return ref;
}
