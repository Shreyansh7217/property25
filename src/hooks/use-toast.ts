"use client";

import * as React from "react";
import type { ToastActionElement, ToastProps } from "@/components/ui/toast";

const TOAST_LIMIT = 3;

export type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
  /** A link shown as the toast's button, for callers that should not load the toast library. */
  link?: { href: string; label: string };
  /** Shows an Undo button that runs this. */
  undo?: () => void;
};

interface State {
  toasts: ToasterToast[];
}

let count = 0;

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

const listeners: Array<(state: State) => void> = [];
let memoryState: State = { toasts: [] };

function dispatch(nextState: State) {
  memoryState = nextState;
  listeners.forEach((listener) => {
    listener(memoryState);
  });
}

export function toast(props: Omit<ToasterToast, "id">) {
  const id = genId();
  const newToast: ToasterToast = {
    ...props,
    id,
    open: true,
    onOpenChange: (open) => {
      if (!open) {
        dismissToast(id);
      }
    },
  };

  dispatch({
    toasts: [newToast, ...memoryState.toasts].slice(0, TOAST_LIMIT),
  });

  return {
    id,
    dismiss: () => dismissToast(id),
  };
}

export function dismissToast(toastId?: string) {
  dispatch({
    toasts: memoryState.toasts.filter((t) =>
      toastId ? t.id !== toastId : false
    ),
  });
}

export function useToast() {
  const [state, setState] = React.useState<State>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  }, []);

  return {
    ...state,
    toast,
    dismiss: dismissToast,
  };
}

