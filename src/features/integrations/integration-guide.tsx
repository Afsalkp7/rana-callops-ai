"use client";

import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { CopyableId } from "@/components/ui/copy-button";
import { Alert } from "@/components/ui/feedback";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { formatMs, formatMsCompact } from "@/lib/utils/format";
import { retrySchedule } from "@/lib/validation/workspace";

/*
 * Contracts documented here come from the backend source:
 *  - webhooks.controller.ts / call-completed.dto.ts / provider-key.guard.ts
 *  - deliveries/workers/webhook.worker.ts (headers, payload, retries)
 *  - common/utils/webhook-signature.util.ts (sha256=<hex> over `${timestamp}.${payload}`)
 * Placeholder credentials only.
 */

const API_BASE = "https://api.callops.example/api/v1";

const SAMPLE_EVENT = `{
  "eventId": "event_1001",
  "callId": "call_1001",
  "eventType": "call.completed",
  "direction": "inbound",
  "from": "+919845022109",
  "to": "+914023458800",
  "durationSeconds": 222,
  "startedAt": "2026-12-14T11:38:28Z",
  "completedAt": "2026-12-14T11:42:10Z",
  "metadata": { "department": "cardiology-opd" }
}`;

const CURL = `curl -X POST ${API_BASE}/webhooks/provider/call-completed \\
  -H "Content-Type: application/json" \\
  -H "x-provider-key: YOUR_PROVIDER_KEY" \\
  -d '${SAMPLE_EVENT.replace(/\n/g, "\n  ")}'`;

const JS = `const response = await fetch('${API_BASE}/webhooks/provider/call-completed', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-provider-key': process.env.CALLOPS_PROVIDER_KEY,
  },
  body: JSON.stringify({
    eventId: 'event_1001',        // unique per provider event
    callId: 'call_1001',          // idempotency key (per workspace + provider)
    eventType: 'call.completed',
    direction: 'inbound',         // 'inbound' | 'outbound'
    from: '+919845022109',
    to: '+914023458800',
    durationSeconds: 222,         // integer, 0–86400
    startedAt: '2026-12-14T11:38:28Z',   // ISO-8601 with timezone
    completedAt: '2026-12-14T11:42:10Z',
    metadata: { department: 'cardiology-opd' },
  }),
});

const result = await response.json();
// 200 OK: { message, duplicate: false, data, delivery }
// 200 OK on retry of the same callId: { message: 'Call already processed', duplicate: true, data }`;

const OUTBOUND_PAYLOAD = `{
  "eventId": "6f1c2b9e-4a7d-4f3e-9b1a-2c8d7e6f5a40",
  "eventType": "call.completed",
  "workspaceId": "WORKSPACE_ID",
  "occurredAt": "2026-12-14T11:42:10.000Z",
  "data": {
    "id": "INTERNAL_CALL_ID",
    "callId": "call_1001",
    "provider": "generic-provider",
    "direction": "inbound",
    "from": "+919845022109",
    "to": "+914023458800",
    "status": "completed",
    "durationSeconds": 222,
    "startedAt": "2026-12-14T11:38:28.000Z",
    "completedAt": "2026-12-14T11:42:10.000Z",
    "metadata": { "department": "cardiology-opd" }
  }
}`;

const VERIFY = `import crypto from 'node:crypto';
import express from 'express';

const app = express();
const SECRET = process.env.CALLOPS_WEBHOOK_SECRET; // co_whsec_...
const TOLERANCE_SECONDS = 300;
const seen = new Set(); // use a durable store (DB / Redis) in production

// Keep the raw body: the signature covers the exact bytes sent.
app.post('/webhooks/callops', express.raw({ type: 'application/json' }), (req, res) => {
  const rawBody = req.body.toString('utf8');
  const timestamp = req.get('X-Webhook-Timestamp');   // Unix seconds
  const signature = req.get('X-Webhook-Signature');   // "sha256=<hex>"
  const webhookId = req.get('X-Webhook-Id');          // stable across retries and replays

  // 1. Reject stale or future timestamps (replay protection).
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!timestamp || !Number.isFinite(age) || age > TOLERANCE_SECONDS) {
    return res.status(400).send('Stale timestamp');
  }

  // 2. Recompute HMAC-SHA256 over timestamp + "." + rawRequestBody.
  const expected = 'sha256=' + crypto
    .createHmac('sha256', SECRET)
    .update(\`\${timestamp}.\${rawBody}\`, 'utf8')
    .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(signature ?? '');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).send('Invalid signature');
  }

  // 3. Deduplicate: delivery is at-least-once.
  if (seen.has(webhookId)) return res.sendStatus(200);
  seen.add(webhookId);

  const event = JSON.parse(rawBody);
  // ... process event.data ...
  res.sendStatus(200); // any 2xx marks the delivery as delivered
});`;

const HEADERS = [
  ["Content-Type", "application/json"],
  ["X-Webhook-Id", "Logical delivery UUID. Identical across retries and manual replays — use it to deduplicate."],
  ["X-Webhook-Timestamp", "Unix time in seconds when this attempt was signed."],
  ["X-Webhook-Signature", 'sha256=<hex> — HMAC-SHA256 of timestamp + "." + rawRequestBody using your signing secret.'],
  ["X-Webhook-Event", "Event type, currently call.completed."],
];

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={`${n}. ${title}`} />
      <CardBody className="flex flex-col gap-4 text-body-md text-text-secondary">{children}</CardBody>
    </Card>
  );
}

/** S19 — Integration guide. */
export function IntegrationGuide() {
  const { workspace } = useWorkspaceContext();
  const schedule = retrySchedule(workspace.webhook.maxAttempts, workspace.webhook.backoffDelayMs);

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="Integration guide"
        description="Ingest completed call events and verify signed outgoing webhooks using HMAC-SHA256."
      />
      <Alert tone="info">
        Examples use placeholder values. Your provider key and webhook signing secret were shown once when the workspace
        was created and cannot be retrieved here. Replace <code className="font-mono text-mono-sm">{API_BASE}</code> with
        your CallOps API base URL.
      </Alert>

      <Step n={1} title="Send call events (provider → CallOps)">
        <p>
          Server-to-server endpoint. Authenticate with the workspace provider key in the{" "}
          <code className="font-mono text-mono-sm">x-provider-key</code> header. Never call it from a browser.
        </p>
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-muted px-3 py-2">
          <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-mono-sm text-on-primary">POST</span>
          <code className="break-all font-mono text-mono-sm text-text">/api/v1/webhooks/provider/call-completed</code>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-body-sm">
          <li>
            Required: <code className="font-mono">eventId</code>, <code className="font-mono">callId</code> (≤150 chars),{" "}
            <code className="font-mono">eventType</code> = <code className="font-mono">call.completed</code>,{" "}
            <code className="font-mono">direction</code>, <code className="font-mono">durationSeconds</code> (0–86,400),{" "}
            <code className="font-mono">startedAt</code>, <code className="font-mono">completedAt</code>.
          </li>
          <li>Timestamps must be ISO-8601 with an explicit timezone (Z or ±hh:mm); completedAt cannot precede startedAt.</li>
          <li>
            Optional: <code className="font-mono">from</code>, <code className="font-mono">to</code> (≤50 chars),{" "}
            <code className="font-mono">metadata</code> (JSON object, ≤16 KB, ≤5 levels deep).
          </li>
          <li>Responses: 200 processed or duplicate · 400 invalid payload · 401 invalid provider key · 503 retry later.</li>
        </ul>
        <Tabs defaultValue="curl" className="flex flex-col gap-3">
          <TabsList className="self-start">
            <TabsTrigger value="curl">cURL</TabsTrigger>
            <TabsTrigger value="js">JavaScript</TabsTrigger>
            <TabsTrigger value="payload">Payload</TabsTrigger>
          </TabsList>
          <TabsContent value="curl">
            <CodeBlock code={CURL} language="bash" label="cURL example" />
          </TabsContent>
          <TabsContent value="js">
            <CodeBlock code={JS} language="javascript" label="JavaScript example" />
          </TabsContent>
          <TabsContent value="payload">
            <CodeBlock code={SAMPLE_EVENT} language="json" label="Sample call.completed payload" />
          </TabsContent>
        </Tabs>
      </Step>

      <Step n={2} title="Idempotency">
        <p>
          CallOps deduplicates on <strong className="text-text">workspace + provider + callId</strong>. Retrying the same
          event — for example after a timeout — returns <code className="font-mono text-mono-sm">duplicate: true</code> and
          never creates a second call record, usage increment or webhook delivery. Safe retries are encouraged on network
          errors and HTTP 503.
        </p>
      </Step>

      <Step n={3} title="Receive webhooks (CallOps → your CRM)">
        <p>
          Each processed call produces one signed <code className="font-mono text-mono-sm">POST</code> to your configured
          endpoint:
        </p>
        <CopyableId value={workspace.webhook.url} label="Configured endpoint" />
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-body-sm">
            <caption className="sr-only">Outgoing webhook headers</caption>
            <thead className="bg-surface-muted">
              <tr>
                <th scope="col" className="px-4 py-2 text-label-md text-text-secondary">Header</th>
                <th scope="col" className="px-4 py-2 text-label-md text-text-secondary">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {HEADERS.map(([name, desc]) => (
                <tr key={name}>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-mono-sm text-text">{name}</td>
                  <td className="px-4 py-2 text-text-secondary">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CodeBlock code={OUTBOUND_PAYLOAD} language="json" label="Outgoing webhook payload" />
      </Step>

      <Step n={4} title="Verify the signature and timestamp">
        <p>
          The signature input is <code className="font-mono text-mono-sm">timestamp + &quot;.&quot; + rawRequestBody</code>,
          signed with HMAC-SHA256 and sent as <code className="font-mono text-mono-sm">sha256=&lt;hex&gt;</code>. Verify
          against the raw bytes before parsing JSON, compare in constant time, and reject timestamps outside a short
          tolerance window.
        </p>
        <CodeBlock code={VERIFY} language="javascript" label="Signature verification example" />
      </Step>

      <Step n={5} title="Delivery guarantees, retries and dead letters">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="text-text">At-least-once delivery.</strong> The same event may arrive more than once;
            deduplicate on <code className="font-mono text-mono-sm">X-Webhook-Id</code>.
          </li>
          <li>Any 2xx response marks the delivery as delivered. Redirects are not followed.</li>
          <li>
            Failures (non-2xx, timeout after {formatMs(workspace.webhook.timeoutMs)}, network error) retry with exponential
            backoff up to {workspace.webhook.maxAttempts} attempts. Current schedule (estimate):{" "}
            <span className="font-mono text-mono-sm text-text">
              {schedule.map((s) => (s.attempt === 1 ? "immediate" : `+${formatMsCompact(s.delayMs)}`)).join(" → ")}
            </span>
          </li>
          <li>After the final failed attempt the delivery moves to the dead-letter queue.</li>
          <li>
            A workspace owner or platform administrator can <strong className="text-text">replay</strong> a dead-letter
            delivery. Replay re-sends the original payload to the original URL with the same{" "}
            <code className="font-mono text-mono-sm">X-Webhook-Id</code>, resets attempts, and never duplicates call
            records or usage.
          </li>
          <li>If webhooks are disabled, new and pending deliveries are marked as skipped.</li>
        </ul>
      </Step>
    </PageContainer>
  );
}
