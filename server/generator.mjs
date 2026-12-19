function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "concurrency=10 keepCompleted=500 keepFailed=1000 lockDurationMs=30000" } = {}) {
  const kv = parseKv(input);
  const concurrency = Number(kv.concurrency || 10);
  const keepCompleted = Number(kv.keepCompleted || 500);
  const keepFailed = Number(kv.keepFailed || 1000);
  const lockDurationMs = Number(kv.lockDurationMs || 30000);
  if (!Number.isInteger(concurrency) || concurrency < 1 || !Number.isInteger(keepCompleted) || keepCompleted < 10 || !Number.isInteger(lockDurationMs) || lockDurationMs < 5000) {
    return { ok: false, error: "Invalid concurrency, keepCompleted (>=10), or lockDurationMs (>=5000)." };
  }
  const lines = [
    "export const defaultJobOptions = {",
    "  attempts: 5,",
    "  backoff: { type: \"exponential\", delay: 1000 },",
    "  removeOnComplete: { count: " + keepCompleted + " },",
    "  removeOnFail: { count: " + keepFailed + " },",
    "};",
    "export const workerOptions = { concurrency: " + concurrency + ", lockDuration: " + lockDurationMs + " };",
    "",
    "export function attachWorkerGuards(worker, logError = () => {}) {",
    "  worker.on(\"error\", (err) => logError(\"worker-error\", err));",
    "  worker.on(\"stalled\", (jobId) => logError(\"worker-stalled\", jobId));",
    "  return worker;",
    "}",
  ];
  return { ok: true, concurrency, keepCompleted, keepFailed, lockDurationMs, code: lines.join("\n") + "\n" };
}
