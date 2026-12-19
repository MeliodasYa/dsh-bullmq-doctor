/**
 * dsh-bullmq-doctor - Host Entry (Cordis plugin).
 */
import { ownerAdmission, sendJson } from "./server/auth.mjs";
import { createAuditService } from "./server/service.mjs";

export const name = "dsh-bullmq-doctor";
const API_PREFIX = "/dsh-bullmq-doctor/api";

export function apply(ctx) {
  const service = createAuditService({ ctx });

  ctx.on?.("fs/write-intent", (payload) => {
    try {
      const target = payload?.path || payload?.filePath || "";
      const content = payload?.content || payload?.new_content || "";
      if (target && content) service.observeWriteIntent(target, content);
    } catch {}
  });

  ctx.inject?.(["tools"], (toolCtx) => {
    const tools = toolCtx?.tools;
    if (!tools?.register) return;
    tools.register({
      name: "bullmq_doctor_scan",
      description: "Scan JS/TS BullMQ code for missing removeOnComplete/Fail, missing worker error listeners, oversized payloads, excessive attempts without backoff, and sync lock starvation.",
      parameters: { type: "object", properties: { cwd: { type: "string" }, files: { type: "array", items: { type: "string" } } } },
      output: { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: String(value) }] },
      async execute(args = {}) { return JSON.stringify(service.scanWorkspace(args), null, 2); },
    });
    tools.register({
      name: "bullmq_doctor_generate_worker",
      description: "Generate zero-dep BullMQ defaultJobOptions & guarded Worker factory from 'concurrency=10 keepCompleted=500 keepFailed=1000 lockDurationMs=30000'.",
      parameters: { type: "object", properties: { input: { type: "string" } }, required: ["input"] },
      output: { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: String(value) }] },
      async execute(args = {}) { return JSON.stringify(service.generate(args), null, 2); },
    });
  });

  ctx.inject?.(["connection", "webServer"], (webCtx) => {
    const registerFn = () =>
      webCtx.webServer.register({
        kind: "prefix",
        path: API_PREFIX,
        auth: "required",
        handler: async (req, res, peer) => {
          const admission = ownerAdmission(webCtx.connection, req, peer);
          if (!admission.ok) { sendJson(res, admission.status, { ok: false, error: "unauthorized" }); return; }
          let url;
          try { url = new URL(req.url || "/", "http://localhost"); }
          catch { sendJson(res, 400, { ok: false, error: "invalid-url" }); return; }
          const route = url.pathname.slice(API_PREFIX.length) || "/";
          try { await service.handleHttp(req, res, { route, url, method: req.method || "GET" }); }
          catch (error) {
            ctx.logger?.warn?.(`[dsh-bullmq-doctor] API error: ${String(error?.message || error)}`);
            sendJson(res, 500, { ok: false, error: "internal", message: String(error?.message || error) });
          }
        },
      });
    if (typeof webCtx.effect === "function") webCtx.effect(registerFn, "dsh-bullmq-doctor: API routes");
    else registerFn();
  });
}

export default { name, apply };
