"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, DetailItem, DetailList } from "@/components/ui/card";
import { CopyButton, CopyableId } from "@/components/ui/copy-button";
import { Alert } from "@/components/ui/feedback";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer } from "@/components/layout/page-header";
import { LEAVE_GUARD_EXIT, useLeaveGuard } from "@/hooks/use-leave-guard";
import type { CreateWorkspaceResponse } from "@/lib/api/types";
import { fullName } from "@/lib/utils/format";

/** Mask all but a recognisable prefix and the last 4 characters. */
export function maskSecret(value: string): string {
  const prefixMatch = /^(co_[a-z]+_)/.exec(value);
  const prefix = prefixMatch?.[1] ?? "";
  const tail = value.slice(-4);
  return `${prefix}${"•".repeat(24)}${tail}`;
}

export function CredentialField({
  label,
  description,
  value,
}: {
  label: string;
  description: string;
  value: string;
}) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-label-lg text-text">{label}</p>
          <p className="text-body-sm text-text-secondary">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRevealed((v) => !v)}
            aria-pressed={revealed}
            aria-label={`${revealed ? "Hide" : "Reveal"} ${label}`}
          >
            {revealed ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
            {revealed ? "Hide" : "Reveal"}
          </Button>
          <CopyButton value={value} label={label} showText />
        </div>
      </div>
      <code
        className="break-all rounded-md border border-border bg-surface-muted px-3 py-2 font-mono text-mono-sm text-text"
        data-testid={`credential-${label}`}
      >
        {revealed ? value : maskSecret(value)}
      </code>
    </div>
  );
}

/**
 * S06 — Workspace created + one-time credentials. Credentials live only in
 * the parent's React state; nothing is persisted, cached, logged or put in
 * the URL. Refreshing, closing or following an in-app link asks first.
 */
export function CredentialsPanel({
  result,
  onDone,
}: {
  result: CreateWorkspaceResponse;
  onDone: () => void;
}) {
  const { workspace, owner } = result.data;
  const { credentials } = result;

  useLeaveGuard("These credentials are shown only once and cannot be recovered. Leave without saving them?");

  return (
    <PageContainer className="max-w-3xl">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-container text-success">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <h1 className="font-headline text-headline-lg text-text">Workspace created successfully</h1>
        <p className="text-body-md text-text-secondary">
          {workspace.name} has been provisioned and owner credentials are ready.
        </p>
      </div>

      <Card>
        <CardBody>
          <DetailList>
            <DetailItem label="Workspace name">{workspace.name}</DetailItem>
            <DetailItem label="Status">
              <StatusBadge domain="workspace" value={workspace.status} />
            </DetailItem>
            <DetailItem label="Workspace ID" className="sm:col-span-2">
              <CopyableId value={workspace.id} label="Workspace ID" />
            </DetailItem>
            <DetailItem label="Workspace owner">{fullName(owner.firstName, owner.lastName)}</DetailItem>
            <DetailItem label="Owner email">{owner.email}</DetailItem>
          </DetailList>
        </CardBody>
      </Card>

      <Alert tone="warning" title="These credentials are displayed only once">
        Copy and store them in a secrets manager before leaving this page. They are not stored by this application and
        cannot be recovered from CallOps after you leave or refresh — only their hashes or encrypted forms are kept by the
        backend.
      </Alert>

      <div className="flex flex-col gap-3">
        <CredentialField
          label="Provider key"
          description="Sent by the telephony provider in the x-provider-key header when posting call.completed events."
          value={credentials.providerKey}
        />
        <CredentialField
          label="Webhook signing secret"
          description="Used by the customer CRM to verify X-Webhook-Signature (HMAC-SHA256) on incoming deliveries."
          value={credentials.webhookSecret}
        />
        <CredentialField
          label="Customer API key"
          description="Issued for programmatic customer access. The current API does not yet accept it on any endpoint; store it for future use."
          value={credentials.apiKey}
        />
      </div>

      <p className="flex items-start gap-2 text-body-sm text-text-secondary">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        Share the owner&apos;s temporary password with them through a secure channel. It is not shown here.
      </p>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end" {...LEAVE_GUARD_EXIT}>
        <Button variant="secondary" asChild onClick={onDone}>
          <Link href="/admin/workspaces">Return to workspaces</Link>
        </Button>
        <Button asChild onClick={onDone}>
          <Link href={`/admin/workspaces/${workspace.id}`}>View workspace</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
