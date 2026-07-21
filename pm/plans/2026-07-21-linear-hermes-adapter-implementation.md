# Linear–Hermes Adapter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Linear Native Agent Session을 Hermes Run API에 연결해 조회, 승인 기반 변경, 정기 실행을 제공하는 소형 Adapter 서비스를 구축한다.

**Architecture:** 공개 HTTPS의 Linear webhook·OAuth install/callback·health 경로만 Adapter가 담당하고 기존 Hermes GUI 경로는 유지한다. Adapter는 Linear 형식을 내부 `AgentEvent`로 바꾸고 Hermes `/v1/runs`를 호출한 뒤 결과를 Linear Agent Activity로 되돌린다. Hermes가 Linear 이슈를 조회·변경하는 outbound 경로는 별도 Linear MCP를 사용한다. 단일 홈서버에서 Node.js 표준 라이브러리와 SQLite만 사용한다.

**Tech Stack:** Node.js 24+, TypeScript 5.x, `node:http`, `node:crypto`, `node:sqlite`, native `fetch`, `node:test`, Linear GraphQL API, Hermes HTTP Run API

## Global Constraints

- Target repository: 새 저장소 `linear-hermes-adapter`.
- Runtime dependency를 추가하지 않는다. TypeScript와 `@types/node`는 개발 의존성만 사용한다.
- Linear Agent API 타입은 `src/linear/` 밖으로 노출하지 않는다.
- Webhook 원문 서명 검증 전 JSON 파싱을 금지한다.
- 수신 이벤트를 SQLite에 저장한 뒤 5초 안에 200을 반환한다.
- 조회 외 모든 쓰기는 같은 Linear Agent Session의 명시적 승인 후 실행한다.
- OAuth token, Connector credential, Linear webhook secret을 prompt·activity·로그에 출력하지 않는다.
- 단일 프로세스·단일 SQLite 파일로 시작한다. 다중 인스턴스는 현재 범위에서 제외한다.

---

## File Map

| 파일 | 책임 |
|---|---|
| `package.json` | 빌드·테스트·실행 명령 |
| `tsconfig.json` | Node ESM TypeScript 설정 |
| `src/config.ts` | 환경 변수 검증 |
| `src/domain.ts` | Linear 비종속 내부 타입 |
| `src/linear/verify-webhook.ts` | Linear HMAC·timestamp 검증 |
| `src/linear/client.ts` | OAuth·GraphQL·Agent Activity |
| `src/hermes/client.ts` | `/v1/runs`·승인·중단 호출 |
| `src/store.ts` | delivery·session·run·승인 상태 SQLite 저장 |
| `src/worker.ts` | pending event 처리와 재시도 |
| `src/server.ts` | health, webhook, OAuth callback HTTP 경로 |
| `src/main.ts` | 구성·저장소·worker·server 조립 |
| `test/*.test.ts` | 단위·통합 테스트 |
| `.env.example` | 필요한 환경 변수 이름만 제공 |
| `README.md` | Linear App과 Hermes 설정·운영 |

### Task 1: 실행 가능한 서비스 골격

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `src/config.ts`
- Create: `src/server.ts`
- Create: `src/main.ts`
- Create: `test/server.test.ts`

**Interfaces:**
- Consumes: `PORT`, `PUBLIC_BASE_URL`, `LINEAR_CLIENT_ID`, `LINEAR_CLIENT_SECRET`, `LINEAR_WEBHOOK_SECRET`, `ADAPTER_MASTER_KEY`, `HERMES_API_URL`, `HERMES_API_KEY`
- Produces: `createServer(deps): http.Server`; `GET /health -> 200 {"status":"ok"}`

- [ ] **Step 1: 패키지와 TypeScript 설정 작성**

```json
{
  "name": "linear-hermes-adapter",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "node --test --import=tsx test/*.test.ts",
    "start": "node dist/src/main.js"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.20.0",
    "typescript": "^5.9.0"
  }
}
```

```json
{
  "compilerOptions": {
    "target": "ES2024",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "noUncheckedIndexedAccess": true
  },
  "include": ["src/**/*.ts", "test/**/*.ts"]
}
```

- [ ] **Step 2: health endpoint 실패 테스트 작성**

```ts
// test/server.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "../src/server.js";

test("GET /health returns ok", async () => {
  const server = createServer({ handleWebhook: async () => undefined });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
  server.close();
});
```

- [ ] **Step 3: 테스트 실패 확인**

Run: `npm install && npm test`

Expected: FAIL because `src/server.ts` does not exist

- [ ] **Step 4: 최소 HTTP server 구현**

```ts
// src/server.ts
import { createServer as createHttpServer } from "node:http";

export function createServer(deps: { handleWebhook(body: Buffer, headers: Record<string, string>): Promise<void> }) {
  return createHttpServer(async (request, response) => {
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "ok" }));
      return;
    }
    response.writeHead(404).end();
  });
}
```

- [ ] **Step 5: config 검증과 main 작성**

```ts
// src/config.ts
const required = [
  "PUBLIC_BASE_URL", "LINEAR_CLIENT_ID", "LINEAR_CLIENT_SECRET",
  "LINEAR_WEBHOOK_SECRET", "OAUTH_STATE_SECRET", "ADAPTER_MASTER_KEY", "HERMES_API_URL", "HERMES_API_KEY"
] as const;

export function loadConfig(env = process.env) {
  for (const key of required) if (!env[key]) throw new Error(`Missing environment variable: ${key}`);
  return { port: Number(env.PORT ?? "8787"), ...Object.fromEntries(required.map(key => [key, env[key]!])) };
}
```

```ts
// src/main.ts
import { loadConfig } from "./config.js";
import { createServer } from "./server.js";

const config = loadConfig();
createServer({ handleWebhook: async () => undefined }).listen(config.port, "127.0.0.1");
```

- [ ] **Step 6: 테스트·빌드 통과 확인**

Run: `npm test && npm run build`

Expected: tests PASS and TypeScript exits 0

- [ ] **Step 7: 커밋**

```bash
git add package.json package-lock.json tsconfig.json src test
git commit -m "chore: scaffold Linear Hermes adapter"
```

### Task 2: Linear Webhook 인증

**Files:**
- Create: `src/linear/verify-webhook.ts`
- Create: `test/verify-webhook.test.ts`

**Interfaces:**
- Consumes: raw body, `Linear-Signature`, secret
- Produces: `verifyLinearSignature(input): boolean`; 서명 확인 뒤 JSON의 `webhookTimestamp`를 별도 검증

- [ ] **Step 1: 유효·변조·만료 서명 테스트 작성**

```ts
// test/verify-webhook.test.ts
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyLinearSignature, verifyWebhookTimestamp } from "../src/linear/verify-webhook.js";

const body = Buffer.from('{"type":"AgentSessionEvent"}');
const secret = "test-secret";
const now = 1_800_000_000_000;
const signature = createHmac("sha256", secret).update(body).digest("hex");

test("accepts valid Linear signature", () => {
  assert(verifyLinearSignature({ body, signature, secret }));
  assert(verifyWebhookTimestamp(now, now));
});

test("rejects changed body and stale timestamp", () => {
  assert(!verifyLinearSignature({ body: Buffer.from("{}"), signature, secret }));
  assert(!verifyWebhookTimestamp(now - 61_000, now));
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/verify-webhook.test.ts`

Expected: FAIL because `verifyLinearWebhook` is missing

- [ ] **Step 3: timing-safe 검증 구현**

```ts
// src/linear/verify-webhook.ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyLinearSignature(input: { body: Buffer; signature: string; secret: string }) {
  const expected = createHmac("sha256", input.secret).update(input.body).digest();
  const actual = Buffer.from(input.signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyWebhookTimestamp(sentAt: unknown, now = Date.now()) {
  return typeof sentAt === "number" && Number.isFinite(sentAt) && Math.abs(now - sentAt) <= 60_000;
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- test/verify-webhook.test.ts`

Expected: 2 tests PASS

- [ ] **Step 5: 커밋**

```bash
git add src/linear/verify-webhook.ts test/verify-webhook.test.ts
git commit -m "feat: verify Linear webhook signatures"
```

### Task 3: 내구성 있는 delivery·session 저장

**Files:**
- Create: `src/domain.ts`
- Create: `src/store.ts`
- Create: `test/store.test.ts`

**Interfaces:**
- Produces: `DeliveryStore.accept(delivery): boolean`, `nextPending(): StoredDelivery | null`, `bindRun(sessionId, runId)`, `findRun(sessionId)`

- [ ] **Step 1: 중복 delivery 테스트 작성**

```ts
// test/store.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { DeliveryStore } from "../src/store.js";

test("accepts a Linear delivery once", () => {
  const store = new DeliveryStore(":memory:");
  const event = { deliveryId: "d1", sessionId: "s1", action: "created", payload: "{}" } as const;
  assert.equal(store.accept(event), true);
  assert.equal(store.accept(event), false);
  assert.equal(store.nextPending()?.deliveryId, "d1");
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/store.test.ts`

Expected: FAIL because `DeliveryStore` is missing

- [ ] **Step 3: SQLite store 구현**

```ts
// src/domain.ts
export type AgentEvent = {
  deliveryId: string;
  sessionId: string;
  action: "created" | "prompted";
  promptContext?: string;
  prompt?: string;
  signal?: "stop";
};
```

```ts
// src/store.ts
import { DatabaseSync } from "node:sqlite";

export class DeliveryStore {
  private db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS deliveries (
        delivery_id TEXT PRIMARY KEY, session_id TEXT NOT NULL, action TEXT NOT NULL,
        payload TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
        available_at INTEGER NOT NULL DEFAULT 0, last_error TEXT
      );
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY, run_id TEXT, status TEXT NOT NULL DEFAULT 'running', pending_action_hash TEXT
      );
    `);
  }
  accept(value: { deliveryId: string; sessionId: string; action: string; payload: string }) {
    const result = this.db.prepare("INSERT OR IGNORE INTO deliveries(delivery_id,session_id,action,payload) VALUES(?,?,?,?)")
      .run(value.deliveryId, value.sessionId, value.action, value.payload);
    return result.changes === 1;
  }
  nextPending() {
    return this.db.prepare("SELECT delivery_id AS deliveryId, session_id AS sessionId, action, payload, attempts FROM deliveries WHERE status='pending' AND available_at <= ? ORDER BY rowid LIMIT 1")
      .get(Date.now()) as { deliveryId: string; sessionId: string; action: string; payload: string; attempts: number } | undefined;
  }
  bindRun(sessionId: string, runId: string) {
    this.db.prepare("INSERT INTO sessions(session_id,run_id) VALUES(?,?) ON CONFLICT(session_id) DO UPDATE SET run_id=excluded.run_id").run(sessionId, runId);
  }
  findRun(sessionId: string) {
    return this.db.prepare("SELECT run_id AS runId, status, pending_action_hash AS pendingActionHash FROM sessions WHERE session_id=?").get(sessionId) as { runId: string; status: string; pendingActionHash?: string } | undefined;
  }
  completeDelivery(deliveryId: string) {
    this.db.prepare("UPDATE deliveries SET status='completed' WHERE delivery_id=?").run(deliveryId);
  }
  rescheduleDelivery(deliveryId: string, error: string, availableAt: number) {
    this.db.prepare("UPDATE deliveries SET attempts=attempts+1, available_at=?, last_error=? WHERE delivery_id=?")
      .run(availableAt, error.slice(0, 500), deliveryId);
  }
  failDelivery(deliveryId: string, error: string) {
    this.db.prepare("UPDATE deliveries SET status='failed', attempts=attempts+1, last_error=? WHERE delivery_id=?")
      .run(error.slice(0, 500), deliveryId);
  }
  setSessionStatus(sessionId: string, status: "running" | "waiting" | "completed" | "failed", pendingActionHash?: string) {
    this.db.prepare("UPDATE sessions SET status=?, pending_action_hash=? WHERE session_id=?")
      .run(status, pendingActionHash ?? null, sessionId);
  }
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- test/store.test.ts`

Expected: test PASS

- [ ] **Step 5: 커밋**

```bash
git add src/domain.ts src/store.ts test/store.test.ts
git commit -m "feat: persist Linear delivery and session state"
```

### Task 4: Hermes Run API client

**Files:**
- Create: `src/hermes/client.ts`
- Create: `test/hermes-client.test.ts`

**Interfaces:**
- Produces: `HermesClient.startRun(request): Promise<{runId:string}>`, `approve(runId, approved)`, `stop(runId)`

- [ ] **Step 1: Run 생성 요청 테스트 작성**

```ts
// test/hermes-client.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { HermesClient } from "../src/hermes/client.js";

test("starts a Hermes run with session metadata", async () => {
  let received = "";
  const client = new HermesClient("http://hermes", "secret", async (_url, init) => {
    received = String(init?.body);
    return new Response(JSON.stringify({ run_id: "r1" }), { status: 202 });
  });
  assert.deepEqual(await client.startRun({ sessionId: "s1", prompt: "inspect APP-1" }), { runId: "r1" });
  assert.match(received, /inspect APP-1/);
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/hermes-client.test.ts`

Expected: FAIL because `HermesClient` is missing

- [ ] **Step 3: client 구현**

```ts
// src/hermes/client.ts
export class HermesClient {
  constructor(private baseUrl: string, private apiKey: string, private request: typeof fetch = fetch) {}
  private headers() { return { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" }; }
  async startRun(value: { sessionId: string; prompt: string }) {
    const response = await this.request(`${this.baseUrl}/v1/runs`, {
      method: "POST", headers: this.headers(), body: JSON.stringify({ prompt: value.prompt, metadata: { linear_session_id: value.sessionId } })
    });
    if (response.status !== 202) throw new Error(`Hermes start failed: ${response.status}`);
    const body = await response.json() as { run_id: string };
    return { runId: body.run_id };
  }
  async approve(runId: string, approved: boolean) {
    const response = await this.request(`${this.baseUrl}/v1/runs/${runId}/approval`, {
      method: "POST", headers: this.headers(), body: JSON.stringify({ approved })
    });
    if (!response.ok) throw new Error(`Hermes approval failed: ${response.status}`);
  }
  async stop(runId: string) {
    const response = await this.request(`${this.baseUrl}/v1/runs/${runId}/stop`, { method: "POST", headers: this.headers() });
    if (!response.ok) throw new Error(`Hermes stop failed: ${response.status}`);
  }
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- test/hermes-client.test.ts`

Expected: test PASS

- [ ] **Step 5: 커밋**

```bash
git add src/hermes test/hermes-client.test.ts
git commit -m "feat: add Hermes Run API client"
```

### Task 5: Linear OAuth와 Agent Activity client

**Files:**
- Create: `src/linear/client.ts`
- Create: `test/linear-client.test.ts`

**Interfaces:**
- Produces: `exchangeCode(code)`, `createActivity(sessionId, content)`, `updateSession(sessionId, input)`

- [ ] **Step 1: GraphQL 오류 처리 테스트 작성**

```ts
// test/linear-client.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { LinearClient } from "../src/linear/client.js";

test("creates an elicitation activity", async () => {
  let query = "";
  const client = new LinearClient("token", async (_url, init) => {
    query = String(init?.body);
    return new Response(JSON.stringify({ data: { agentActivityCreate: { success: true } } }));
  });
  await client.createActivity("s1", { type: "elicitation", body: "승인할까요?" });
  assert.match(query, /AgentActivityCreate/);
  assert.match(query, /승인할까요/);
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/linear-client.test.ts`

Expected: FAIL because `LinearClient` is missing

- [ ] **Step 3: 최소 GraphQL client 구현**

```ts
// src/linear/client.ts
type Activity =
  | { type: "thought" | "elicitation" | "response" | "error"; body: string }
  | { type: "action"; action: string; parameter: string; result?: string };

export class LinearClient {
  constructor(private accessToken: string, private request: typeof fetch = fetch) {}
  async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await this.request("https://api.linear.app/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${this.accessToken}`, "content-type": "application/json" },
      body: JSON.stringify({ query, variables })
    });
    const body = await response.json() as { data?: T; errors?: { message: string }[] };
    if (!response.ok || body.errors?.length || !body.data) throw new Error(body.errors?.[0]?.message ?? `Linear error: ${response.status}`);
    return body.data;
  }
  async createActivity(agentSessionId: string, content: Activity) {
    return this.graphql(`mutation AgentActivityCreate($input: AgentActivityCreateInput!) {
      agentActivityCreate(input: $input) { success }
    }`, { input: { agentSessionId, content } });
  }
  async updateSession(id: string, input: Record<string, unknown>) {
    return this.graphql(`mutation AgentSessionUpdate($id: String!, $input: AgentSessionUpdateInput!) {
      agentSessionUpdate(id: $id, input: $input) { success }
    }`, { id, input });
  }
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- test/linear-client.test.ts`

Expected: test PASS

- [ ] **Step 5: OAuth code exchange 함수 추가**

```ts
// src/linear/client.ts
export async function exchangeLinearCode(code: string, config: {
  clientId: string; clientSecret: string; redirectUri: string;
}, request: typeof fetch = fetch) {
  const body = new URLSearchParams({
    code,
    grant_type: "authorization_code",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri
  });
  const response = await request("https://api.linear.app/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body
  });
  const value = await response.json() as {
    access_token?: string; refresh_token?: string; expires_in?: number; error?: string;
  };
  if (!response.ok || !value.access_token || !value.refresh_token || !value.expires_in) {
    throw new Error(value.error ?? `Linear OAuth error: ${response.status}`);
  }
  return { accessToken: value.access_token, refreshToken: value.refresh_token, expiresIn: value.expires_in };
}
```

테스트에서는 fake fetch가 form body의 `code`와 `redirect_uri`를 검증한다.

- [ ] **Step 6: 테스트·빌드 실행**

Run: `npm test && npm run build`

Expected: all tests PASS, TypeScript exits 0

- [ ] **Step 7: 커밋**

```bash
git add src/linear test/linear-client.test.ts
git commit -m "feat: add Linear OAuth and agent activity client"
```

### Task 6: Agent Session event 변환과 승인 라우팅

**Files:**
- Create: `src/linear/map-event.ts`
- Create: `src/worker.ts`
- Create: `test/worker.test.ts`

**Interfaces:**
- Consumes: persisted `AgentSessionEvent` payload
- Produces: Hermes run 시작 또는 기존 run approval; Linear thought·elicitation·response activity

- [ ] **Step 1: created·prompted 흐름 테스트 작성**

```ts
// test/worker.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { handleAgentEvent } from "../src/worker.js";

test("created starts a run; 승인 approves waiting run", async () => {
  const calls: string[] = [];
  const deps = {
    startRun: async () => { calls.push("start"); return { runId: "r1" }; },
    approve: async () => calls.push("approve"),
    stop: async () => calls.push("stop"),
    findRun: () => ({ runId: "r1", status: "waiting" }),
    bindRun: () => undefined,
    activity: async () => undefined
  };
  await handleAgentEvent({ deliveryId: "d1", sessionId: "s1", action: "created", promptContext: "APP-1" }, deps);
  await handleAgentEvent({ deliveryId: "d2", sessionId: "s1", action: "prompted", prompt: "승인" }, deps);
  assert.deepEqual(calls, ["start", "approve"]);
});

test("보류 rejects a waiting run", async () => {
  let approved: boolean | undefined;
  await handleAgentEvent({ deliveryId: "d3", sessionId: "s1", action: "prompted", prompt: "보류" }, {
    startRun: async () => ({ runId: "unused" }),
    approve: async (_runId, value) => { approved = value; },
    stop: async () => undefined,
    findRun: () => ({ runId: "r1", status: "waiting" }),
    bindRun: () => undefined,
    activity: async () => undefined
  });
  assert.equal(approved, false);
});

test("stop signal stops the current run", async () => {
  let stopped = "";
  await handleAgentEvent({ deliveryId: "d4", sessionId: "s1", action: "prompted", signal: "stop" }, {
    startRun: async () => ({ runId: "unused" }), approve: async () => undefined,
    stop: async runId => { stopped = runId; },
    findRun: () => ({ runId: "r1", status: "running" }), bindRun: () => undefined,
    activity: async () => undefined
  });
  assert.equal(stopped, "r1");
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/worker.test.ts`

Expected: FAIL because `handleAgentEvent` is missing

- [ ] **Step 3: 최소 라우팅 구현**

```ts
// src/worker.ts
import type { AgentEvent } from "./domain.js";

export async function handleAgentEvent(event: AgentEvent, deps: {
  startRun(value: { sessionId: string; prompt: string }): Promise<{ runId: string }>;
  approve(runId: string, approved: boolean): Promise<void>;
  stop(runId: string): Promise<void>;
  findRun(sessionId: string): { runId: string; status: string } | undefined;
  bindRun(sessionId: string, runId: string): void;
  activity(sessionId: string, content: { type: "thought" | "elicitation" | "response"; body: string }): Promise<void>;
}) {
  if (event.action === "created") {
    await deps.activity(event.sessionId, { type: "thought", body: "요청을 확인하고 있습니다." });
    const { runId } = await deps.startRun({ sessionId: event.sessionId, prompt: event.promptContext ?? "" });
    deps.bindRun(event.sessionId, runId);
    return;
  }
  const run = deps.findRun(event.sessionId);
  if (!run) throw new Error(`No Hermes run for session ${event.sessionId}`);
  if (event.signal === "stop") {
    await deps.stop(run.runId);
    return;
  }
  if (run.status === "waiting" && event.prompt?.trim() === "승인") {
    await deps.approve(run.runId, true);
    return;
  }
  if (run.status === "waiting" && event.prompt?.trim() === "보류") {
    await deps.approve(run.runId, false);
    return;
  }
  if (run.status === "waiting" && event.prompt?.trim().startsWith("수정:")) {
    await deps.approve(run.runId, false);
  }
  const { runId } = await deps.startRun({ sessionId: event.sessionId, prompt: event.prompt ?? "" });
  deps.bindRun(event.sessionId, runId);
}
```

- [ ] **Step 4: `mapLinearEvent(payload)` 구현**

`created`는 `promptContext`, `prompted`는 `agentActivity.body`와 `signal`만 내부 `AgentEvent`에 복사한다. 전체 webhook JSON을 Hermes prompt에 넣지 않는다. `stop` signal은 이후 새 도구 호출 없이 현재 Hermes run을 중단한다.

- [ ] **Step 5: 테스트 통과 확인**

Run: `npm test -- test/worker.test.ts`

Expected: test PASS

- [ ] **Step 6: 커밋**

```bash
git add src/worker.ts src/linear/map-event.ts test/worker.test.ts
git commit -m "feat: route Linear agent sessions to Hermes"
```

### Task 7: Webhook endpoint와 background worker 조립

**Files:**
- Modify: `src/server.ts`
- Modify: `src/main.ts`
- Create: `test/webhook.integration.test.ts`

**Interfaces:**
- Consumes: `POST /webhooks/linear` raw body and headers
- Produces: accepted·duplicate `200`, invalid signature or stale timestamp `401`; background Hermes run

- [ ] **Step 1: webhook 통합 테스트 작성**

테스트 server에 유효 서명과 `Linear-Delivery: d1`을 보내 첫 요청과 같은 요청 모두 200을 기대한다. 변조된 body와 60초를 넘긴 `webhookTimestamp`는 401을 기대하고 `startRun`이 호출되지 않았음을 검증한다.

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/webhook.integration.test.ts`

Expected: FAIL because `/webhooks/linear` returns 404

- [ ] **Step 3: raw body 수신과 즉시 응답 구현**

`src/server.ts`에 최대 1 MiB까지 Buffer로 읽는 함수를 추가한다.

```ts
async function readBody(request: import("node:http").IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const value = Buffer.from(chunk);
    size += value.length;
    if (size > 1024 * 1024) throw new Error("body too large");
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
```

서명을 먼저 검증한 다음 JSON을 한 번만 파싱해 `webhookTimestamp`를 검증한다. `DeliveryStore.accept()` 결과와 무관하게 Linear에는 200을 반환한다. Hermes 호출은 응답 이후 worker가 수행한다.

- [ ] **Step 4: pending worker loop 구현**

`src/main.ts`에서 250ms 간격으로 `nextPending()`을 한 건씩 처리한다. 성공은 `completed`, 실패는 attempts를 증가시키고 1초·10초·60초 후 최대 3회 재시도한 뒤 `failed`로 표시한다.

- [ ] **Step 5: 테스트·빌드 통과 확인**

Run: `npm test && npm run build`

Expected: all tests PASS, TypeScript exits 0

- [ ] **Step 6: 커밋**

```bash
git add src/server.ts src/main.ts test/webhook.integration.test.ts
git commit -m "feat: receive and process Linear agent webhooks"
```

### Task 8: OAuth 설치와 token rotation

**Files:**
- Modify: `src/store.ts`
- Create: `src/crypto.ts`
- Modify: `src/server.ts`
- Create: `test/crypto.test.ts`
- Create: `test/oauth.integration.test.ts`

**Interfaces:**
- Produces: `seal(plaintext, key): string`, `open(ciphertext, key): string`; OAuth callback과 refresh가 sealed token pair를 원자적으로 저장

- [ ] **Step 1: 암호화 round-trip·변조 테스트 작성**

AES-256-GCM으로 같은 평문이 매번 다른 암호문이 되고, 복호화가 원문을 반환하며, 한 글자 변조한 암호문은 예외를 발생시키는지 검증한다.

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/crypto.test.ts`

Expected: FAIL because `seal` and `open` are missing

- [ ] **Step 3: `node:crypto` AES-256-GCM 구현**

`ADAPTER_MASTER_KEY`는 base64로 인코딩된 32바이트 키만 허용한다. 저장 문자열 형식은 `v1.<iv-base64>.<tag-base64>.<ciphertext-base64>`로 고정한다.

```ts
// src/crypto.ts
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function decodeKey(value: string) {
  const key = Buffer.from(value, "base64");
  if (key.length !== 32) throw new Error("ADAPTER_MASTER_KEY must decode to 32 bytes");
  return key;
}

export function seal(plaintext: string, encodedKey: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", decodeKey(encodedKey), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function open(value: string, encodedKey: string) {
  const [version, iv, tag, encrypted] = value.split(".");
  if (version !== "v1" || !iv || !tag || !encrypted) throw new Error("invalid sealed value");
  const decipher = createDecipheriv("aes-256-gcm", decodeKey(encodedKey), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}
```

- [ ] **Step 4: 설치 정보 저장소 추가**

`installations` table을 다음 필드로 만든다.

```sql
CREATE TABLE IF NOT EXISTS installations (
  organization_id TEXT PRIMARY KEY,
  app_user_id TEXT NOT NULL,
  access_token_sealed TEXT NOT NULL,
  refresh_token_sealed TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

`saveInstallation()`은 access·refresh token과 만료시각을 한 transaction으로 갱신한다. 평문 token을 field·error·로그에 전달하지 않는다.

- [ ] **Step 5: CSRF-safe OAuth install·callback 연결**

`GET /oauth/linear/install`은 32바이트 nonce와 10분 만료시각을 HMAC한 `state`를 HttpOnly·Secure·SameSite=Lax cookie에 저장하고 Linear authorize URL로 302한다. authorize URL에는 `actor=app`, 필요한 scopes, 동일 redirect URI를 넣는다.

`GET /oauth/linear/callback?code=...&state=...`은 query state와 cookie를 timing-safe 비교하고 만료를 확인한다. code를 token pair로 교환한 뒤 OAuth access token으로 `viewer { id }`와 `organization { id }`를 조회해 sealed token pair와 app user ID를 저장하고 200 설치 완료 HTML을 반환한다. query string과 token을 로그에 남기지 않는다.

- [ ] **Step 6: refresh token rotation 구현**

`expires_at - now <= 300_000`이면 `grant_type=refresh_token`으로 새 token pair를 발급한다. 같은 organization의 동시 refresh는 process 내 단일 Promise로 합치고, rotation 응답의 access·refresh token을 한 transaction으로 교체한다. refresh 실패 시 기존 access token으로 재시도하지 않고 Linear Session에 재설치 URL이 포함된 error activity를 보낸다.

이 단계에서 `LinearClient`의 고정 `accessToken` 생성자를 `getAccessToken(organizationId): Promise<string>` provider로 바꾸고 모든 GraphQL 요청 직전에 유효 token을 받는다. GraphQL이 401이면 조회만 refresh 후 한 번 재시도하고, mutation은 중복 실행 가능성을 피하기 위해 실패로 기록해 action hash 기반 재시도를 요구한다.

- [ ] **Step 7: OAuth 통합 테스트**

가짜 Linear OAuth·GraphQL endpoint로 state 불일치 401, 정상 설치 저장, 만료 5분 전 단일 refresh, refresh token rotation의 원자적 저장을 검증한다.

- [ ] **Step 8: 테스트·빌드 통과 확인**

Run: `npm test && npm run build`

Expected: all tests PASS, TypeScript exits 0

- [ ] **Step 9: 커밋**

```bash
git add src/crypto.ts src/store.ts src/server.ts test/crypto.test.ts test/oauth.integration.test.ts
git commit -m "feat: install and refresh Linear OAuth credentials"
```

### Task 9: Hermes 이벤트를 Linear Activity로 중계

**Files:**
- Modify: `src/hermes/client.ts`
- Create: `src/hermes/map-event.ts`
- Modify: `src/worker.ts`
- Create: `test/map-hermes-event.test.ts`

**Interfaces:**
- Consumes: Hermes `/v1/runs/{id}/events` SSE
- Produces: Linear `thought`, `action`, `elicitation`, `response`, `error` activity와 session 상태

- [ ] **Step 1: 이벤트 매핑 테스트 작성**

Hermes tool start는 Linear `action`, approval request는 `elicitation`, final message는 `response`, failure는 error activity로 변환되는지 table-driven test로 검증한다.

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/map-hermes-event.test.ts`

Expected: FAIL because mapper is missing

- [ ] **Step 3: SSE reader와 순수 mapper 구현**

SSE parser는 `data:` 줄만 JSON으로 파싱하고 blank line에서 한 이벤트를 emit한다.

```ts
// src/hermes/client.ts
export async function* readSse(response: Response): AsyncGenerator<unknown> {
  if (!response.body) throw new Error("Hermes event stream has no body");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    buffer += value ?? "";
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      const data = frame.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\n");
      if (data) yield JSON.parse(data);
    }
    if (done) break;
  }
}
```

mapper는 token delta를 Linear에 매번 보내지 않고 최종 response만 보낸다. tool start·approval·failure만 중간 activity로 노출한다.

- [ ] **Step 4: worker에 이벤트 중계 연결**

run 시작 후 event stream을 읽어 activity를 기록한다. approval request를 받으면 session store 상태를 `waiting`으로 바꾸고 action hash를 저장한다. 완료·실패 시 각각 `completed`, `failed`로 바꾼다.

- [ ] **Step 5: 테스트·빌드 통과 확인**

Run: `npm test && npm run build`

Expected: all tests PASS, TypeScript exits 0

- [ ] **Step 6: 커밋**

```bash
git add src/hermes src/worker.ts test/map-hermes-event.test.ts
git commit -m "feat: stream Hermes run activity to Linear"
```

### Task 10: 설정·배포·Linear MCP 검증

**Files:**
- Create: `.env.example`
- Create: `README.md`

**Interfaces:**
- Produces: Linear private app 설정 절차와 홈서버 운영 명령

- [ ] **Step 1: `.env.example` 작성**

값 없이 다음 이름만 제공한다.

```dotenv
PORT=8787
PUBLIC_BASE_URL=
LINEAR_CLIENT_ID=
LINEAR_CLIENT_SECRET=
LINEAR_WEBHOOK_SECRET=
OAUTH_STATE_SECRET=
ADAPTER_MASTER_KEY=
HERMES_API_URL=http://127.0.0.1:8642
HERMES_API_KEY=
SQLITE_PATH=./data/adapter.sqlite3
```

- [ ] **Step 2: Linear private app 설정 절차 작성**

`actor=app`, `app:mentionable`, `app:assignable`, 필요한 issue·comment 읽기/쓰기 권한, webhook resource `AgentSessionEvent`, callback `$PUBLIC_BASE_URL/oauth/linear/callback`, webhook `$PUBLIC_BASE_URL/webhooks/linear`를 README 설치 절차에 기록한다. OAuth client secret과 webhook secret은 `.env`에만 저장한다.

- [ ] **Step 3: 두 Linear 연결의 책임 구분**

README에 다음 경계를 기록한다.

| 연결 | 목적 | 설정 위치 |
|---|---|---|
| Linear Native Agent OAuth App | Linear mention·delegate를 Adapter로 수신하고 Activity 반환 | Linear Developer Settings + Adapter `.env` |
| Linear remote MCP | Hermes가 이슈·프로젝트를 조회하고 승인된 변경 실행 | Hermes `mcp_servers` |

`hermes setup`에는 Linear 항목이 없으며 provider·gateway 초기 설정과 Linear MCP 설치를 혼동하지 않는다고 명시한다.

- [ ] **Step 4: Hermes Linear MCP 설치**

홈서버의 Hermes에서 다음 순서로 확인한다.

```bash
hermes mcp catalog
hermes mcp install linear
hermes mcp configure linear
hermes mcp test linear
```

Linear가 catalog에 없으면 `hermes update` 후 다시 확인한다. 원격 홈서버에서는 표시된 OAuth URL을 로컬 브라우저에서 승인한 뒤 최종 redirect URL을 터미널의 paste-back prompt에 붙여 넣는다.

초기 tool 선택은 조회와 필요한 issue·project update만 포함하고 삭제·workspace 관리 도구는 제외한다. 설치 결과는 다음 설정과 동등해야 한다.

```yaml
mcp_servers:
  linear:
    url: https://mcp.linear.app/mcp
    auth: oauth
```

- [ ] **Step 5: reverse proxy 경로 기록**

기존 Hermes HTTPS host에서 다음 네 경로만 `127.0.0.1:8787`로 전달하고 나머지는 기존 GUI로 유지하도록 README에 기록한다.

```text
/webhooks/linear
/oauth/linear/install
/oauth/linear/callback
/health
```

- [ ] **Step 6: 전체 검증 실행**

Run: `npm test && npm run build && git diff --check`

Expected: all tests PASS, build exits 0, diff check has no output

- [ ] **Step 7: 로컬 smoke test**

Run: `npm start`

Expected: `curl http://127.0.0.1:8787/health` returns `{"status":"ok"}`

- [ ] **Step 8: 공개 endpoint 검증**

Run: `curl -i "$PUBLIC_BASE_URL/health"`

Expected: HTTP 200. `/webhooks/linear` unsigned POST returns HTTP 401.

- [ ] **Step 9: 최종 커밋**

```bash
git add .env.example README.md
git commit -m "docs: add Linear Hermes adapter deployment guide"
```

### Task 11: 14시 PM 정리 Cron

**Files:**
- Create: `pm/hermes/skills/heymoa-pm/SKILL.md` in `docs`
- Modify: `README.md` in `linear-hermes-adapter`

**Interfaces:**
- Consumes: 당일 13시 Calendar 일정, 연결된 Notion 회의록, Linear 프로젝트·이슈 상태
- Produces: 운영 이슈의 `Agent Action Proposal` comment; 승인 전 제품·일정·이슈 변경 없음

Prerequisite: Task 10의 Linear MCP가 `hermes mcp test linear`을 통과하고 필요한 읽기 도구만 노출되어 있어야 한다.

- [ ] **Step 1: Hermes PM skill 작성**

```markdown
---
name: heymoa-pm
description: Reconcile HeyMoa meetings, plans, and Linear work
version: 1.0.0
platforms: [linux]
metadata:
  hermes:
    tags: [pm, linear, notion, calendar]
    config:
      - key: heymoa.linear_ops_issue
        description: Linear issue identifier that receives daily proposals
        prompt: Which Linear issue should receive PM proposals?
      - key: heymoa.notion_meeting_source
        description: Notion page or database containing meeting notes
        prompt: Which Notion source contains HeyMoa meeting notes?
      - key: heymoa.timezone
        description: Calendar and cron timezone
        default: Asia/Seoul
---
# HeyMoa PM Reconciliation
## When to Use
## Sources and Authority
## Daily Procedure
## Difference Classification
## Approval Boundary
## Output
## Failure Handling
## Verification
```

`## Daily Procedure`는 Calendar에서 당일 13시 회의를 찾고, 연결된 Notion 기록의 안건·결정·작업·질문만 읽은 다음, Linear의 담당자·상태·기한과 비교한다. 추측으로 빈 내용을 채우지 않고 `확인 필요`에 질문·근거 source URL·권장 담당자를 기록한다.

`## Approval Boundary`는 운영 이슈에 proposal comment를 남기는 행위만 사전 승인된 것으로 본다. 이슈 생성·담당자·상태·기한·Calendar·Notion 본문 변경은 comment에서 Hermes를 mention해 새 Agent Session을 시작하고, Hermes가 원본을 다시 확인해 같은 action hash의 elicitation을 표시한 뒤 그 Session에서 승인받아야 실행한다.

- [ ] **Step 2: 고정 출력 형식 기록**

```markdown
# 14:00 PM Reconciliation

## 회의 요약
## 결정 후보
## Linear 차이
## 일정 차이
## 확인 필요
## 변경 제안
## 근거 링크
## Action Hash
```

차이가 없으면 comment를 만들지 않고 최종 응답을 `[SILENT]`로 시작한다. Connector 하나가 실패하면 성공한 원본만으로 변경을 제안하지 않고 실패 원본과 재시도 방법을 기록한다.

- [ ] **Step 3: Hermes에서 외부 skill directory 등록**

홈서버 `~/.hermes/config.yaml`의 기존 설정을 보존하면서 다음 경로를 `skills.external_dirs`에 추가한다.

```yaml
skills:
  external_dirs:
    - /srv/heymoa/docs/pm/hermes/skills
```

Run: `hermes config migrate && hermes skills list`

Expected: `heymoa-pm`이 보이고 세 설정값이 채워짐

- [ ] **Step 4: dry run**

Run: `hermes chat -q "/heymoa-pm 오늘 13시 회의와 Linear를 비교하되 외부 변경 없이 결과만 보여줘"`

Expected: 고정 출력 제목, Calendar·Notion·Linear 근거 URL, action hash가 보이고 외부 원본은 변경되지 않음

- [ ] **Step 5: Cron 생성**

Gateway service의 timezone이 `Asia/Seoul`인지 먼저 확인한 뒤 생성한다.

```bash
hermes cron create "0 14 * * 1-5" \
  "오늘 13시 HeyMoa 회의 기록과 Linear를 /heymoa-pm 절차로 비교하라. 차이가 있으면 설정된 운영 이슈에 승인 가능한 proposal comment 하나만 남기고, 없으면 [SILENT]로 끝내라." \
  --skill heymoa-pm \
  --workdir /srv/heymoa/docs \
  --profile heymoa-pm \
  --deliver local \
  --name "HeyMoa 14:00 PM reconciliation"
```

- [ ] **Step 6: 즉시 실행과 중복 검증**

Run: `hermes cron list`

Expected: 동일 이름의 활성 job이 정확히 하나

앞 단계에 표시된 실제 job ID로 `hermes cron run`을 실행한다.

Expected: 차이가 있으면 운영 이슈에 proposal comment가 한 번만 생기고, 같은 날짜·같은 source hash 재실행은 새 comment를 만들지 않음

- [ ] **Step 7: 운영 문서와 커밋**

Adapter README에 job 이름, job ID 기록 위치, pause·resume·run·remove 명령, 14:10까지 결과가 없을 때 확인 순서를 기록한다.

```bash
git add pm/hermes/skills/heymoa-pm/SKILL.md
git commit -m "docs: add Hermes PM reconciliation skill"
```

### Task 12: APP-93 수용 테스트

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: 실제 Linear private app과 Hermes instance
- Produces: APP-93에 기록할 검증 증거

- [ ] **Step 1: Linear에서 Hermes mention**

Expected: 10초 안에 thought activity가 보이고 최종 조회 답변에 근거 링크가 포함됨

- [ ] **Step 2: Calendar 일정 생성 요청**

Expected: 일정이 즉시 생성되지 않고 변경 미리보기와 elicitation이 표시됨

- [ ] **Step 3: `승인` 응답**

Expected: 같은 Agent Session에서 일정이 한 번 생성되고 결과 URL이 표시됨

- [ ] **Step 4: 동일 webhook 재전송**

Expected: 새 Hermes run이나 중복 일정이 생성되지 않음

- [ ] **Step 5: Connector 장애 검증**

Expected: Linear에 실패 원본과 재시도 안내가 표시되고 다른 원본은 변경되지 않음

- [ ] **Step 6: 운영 결과 기록 커밋**

README의 `Operational verification` 섹션에 실행 날짜, 검증한 흐름, 알려진 제한을 기록한다.

```bash
git add README.md
git commit -m "docs: record Linear Hermes acceptance results"
```
