"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

/** Pages a list held in the browser. A change of `resetKey` returns to the first page. */
export function usePager<T>(all: readonly T[], size: number, resetKey: string) {
  const [state, setState] = React.useState({ page: 1, key: resetKey });
  if (state.key !== resetKey) setState({ page: 1, key: resetKey });
  const pages = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(state.page, pages);
  return {
    items: all.slice((page - 1) * size, page * size),
    page,
    pages,
    total: all.length,
    from: all.length === 0 ? 0 : (page - 1) * size + 1,
    to: Math.min(page * size, all.length),
    go: (next: number) => setState({ page: Math.min(Math.max(1, next), pages), key: resetKey }),
  };
}

export function Pager({ pager, noun }: { pager: Omit<ReturnType<typeof usePager>, "items">; noun: string }) {
  if (pager.pages < 2) return null;
  return (
    <nav aria-label={`Pages of ${noun}`} className="flex flex-wrap items-center justify-between gap-3">
      <p aria-live="polite" className="text-sm tabular-nums text-muted-foreground">
        {pager.from}–{pager.to} of {pager.total} {noun}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={pager.page <= 1} onClick={() => pager.go(pager.page - 1)}>
          Previous
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={pager.page >= pager.pages} onClick={() => pager.go(pager.page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}
