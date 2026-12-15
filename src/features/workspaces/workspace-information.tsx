"use client";

import type { ReactNode } from "react";
import { Card, CardBody, CardHeader, DetailItem, DetailList } from "@/components/ui/card";
import { JsonViewer } from "@/components/ui/code-block";
import { CopyableId } from "@/components/ui/copy-button";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import type { Workspace } from "@/lib/api/types";
import { EXTERNAL_LINK_PROPS, isSafeExternalUrl } from "@/lib/utils/safe-url";
import { formatDateTimeUtc, formatText } from "@/lib/utils/format";

function ExternalLink({ href }: { href?: string }) {
  if (!isSafeExternalUrl(href)) return <>{formatText(href)}</>;
  return (
    <a href={href} {...EXTERNAL_LINK_PROPS} className="break-all text-primary hover:underline">
      {href}
    </a>
  );
}

function Section({ title, children, empty }: { title: string; children: ReactNode; empty?: boolean }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        {empty ? <p className="text-body-sm text-text-muted">No {title.toLowerCase()} details were provided.</p> : children}
      </CardBody>
    </Card>
  );
}

const hasValues = (obj?: object) => Boolean(obj && Object.values(obj).some((v) => typeof v === "string" && v.trim()));

/** Read-only workspace profile sections, shared by S18 and the admin overview (S07). */
export function WorkspaceProfileSections({ workspace }: { workspace: Workspace }) {
  const { organization: org, contact, address, settings } = workspace;
  return (
    <>
      <Section title="Organization" empty={!hasValues(org)}>
        <DetailList>
          <DetailItem label="Legal name">{formatText(org?.legalName)}</DetailItem>
          <DetailItem label="Industry">{formatText(org?.industry)}</DetailItem>
          <DetailItem label="Website">
            <ExternalLink href={org?.website} />
          </DetailItem>
          <DetailItem label="Company size">{formatText(org?.companySize)}</DetailItem>
          <DetailItem label="Logo URL">
            <ExternalLink href={org?.logoUrl} />
          </DetailItem>
          <DetailItem label="External ID">
            <span className="font-mono text-mono-sm">{formatText(org?.externalId)}</span>
          </DetailItem>
        </DetailList>
      </Section>
      <Section title="Contact" empty={!hasValues(contact)}>
        <DetailList>
          <DetailItem label="Name">{formatText(contact?.name)}</DetailItem>
          <DetailItem label="Designation">{formatText(contact?.designation)}</DetailItem>
          <DetailItem label="Email">{formatText(contact?.email)}</DetailItem>
          <DetailItem label="Phone">
            <span className="font-mono text-mono-sm">{formatText(contact?.phone)}</span>
          </DetailItem>
        </DetailList>
      </Section>
      <Section title="Address" empty={!hasValues(address)}>
        <DetailList>
          <DetailItem label="Address line 1">{formatText(address?.line1)}</DetailItem>
          <DetailItem label="Address line 2">{formatText(address?.line2)}</DetailItem>
          <DetailItem label="City">{formatText(address?.city)}</DetailItem>
          <DetailItem label="State">{formatText(address?.state)}</DetailItem>
          <DetailItem label="Country">{formatText(address?.country)}</DetailItem>
          <DetailItem label="Postal code">{formatText(address?.postalCode)}</DetailItem>
        </DetailList>
      </Section>
      <Section title="Workspace settings">
        <DetailList className="sm:grid-cols-3">
          <DetailItem label="Timezone">{formatText(settings?.timezone)}</DetailItem>
          <DetailItem label="Locale">{formatText(settings?.locale)}</DetailItem>
          <DetailItem label="Currency">{formatText(settings?.currency)}</DetailItem>
        </DetailList>
        <p className="mt-4 text-body-sm text-text-muted">Usage analytics are always aggregated in UTC regardless of timezone.</p>
      </Section>
    </>
  );
}

/** S18 — Workspace information (read-only). */
export function WorkspaceInformation() {
  const { workspace } = useWorkspaceContext();
  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="Workspace information"
        description="Read-only workspace profile. Contact your platform administrator to change these details."
        meta={<StatusBadge domain="workspace" value={workspace.status} />}
      />
      <Card>
        <CardHeader title="General information" />
        <CardBody>
          <DetailList>
            <DetailItem label="Workspace name">{workspace.name}</DetailItem>
            <DetailItem label="Slug">
              <CopyableId value={workspace.slug} label="Workspace slug" />
            </DetailItem>
            <DetailItem label="Workspace ID">
              <CopyableId value={workspace.id} label="Workspace ID" />
            </DetailItem>
            <DetailItem label="Status">
              <StatusBadge domain="workspace" value={workspace.status} />
            </DetailItem>
            <DetailItem label="Description" className="sm:col-span-2">
              {formatText(workspace.description)}
            </DetailItem>
            <DetailItem label="Created at">
              <span className="font-mono text-mono-sm">{formatDateTimeUtc(workspace.createdAt)}</span>
            </DetailItem>
            <DetailItem label="Updated at">
              <span className="font-mono text-mono-sm">{formatDateTimeUtc(workspace.updatedAt)}</span>
            </DetailItem>
          </DetailList>
        </CardBody>
      </Card>
      <WorkspaceProfileSections workspace={workspace} />
      <Card>
        <CardHeader title="Metadata" />
        <CardBody>
          {workspace.metadata && Object.keys(workspace.metadata).length > 0 ? (
            <JsonViewer value={workspace.metadata} label="Workspace metadata" />
          ) : (
            <p className="text-body-sm text-text-muted">No metadata.</p>
          )}
        </CardBody>
      </Card>
    </PageContainer>
  );
}
