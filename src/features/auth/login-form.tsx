"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/input";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { User } from "@/lib/api/types";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import { safeReturnPath } from "@/lib/utils/safe-url";

/** Decide where a freshly signed-in user should land. */
export async function resolvePostLoginPath(user: User, returnTo: string | null): Promise<string> {
  const safe = safeReturnPath(returnTo);
  if (user.platformRole === "admin") return safe ?? "/admin/dashboard";
  if (safe && !safe.startsWith("/admin")) return safe;

  const result = await api.workspaces.list({ page: 1, limit: 2 });
  if (result.pagination.total === 1 && result.data[0]) {
    return `/workspaces/${result.data[0].id}/dashboard`;
  }
  return "/select-workspace";
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "unauthorized" || error.kind === "validation") {
      return "Invalid email address or password. Check your credentials and try again.";
    }
    return error.message;
  }
  return "Unable to sign in. Try again.";
}

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const reason = params.get("reason");
  const signedOut = params.get("signedOut") === "1";
  const returnTo = params.get("returnTo");
  const [redirecting, setRedirecting] = useState(false);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
  });

  const login = useMutation({
    mutationFn: (values: LoginInput) => api.auth.login({ email: values.email, password: values.password }),
    meta: { skipAuthRedirect: true },
    onSuccess: async (result) => {
      // A different identity may be signing in: never reuse cached tenant data.
      queryClient.clear();
      setRedirecting(true);
      try {
        const destination = await resolvePostLoginPath(result.data.user, returnTo);
        router.replace(destination);
        router.refresh();
      } catch {
        router.replace("/select-workspace");
      }
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    if (login.isPending || redirecting) return;
    login.mutate(values);
  });

  const busy = login.isPending || redirecting;
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="Sign in">
      {reason === "expired" && !login.isError ? (
        <Alert tone="warning">Your session has expired. Sign in again to continue.</Alert>
      ) : null}
      {signedOut && !login.isError ? <Alert tone="info">You have been signed out.</Alert> : null}
      {login.isError ? <Alert tone="error">{loginErrorMessage(login.error)}</Alert> : null}

      <Field label="Email address" error={errors.email?.message} required>
        {(props) => (
          <Input
            {...props}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.example"
            disabled={busy}
            {...form.register("email")}
          />
        )}
      </Field>

      <Field label="Password" error={errors.password?.message} required>
        {(props) => (
          <PasswordInput {...props} autoComplete="current-password" disabled={busy} {...form.register("password")} />
        )}
      </Field>

      <Button type="submit" size="lg" loading={busy} className="w-full">
        {redirecting ? "Redirecting…" : login.isPending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
