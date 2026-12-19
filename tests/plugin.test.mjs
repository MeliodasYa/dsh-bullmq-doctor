import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 BullMQ production flaws", () => {
  const dirty = [
    "const q = new Queue('mail');",
    "await q.add('send', { fileBuffer }, { attempts: 50 });",
    "const w = new Worker('mail', async () => { execSync('convert'); });",
  ].join("\n");
  const rules = new Set(scanText(dirty, "queue.ts").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  const clean = [
    "const q = new Queue('mail', { defaultJobOptions: { removeOnComplete: 100, attempts: 3, backoff: { type: 'exponential' } } });",
    "const w = new Worker('mail', async () => {}); w.on('error', () => {});",
  ].join("\n");
  assert.equal(scanText(clean, "ok.ts").length, 0);
});

test("generator validates bounds and attaches error + stalled listeners", async () => {
  assert.equal(generate({ input: "concurrency=0" }).ok, false);
  const res = generate({ input: "concurrency=8 keepCompleted=200 keepFailed=400 lockDurationMs=30000" });
  assert.equal(res.ok, true);
  const mod = await import("data:text/javascript;base64," + Buffer.from(res.code).toString("base64"));
  assert.equal(mod.defaultJobOptions.removeOnComplete.count, 200);
  const hooks = new Map();
  mod.attachWorkerGuards({ on: (ev, fn) => hooks.set(ev, fn) });
  assert.equal(hooks.has("error") && hooks.has("stalled"), true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-bullmq-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-bullmq-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
