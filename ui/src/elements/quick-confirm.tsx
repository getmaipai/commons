"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
import { Button } from "./ui/button";

/**
 * A two-button quick answer under a message: a primary confirm and a
 * secondary cancel. One tap calls the handler once, then both buttons
 * disable so a fast double tap cannot send twice. `busy` shows work in
 * flight; `disabled` turns the whole pair off. The group carries an
 * accessible name through `label`.
 */
export function QuickConfirm({
  message,
  hideMessage = false,
  label = "Quick answer",
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  disabled = false,
  busy = false,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  /** The question or statement the person answers. */
  message: string;
  /** Show only the buttons; the question stays as the group's accessible description. Default false. */
  hideMessage?: boolean | undefined;
  /** Accessible name for the button group. */
  label?: string | undefined;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  onConfirm?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  disabled?: boolean | undefined;
  busy?: boolean | undefined;
}) {
  const [answered, setAnswered] = useState(false);
  const off = disabled || busy || answered;

  return (
    <div
      data-slot="quick-confirm"
      role="group"
      aria-label={label}
      className={cn("flex w-full flex-col gap-3", className)}
      {...props}
    >
      {hideMessage ? <span className="sr-only">{message}</span> : <p className="text-sm">{message}</p>}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="default"
          size="lg"
          className="min-h-11"
          disabled={off}
          onClick={() => {
            if (off) return;
            setAnswered(true);
            onConfirm?.();
          }}
        >
          {confirmLabel ?? i18n._({ id: "ui.Yes", message: "Yes" })}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="min-h-11"
          disabled={off}
          onClick={() => {
            if (off) return;
            setAnswered(true);
            onCancel?.();
          }}
        >
          {cancelLabel ?? i18n._({ id: "ui.Cancel", message: "Cancel" })}
        </Button>
      </div>
    </div>
  );
}