import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".html", ".css", ".scss", ".conf", ".prisma", ".avsc", ".json", ".yml", ".yaml"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || norm.endsWith("package-lock.json") || norm.endsWith("last-scan.json")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py" && ext !== ".conf" && ext !== ".yml" && ext !== ".yaml") {
    src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  }
  return src.split(/\r?\n/).map((line) => {
    if (ext === ".py" || ext === ".conf" || ext === ".yml" || ext === ".yaml") return line.replace(/(^|\s)#.*$/, "$1");
    return line.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "src/queue.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/new\s+Queue\s*\(/.test(code) && !/removeOnComplete|removeOnFail/.test(full)) {
      push("BULLMQ_MISSING_REMOVE_ON_COMPLETE_LEAK", "HIGH", i, 0,
        "BullMQ Queue lacks removeOnComplete/removeOnFail retention bounds, leaking Redis RAM indefinitely.",
        "Configure defaultJobOptions: { removeOnComplete: { count: 500 }, removeOnFail: { count: 1000 } }.");
    }
    if (/new\s+Worker\s*\(/.test(code) && !/\.on\s*\(\s*["']error["']/.test(full)) {
      push("BULLMQ_WORKER_MISSING_ERROR_LISTENER", "HIGH", i, 0,
        "BullMQ Worker without an .on('error', ...) listener can crash Node on unhandled Redis errors.",
        "Attach worker.on('error', handler) immediately after instantiation.");
    }
    if (/\.add\s*\([^)]*(?:fileBuffer|rawBytes|base64Pdf|videoBlob)/i.test(code)) {
      push("BULLMQ_OVERSIZED_PAYLOAD_BLOB", "MEDIUM", i, 0,
        "Storing large binary buffers or base64 blobs directly inside Redis job payloads degrades latency.",
        "Store blobs in object storage and enqueue only the storage key.");
    }
    const att = code.match(/\battempts\s*:\s*(\d+)/);
    if ((att && Number(att[1]) > 20) || (att && !/backoff\s*:/.test(lines.slice(i, i + 3).join(" ")))) {
      push("BULLMQ_INFINITE_ATTEMPTS_OR_NO_BACKOFF", "MEDIUM", i, 0,
        "Excessive retry attempts or retries without backoff amplify downstream outages.",
        "Cap attempts (e.g. 5) and configure exponential backoff with jitter.");
    }
    if (/new\s+Worker\s*\(/.test(code) && /(?:execSync|readFileSync|pbkdf2Sync)\s*\(/.test(full)) {
      push("BULLMQ_CPU_BLOCKING_SYNC_IN_PROCESSOR", "HIGH", i, 0,
        "Synchronous blocking calls inside a BullMQ Worker stall lockDuration renewal and trigger duplicate runs.",
        "Offload heavy sync work or use async I/O so lock renewal stays responsive.");
    }
  }
  return findings;
}
