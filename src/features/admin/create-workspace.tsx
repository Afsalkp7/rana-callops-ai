"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, ValidationDetails } from "@/components/ui/feedback";
import { Field, Input, PasswordInput, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { CredentialsPanel } from "@/features/admin/credentials-panel";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { CreateWorkspaceResponse } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import {
  CREATE_WORKSPACE_DEFAULTS,
  WEBHOOK_LIMITS,
  createWorkspaceSchema,
  slugify,
  toCreateWorkspacePayload,
  type CreateWorkspaceFormValues,
} from "@/lib/validation/workspace";

type Values = CreateWorkspaceFormValues;

function Section({
  title,
  description,
  children,
  collapsible = false,
  defaultOpen = true,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  if (!collapsible) {
    return (
      <Card>
        <CardHeader title={title} description={description} />
        <CardBody className="grid grid-cols-1 gap-5 md:grid-cols-2">{children}</CardBody>
      </Card>
    );
  }
  return (
    <Card>
      <details open={defaultOpen} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-headline text-title-md text-text">{title}</span>
            {description ? <span className="block text-body-sm text-text-secondary">{description}</span> : null}
          </span>
          <ChevronDown className="size-4 text-text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="grid grid-cols-1 gap-5 border-t border-divider p-5 md:grid-cols-2">{children}</div>
      </details>
    </Card>
  );
}

/** Map backend 409 messages to the field that caused them. */
export function conflictField(error: unknown): { field: FieldPath<Values>; message: string } | null {
  if (!(error instanceof ApiError) || error.kind !== "conflict") return null;
  const msg = error.message.toLowerCase();
  if (msg.includes("email")) return { field: "owner.email", message: "An account with this email already exists." };
  if (msg.includes("slug")) return { field: "slug", message: "This slug is already in use. Choose a unique slug." };
  return null;
}

function CreateWorkspaceForm({ onCreated }: { onCreated: (result: CreateWorkspaceResponse) => void }) {
  const queryClient = useQueryClient();
  const slugTouched = useRef(false);
  const form = useForm<Values>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: CREATE_WORKSPACE_DEFAULTS,
    mode: "onBlur",
  });
  const { errors } = form.formState;

  const create = useMutation({
    mutationFn: (values: Values) => api.workspaces.create(toCreateWorkspacePayload(values)),
    // Never keep the response (it contains credentials) in the mutation cache.
    gcTime: 0,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspacesAll() });
      onCreated(result);
    },
    onError: (error) => {
      const conflict = conflictField(error);
      if (conflict) form.setError(conflict.field, { type: "server", message: conflict.message }, { shouldFocus: true });
    },
  });

  const onSubmit = form.handleSubmit(
    (values) => {
      if (create.isPending) return; // duplicate-submission guard
      create.mutate(values);
    },
    () => {
      // Open collapsed sections that contain errors.
      document.querySelectorAll("details").forEach((d) => {
        if (d.querySelector("[aria-invalid=true]")) d.open = true;
      });
    },
  );

  const nameField = form.register("name");
  const disabled = create.isPending;
  const conflict = conflictField(create.error);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6" aria-label="Create workspace">
      {create.isError ? (
        <Alert tone="error" title={create.error instanceof ApiError && create.error.kind === "conflict" ? "Conflict (409)" : "Workspace not created"}>
          {conflict ? conflict.message : create.error instanceof ApiError ? create.error.message : "Unable to create workspace."}
          <ValidationDetails error={create.error} />
        </Alert>
      ) : null}

      <Section title="1. Workspace details">
        <Field label="Workspace name" required error={errors.name?.message}>
          {(p) => (
            <Input
              {...p}
              placeholder="ABC Hospital"
              maxLength={120}
              disabled={disabled}
              {...nameField}
              onChange={(e) => {
                void nameField.onChange(e);
                if (!slugTouched.current) form.setValue("slug", slugify(e.target.value), { shouldValidate: false });
              }}
            />
          )}
        </Field>
        <Field
          label="Workspace slug"
          required
          error={errors.slug?.message}
          hint="Unique identifier: lowercase letters, numbers and hyphens (e.g. abc-hospital)."
        >
          {(p) => (
            <Input
              {...p}
              className="font-mono text-mono-md"
              placeholder="abc-hospital"
              maxLength={100}
              spellCheck={false}
              disabled={disabled}
              {...form.register("slug", {
                onChange: () => {
                  slugTouched.current = true;
                },
              })}
            />
          )}
        </Field>
        <Field label="Description" error={errors.description?.message} className="md:col-span-2">
          {(p) => <Textarea {...p} rows={3} maxLength={1000} disabled={disabled} {...form.register("description")} />}
        </Field>
      </Section>

      <Section title="2. Workspace owner" description="Creates a customer account with owner access to this workspace.">
        <Field label="First name" required error={errors.owner?.firstName?.message}>
          {(p) => <Input {...p} autoComplete="off" maxLength={100} disabled={disabled} {...form.register("owner.firstName")} />}
        </Field>
        <Field label="Last name" error={errors.owner?.lastName?.message}>
          {(p) => <Input {...p} autoComplete="off" maxLength={100} disabled={disabled} {...form.register("owner.lastName")} />}
        </Field>
        <Field label="Email address" required error={errors.owner?.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="off" maxLength={254} disabled={disabled} {...form.register("owner.email")} />}
        </Field>
        <Field label="Phone number" error={errors.owner?.phone?.message}>
          {(p) => <Input {...p} type="tel" maxLength={30} disabled={disabled} {...form.register("owner.phone")} />}
        </Field>
        <Field
          label="Temporary password"
          required
          error={errors.owner?.password?.message}
          hint="12–72 characters. Share it with the owner through a secure channel."
          className="md:col-span-2"
        >
          {(p) => <PasswordInput {...p} autoComplete="new-password" disabled={disabled} {...form.register("owner.password")} />}
        </Field>
      </Section>

      <Section title="3. Webhook configuration" description="Destination for signed call.completed deliveries.">
        <Controller
          control={form.control}
          name="webhook.enabled"
          render={({ field }) => (
            <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface-muted p-3 md:col-span-2">
              <label htmlFor="create-webhook-enabled" className="text-label-lg text-text">
                Enable webhook delivery
              </label>
              <Switch id="create-webhook-enabled" checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
            </div>
          )}
        />
        <Field
          label="Webhook endpoint URL"
          required
          error={errors.webhook?.url?.message}
          hint="http(s) URL, no credentials or fragment."
          className="md:col-span-2"
        >
          {(p) => (
            <Input
              {...p}
              type="url"
              className="font-mono text-mono-md"
              spellCheck={false}
              placeholder="https://crm.example.com/webhooks/callops"
              disabled={disabled}
              {...form.register("webhook.url")}
            />
          )}
        </Field>
        <Field label="Maximum attempts" required error={errors.webhook?.maxAttempts?.message} hint="1–10">
          {(p) => (
            <Input
              {...p}
              type="number"
              min={WEBHOOK_LIMITS.maxAttempts.min}
              max={WEBHOOK_LIMITS.maxAttempts.max}
              disabled={disabled}
              {...form.register("webhook.maxAttempts", { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field label="Initial backoff delay (ms)" required error={errors.webhook?.backoffDelayMs?.message} hint="1,000–60,000 ms">
          {(p) => (
            <Input
              {...p}
              type="number"
              min={WEBHOOK_LIMITS.backoffDelayMs.min}
              max={WEBHOOK_LIMITS.backoffDelayMs.max}
              step={100}
              disabled={disabled}
              {...form.register("webhook.backoffDelayMs", { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field label="Request timeout (ms)" required error={errors.webhook?.timeoutMs?.message} hint="1,000–30,000 ms">
          {(p) => (
            <Input
              {...p}
              type="number"
              min={WEBHOOK_LIMITS.timeoutMs.min}
              max={WEBHOOK_LIMITS.timeoutMs.max}
              step={100}
              disabled={disabled}
              {...form.register("webhook.timeoutMs", { valueAsNumber: true })}
            />
          )}
        </Field>
      </Section>

      <Section title="4. Organization information" description="Optional" collapsible defaultOpen={false}>
        <Field label="Legal name" error={errors.organization?.legalName?.message}>
          {(p) => <Input {...p} maxLength={200} disabled={disabled} {...form.register("organization.legalName")} />}
        </Field>
        <Field label="Industry" error={errors.organization?.industry?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("organization.industry")} />}
        </Field>
        <Field label="Website" error={errors.organization?.website?.message}>
          {(p) => <Input {...p} type="url" placeholder="https://" disabled={disabled} {...form.register("organization.website")} />}
        </Field>
        <Field label="Company size" error={errors.organization?.companySize?.message}>
          {(p) => <Input {...p} maxLength={50} placeholder="e.g. 201-500" disabled={disabled} {...form.register("organization.companySize")} />}
        </Field>
        <Field label="Logo URL" error={errors.organization?.logoUrl?.message}>
          {(p) => <Input {...p} type="url" placeholder="https://" disabled={disabled} {...form.register("organization.logoUrl")} />}
        </Field>
        <Field label="External ID" error={errors.organization?.externalId?.message}>
          {(p) => <Input {...p} className="font-mono text-mono-md" maxLength={100} disabled={disabled} {...form.register("organization.externalId")} />}
        </Field>
      </Section>

      <Section title="5. Contact information" description="Optional" collapsible defaultOpen={false}>
        <Field label="Contact name" error={errors.contact?.name?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("contact.name")} />}
        </Field>
        <Field label="Designation" error={errors.contact?.designation?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("contact.designation")} />}
        </Field>
        <Field label="Contact email" error={errors.contact?.email?.message}>
          {(p) => <Input {...p} type="email" maxLength={254} disabled={disabled} {...form.register("contact.email")} />}
        </Field>
        <Field label="Contact phone" error={errors.contact?.phone?.message}>
          {(p) => <Input {...p} type="tel" maxLength={30} disabled={disabled} {...form.register("contact.phone")} />}
        </Field>
      </Section>

      <Section title="6. Address" description="Optional" collapsible defaultOpen={false}>
        <Field label="Address line 1" error={errors.address?.line1?.message}>
          {(p) => <Input {...p} maxLength={200} disabled={disabled} {...form.register("address.line1")} />}
        </Field>
        <Field label="Address line 2" error={errors.address?.line2?.message}>
          {(p) => <Input {...p} maxLength={200} disabled={disabled} {...form.register("address.line2")} />}
        </Field>
        <Field label="City" error={errors.address?.city?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("address.city")} />}
        </Field>
        <Field label="State" error={errors.address?.state?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("address.state")} />}
        </Field>
        <Field label="Country" error={errors.address?.country?.message}>
          {(p) => <Input {...p} maxLength={100} disabled={disabled} {...form.register("address.country")} />}
        </Field>
        <Field label="Postal code" error={errors.address?.postalCode?.message}>
          {(p) => <Input {...p} maxLength={20} disabled={disabled} {...form.register("address.postalCode")} />}
        </Field>
      </Section>

      <Section title="7. Workspace preferences" description="Optional — backend defaults: UTC, en-IN, INR" collapsible defaultOpen={false}>
        <Field label="Timezone" error={errors.settings?.timezone?.message}>
          {(p) => (
            <Select {...p} disabled={disabled} {...form.register("settings.timezone")}>
              <option value="">Default (UTC)</option>
              <option value="UTC">UTC</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="Asia/Dubai">Asia/Dubai</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
            </Select>
          )}
        </Field>
        <Field label="Locale" error={errors.settings?.locale?.message}>
          {(p) => (
            <Select {...p} disabled={disabled} {...form.register("settings.locale")}>
              <option value="">Default (en-IN)</option>
              <option value="en-IN">en-IN</option>
              <option value="en-US">en-US</option>
              <option value="en-GB">en-GB</option>
            </Select>
          )}
        </Field>
        <Field label="Currency" error={errors.settings?.currency?.message}>
          {(p) => (
            <Select {...p} disabled={disabled} {...form.register("settings.currency")}>
              <option value="">Default (INR)</option>
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="AED">AED</option>
            </Select>
          )}
        </Field>
      </Section>

      <Section title="8. Optional metadata" description="Arbitrary JSON object, ≤16 KB, ≤5 levels" collapsible defaultOpen={false}>
        <Field
          label="Metadata (JSON)"
          error={errors.metadata?.message}
          hint='Example: {"region": "ap-south-1", "tier": "enterprise"}. Keys cannot start with $ or contain dots.'
          className="md:col-span-2"
        >
          {(p) => (
            <Textarea
              {...p}
              rows={5}
              spellCheck={false}
              className="font-mono text-mono-sm"
              placeholder='{"region": "ap-south-1"}'
              disabled={disabled}
              {...form.register("metadata")}
            />
          )}
        </Field>
      </Section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" asChild>
          <Link href="/admin/workspaces">Cancel</Link>
        </Button>
        <Button type="submit" loading={create.isPending}>
          {create.isPending ? "Creating workspace…" : "Create workspace"}
        </Button>
      </div>
    </form>
  );
}

/** S05 + S06 — Create workspace, then show one-time credentials in place. */
export function CreateWorkspace() {
  const [created, setCreated] = useState<CreateWorkspaceResponse | null>(null);

  // With cacheComponents, Next keeps hidden routes mounted via <Activity>;
  // effect cleanup still runs on hide/unmount, so clear credentials there.
  useEffect(() => () => setCreated(null), []);

  if (created) return <CredentialsPanel result={created} onDone={() => setCreated(null)} />;

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Create workspace"
        description="Provision a new workspace, onboard its owner, and configure initial webhook settings."
      />
      <p className="-mt-3 text-body-sm text-text-muted">
        Fields marked <span className="text-error">*</span> are required.
      </p>
      <CreateWorkspaceForm onCreated={setCreated} />
    </PageContainer>
  );
}
