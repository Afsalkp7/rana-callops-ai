"use client";

import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, ValidationDetails } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Switch } from "@/components/ui/switch";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useUpdateWebhook } from "@/features/workspaces/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { ApiError } from "@/lib/api/errors";
import type { WebhookConfig } from "@/lib/api/types";
import { formatDateTimeUtc, formatMsCompact } from "@/lib/utils/format";
import {
  WEBHOOK_LIMITS,
  diffWebhookConfig,
  retrySchedule,
  webhookFormSchema,
  type WebhookFormValues,
} from "@/lib/validation/workspace";

export function toWebhookFormValues(config: WebhookConfig): WebhookFormValues {
  return {
    url: config.url,
    enabled: config.enabled,
    maxAttempts: config.maxAttempts,
    backoffDelayMs: config.backoffDelayMs,
    timeoutMs: config.timeoutMs,
  };
}

function saveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "forbidden") return "Only the workspace owner or a platform administrator can change webhook settings.";
    if (error.kind === "validation") return error.details.length ? "The backend rejected some values:" : error.message;
    return error.message;
  }
  return "Unable to save webhook configuration.";
}

/** Form used by S17. Exported separately for component testing. */
export function WebhookSettingsForm({
  workspaceId,
  config,
}: {
  workspaceId: string;
  config: WebhookConfig;
}) {
  const current = useMemo(() => toWebhookFormValues(config), [config]);
  const update = useUpdateWebhook(workspaceId);

  const form = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookFormSchema),
    defaultValues: current,
    mode: "onBlur",
  });
  const { errors, isDirty } = form.formState;

  const watched = useWatch({ control: form.control });
  const previewAttempts = Number.isInteger(watched.maxAttempts) ? Math.min(Math.max(watched.maxAttempts!, 1), 10) : current.maxAttempts;
  const previewBackoff =
    Number.isInteger(watched.backoffDelayMs) && watched.backoffDelayMs! >= 1000 ? watched.backoffDelayMs! : current.backoffDelayMs;

  const onSubmit = form.handleSubmit((values) => {
    if (update.isPending) return;
    const changes = diffWebhookConfig(current, values);
    if (Object.keys(changes).length === 0) {
      form.reset(current);
      return;
    }
    update.mutate(changes);
  });

  const disablingNow = current.enabled && watched.enabled === false;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6" aria-label="Webhook configuration">
      {update.isError ? (
        <Alert tone="error" title="Configuration not saved">
          {saveErrorMessage(update.error)}
          <ValidationDetails error={update.error} />
        </Alert>
      ) : null}

      <Card>
        <CardHeader title="Delivery endpoint" description="Supported event: call.completed" />
        <CardBody className="flex flex-col gap-5">
          <Controller
            control={form.control}
            name="enabled"
            render={({ field }) => (
              <div className="flex items-start justify-between gap-4 rounded-md border border-border bg-surface-muted p-4">
                <div>
                  <label htmlFor="webhook-enabled" className="text-label-lg text-text">
                    Enable outgoing webhooks
                  </label>
                  <p className="text-body-sm text-text-secondary">
                    When disabled, new call events create skipped deliveries and queued deliveries are skipped when processed.
                  </p>
                </div>
                <Switch id="webhook-enabled" checked={field.value} onCheckedChange={field.onChange} disabled={update.isPending} />
              </div>
            )}
          />
          {disablingNow ? (
            <Alert tone="warning">
              Disabling delivery also affects existing pending, retrying and replayed deliveries: the worker marks them as
              skipped instead of sending them.
            </Alert>
          ) : null}
          <Field
            label="Endpoint URL"
            required
            error={errors.url?.message}
            hint="Absolute http(s) URL, max 2,048 characters, no credentials or fragment. Use HTTPS in production."
          >
            {(props) => (
              <Input
                {...props}
                type="url"
                inputMode="url"
                spellCheck={false}
                className="font-mono text-mono-md"
                placeholder="https://crm.example.com/webhooks/callops"
                disabled={update.isPending}
                {...form.register("url")}
              />
            )}
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Retry policy" />
        <CardBody className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Field
              label="Maximum attempts"
              required
              error={errors.maxAttempts?.message}
              hint={`${WEBHOOK_LIMITS.maxAttempts.min}–${WEBHOOK_LIMITS.maxAttempts.max}`}
            >
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  min={WEBHOOK_LIMITS.maxAttempts.min}
                  max={WEBHOOK_LIMITS.maxAttempts.max}
                  step={1}
                  disabled={update.isPending}
                  {...form.register("maxAttempts", { valueAsNumber: true })}
                />
              )}
            </Field>
            <Field
              label="Initial backoff delay (ms)"
              required
              error={errors.backoffDelayMs?.message}
              hint="1,000–60,000 ms"
            >
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  min={WEBHOOK_LIMITS.backoffDelayMs.min}
                  max={WEBHOOK_LIMITS.backoffDelayMs.max}
                  step={100}
                  disabled={update.isPending}
                  {...form.register("backoffDelayMs", { valueAsNumber: true })}
                />
              )}
            </Field>
            <Field label="Request timeout (ms)" required error={errors.timeoutMs?.message} hint="1,000–30,000 ms">
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  min={WEBHOOK_LIMITS.timeoutMs.min}
                  max={WEBHOOK_LIMITS.timeoutMs.max}
                  step={100}
                  disabled={update.isPending}
                  {...form.register("timeoutMs", { valueAsNumber: true })}
                />
              )}
            </Field>
          </div>
          <div className="rounded-md border border-border bg-surface-muted p-4">
            <p className="text-label-md text-text-secondary">Calculated exponential backoff preview (estimate)</p>
            <p className="mt-1 font-mono text-mono-sm text-text">
              {retrySchedule(previewAttempts, previewBackoff)
                .map((s) => `Attempt ${s.attempt}: ${s.attempt === 1 ? "immediate" : `+${formatMsCompact(s.delayMs)}`}`)
                .join(" · ")}
            </p>
          </div>
          <p className="flex items-start gap-2 text-body-sm text-text-secondary">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              All deliveries are signed with HMAC-SHA256 (<code className="font-mono text-mono-sm">X-Webhook-Signature</code>)
              over <code className="font-mono text-mono-sm">timestamp + &quot;.&quot; + rawRequestBody</code>.
            </span>
          </p>
        </CardBody>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-2 border-t border-border bg-background/95 px-4 py-3 sm:-mx-6 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        {isDirty ? <span className="text-body-sm text-text-secondary sm:mr-auto">You have unsaved changes.</span> : null}
        <Button
          variant="secondary"
          onClick={() => {
            form.reset(current);
            update.reset();
          }}
          disabled={!isDirty || update.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" loading={update.isPending} disabled={!isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

/** S17 — Webhook configuration. */
export function WebhookSettings() {
  const { workspaceId, workspace } = useWorkspaceContext();
  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Webhook configuration"
        description="Configure the destination endpoint and retry policy for call.completed events."
        meta={
          <>
            <StatusBadge domain="webhook" value={workspace.webhook.enabled} />
            <span className="text-body-sm text-text-muted">
              Last updated {formatDateTimeUtc(workspace.webhook.updatedAt)}
            </span>
          </>
        }
      />
      <Alert tone="info">
        <span className="inline-flex items-start gap-1">
          <Info className="sr-only" aria-hidden />
          Updated settings apply only to newly created deliveries. Existing deliveries — including replays — keep their
          original destination URL and retry configuration. Changes require workspace owner or platform administrator
          access.
        </span>
      </Alert>
      {/* Remount only when the saved values change, so refetches never discard edits. */}
      <WebhookSettingsForm
        key={JSON.stringify(toWebhookFormValues(workspace.webhook))}
        workspaceId={workspaceId}
        config={workspace.webhook}
      />
    </PageContainer>
  );
}
