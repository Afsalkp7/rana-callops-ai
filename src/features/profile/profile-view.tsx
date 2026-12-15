"use client";

import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DetailItem, DetailList } from "@/components/ui/card";
import { CopyableId } from "@/components/ui/copy-button";
import { ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useSession } from "@/providers/session-provider";
import { api } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query/keys";
import { formatText, fullName, initials } from "@/lib/utils/format";

/** S20 — Read-only profile from GET /auth/me. */
export function ProfileView() {
  const { user: sessionUser, logout, signingOut } = useSession();
  const me = useQuery({
    queryKey: queryKeys.me(),
    queryFn: ({ signal }) => api.auth.me(signal).then((r) => r.data),
    initialData: sessionUser,
    initialDataUpdatedAt: 0, // always revalidate against the backend on mount
  });
  const user = me.data;

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader title="My profile" description="Read-only account identity and platform role details." />
      {me.isError && !user ? (
        <Card>
          <ErrorState error={me.error} onRetry={() => me.refetch()} />
        </Card>
      ) : (
        <Card>
          <CardBody className="flex flex-col items-start gap-4 border-b border-divider sm:flex-row sm:items-center">
            <span
              className="flex size-16 shrink-0 items-center justify-center rounded-full bg-secondary-container font-headline text-headline-md text-on-secondary-container"
              aria-hidden
            >
              {initials(user.firstName, user.lastName)}
            </span>
            <div className="min-w-0">
              <p className="font-headline text-headline-md text-text">{fullName(user.firstName, user.lastName)}</p>
              <p className="break-all text-body-md text-text-secondary">{user.email}</p>
            </div>
          </CardBody>
          <CardHeader title="Account details" className="border-t-0" />
          <CardBody>
            {me.isFetching && me.isStale ? <Skeleton className="mb-4 h-1 w-full" /> : null}
            <DetailList>
              <DetailItem label="First name">{formatText(user.firstName)}</DetailItem>
              <DetailItem label="Last name">{formatText(user.lastName)}</DetailItem>
              <DetailItem label="Email address">{user.email}</DetailItem>
              <DetailItem label="Platform role">
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-label-md text-text-secondary">
                  {user.platformRole === "admin" ? "Platform admin" : "Customer"}
                </span>
              </DetailItem>
              <DetailItem label="User ID" className="sm:col-span-2">
                <CopyableId value={user.id} label="User ID" />
              </DetailItem>
            </DetailList>
            <p className="mt-6 text-body-sm text-text-muted">
              Contact your platform administrator to update account details.
            </p>
          </CardBody>
          <div className="flex justify-end border-t border-divider px-5 py-4">
            <Button variant="secondary" onClick={() => void logout()} loading={signingOut}>
              {signingOut ? null : <LogOut className="size-4" aria-hidden />}
              Sign out
            </Button>
          </div>
        </Card>
      )}
    </PageContainer>
  );
}
