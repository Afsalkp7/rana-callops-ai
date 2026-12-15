"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { useReplayDelivery } from "@/features/deliveries/hooks";
import { ApiError, isNonRetryable } from "@/lib/api/errors";
import type { Delivery } from "@/lib/api/types";
import { formatNumber } from "@/lib/utils/format";

const EXPLANATIONS = [
  "The original webhook payload will be sent again.",
  "The original delivery ID remains unchanged, so receivers can deduplicate on X-Webhook-Id.",
  "Attempts reset to 0 and the retry schedule starts again.",
  "Call records and usage will not be duplicated.",
  "The original target URL is retained, even if the webhook configuration changed.",
];

export function replayErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "conflict") {
      return "This delivery is no longer eligible for replay. It may have already been replayed by another user or is no longer in the dead-letter queue. The status has been refreshed.";
    }
    if (error.kind === "forbidden") {
      return "Only the workspace owner or a platform administrator can replay webhook deliveries.";
    }
    if (error.kind === "not_found") return "This delivery no longer exists or is not accessible.";
    return error.message;
  }
  return "Unable to schedule the replay. Try again.";
}

/** S16 — Manual replay confirmation. Only dead-letter deliveries are eligible. */
export function ReplayDialog({
  workspaceId,
  delivery,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  delivery: Delivery;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const replay = useReplayDelivery(workspaceId);
  const pending = replay.isPending;

  const handleOpenChange = (next: boolean) => {
    if (pending) return; // Block dismissal while the request is in flight.
    if (!next) replay.reset();
    onOpenChange(next);
  };

  const confirm = () => {
    if (pending) return;
    replay.mutate(delivery.id, {
      onSuccess: () => {
        onOpenChange(false);
        replay.reset();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        title="Replay webhook delivery?"
        description="Re-queue this dead-letter delivery for another full set of attempts."
        hideClose={pending}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" disabled={pending}>
                {replay.isError ? "Close" : "Cancel"}
              </Button>
            </DialogClose>
            {replay.isError && isNonRetryable(replay.error) ? null : (
              <Button onClick={confirm} loading={pending}>
                {pending ? "Scheduling…" : (
                  <>
                    <RotateCcw className="size-4" aria-hidden />
                    Confirm replay
                  </>
                )}
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {replay.isError ? <Alert tone="error">{replayErrorMessage(replay.error)}</Alert> : null}
          <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface-muted p-4 text-body-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
            <dt className="text-text-muted">Delivery ID</dt>
            <dd className="break-all font-mono text-mono-sm text-text">{delivery.deliveryId}</dd>
            <dt className="text-text-muted">Original destination</dt>
            <dd className="break-all font-mono text-mono-sm text-text">{delivery.targetUrl}</dd>
            <dt className="text-text-muted">Last error</dt>
            <dd className="text-text">
              {[delivery.lastHttpStatus ? `HTTP ${delivery.lastHttpStatus}` : null, delivery.lastError]
                .filter(Boolean)
                .join(" · ") || "—"}
            </dd>
            <dt className="text-text-muted">Maximum attempts</dt>
            <dd className="tabular-nums text-text">{formatNumber(delivery.maxAttempts)}</dd>
            <dt className="text-text-muted">Current replay count</dt>
            <dd className="tabular-nums text-text">{formatNumber(delivery.replayCount)}</dd>
          </dl>
          <ul className="flex flex-col gap-2 text-body-sm text-text-secondary">
            {EXPLANATIONS.map((text) => (
              <li key={text} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Replay trigger + dialog. Rendered only for dead-letter deliveries. */
export function ReplayButton({
  workspaceId,
  delivery,
  size = "md",
  variant = "primary",
}: {
  workspaceId: string;
  delivery: Delivery;
  size?: "sm" | "md";
  variant?: "primary" | "secondary";
}) {
  const [open, setOpen] = useState(false);
  if (delivery.status !== "dead_letter") return null;
  return (
    <>
      <Button size={size} variant={variant} onClick={() => setOpen(true)}>
        <RotateCcw className="size-4" aria-hidden />
        Replay<span className="sr-only"> delivery {delivery.deliveryId}</span>
      </Button>
      <ReplayDialog workspaceId={workspaceId} delivery={delivery} open={open} onOpenChange={setOpen} />
    </>
  );
}
