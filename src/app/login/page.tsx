import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowRight, BarChart3, CheckCircle2, Lock, PhoneIncoming, ShieldCheck, Webhook } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

const FLOW = [
  { icon: PhoneIncoming, title: "Provider event", detail: "call.completed", highlight: false },
  { icon: ShieldCheck, title: "Outbox & dedup", detail: "HMAC-SHA256", highlight: true },
  { icon: Webhook, title: "Customer CRM", detail: "200 OK / retry", highlight: false },
];

const CAPABILITIES = [
  {
    icon: CheckCircle2,
    title: "Reliable ingestion & idempotency",
    body: "Deduplicates provider retries so call records and usage never double-count.",
  },
  {
    icon: BarChart3,
    title: "Workspace usage tracking",
    body: "UTC-aligned inbound and outbound call duration telemetry per workspace.",
  },
  {
    icon: Lock,
    title: "Signed webhook delivery",
    body: "Exponential backoff retries, dead-letter inspection and manual replay.",
  },
];

/** S01 — Login. */
export default function LoginPage() {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-12">
      <section className="hidden flex-col justify-between gap-8 bg-inverse p-12 text-inverse-text lg:col-span-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Logo inverse />
          <div className="flex max-w-lg flex-col gap-3">
            <h1 className="text-balance font-headline text-headline-lg">Reliable call events. Reliable integrations.</h1>
            <p className="text-pretty text-body-md text-[#bdc9c6]">
              Multi-tenant backend operations for receiving completed phone-call events, enforcing idempotency,
              tracking workspace usage, and delivering signed webhooks to customer CRMs.
            </p>
          </div>
          <div className="max-w-lg rounded-lg border border-[#3e4947] bg-black/20 p-5">
            <div className="flex items-center justify-between gap-2 text-center">
              {FLOW.map((step, index) => (
                <div key={step.title} className="contents">
                  <div
                    className={`flex-1 rounded-md border bg-inverse px-3 py-2.5 ${step.highlight ? "border-accent/50" : "border-[#3e4947]"}`}
                  >
                    <step.icon className="mx-auto mb-1 size-4 text-accent" aria-hidden />
                    <p className="text-label-md">{step.title}</p>
                    <p className="font-mono text-mono-sm text-[#bdc9c6]">{step.detail}</p>
                  </div>
                  {index < FLOW.length - 1 ? <ArrowRight className="size-4 shrink-0 text-[#6e7977]" aria-hidden /> : null}
                </div>
              ))}
            </div>
          </div>
          <ul className="flex max-w-lg flex-col gap-4">
            {CAPABILITIES.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <item.icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                <div>
                  <p className="text-label-lg">{item.title}</p>
                  <p className="text-body-sm text-[#bdc9c6]">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-body-sm text-[#bdc9c6]">
          Independent technical demonstration · Multi-tenant call-event &amp; webhook infrastructure
        </p>
      </section>
      <main className="flex flex-col items-center justify-center bg-surface p-6 sm:p-12 lg:col-span-6">
        <div className="flex w-full max-w-md flex-col gap-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <header className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-lg text-text">Welcome back</h2>
            <p className="text-body-md text-text-secondary">
              Sign in to access your CallOps workspace or platform console.
            </p>
          </header>
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <LoginForm />
          </Suspense>
          <footer className="flex flex-col gap-1 border-t border-divider pt-4">
            <p className="flex items-center gap-2 text-label-md text-text-secondary">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Secure workspace access
            </p>
            <p className="text-body-sm text-text-muted">Contact your administrator for account access.</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
