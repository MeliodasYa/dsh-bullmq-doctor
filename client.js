/**
 * dsh-bullmq-doctor — Browser UI (Apple HIG BullMQ Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-bullmq-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-bullmq-doctor-panel";
    const SIDE_ID = "dsh-bullmq-doctor-side";
    const API_BASE = "/dsh-bullmq-doctor/api";
    const STYLE_ID = "dsh-bullmq-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "BullMQ Doctor",
        "subtitle": "No removeOnComplete · No Worker error · Blob Payload · Retry Storm · Sync Lock Stall",
        "auditTab": "Queue Risks",
        "guardTab": "Worker Factory Gen",
        "hits": "BullMQ Flaws",
        "scanBtn": "Audit BullMQ Queues",
        "genBtn": "Generate Safe Worker",
        "noScan": "Click Audit BullMQ Queues to stop Redis OOM leaks and stalled duplicate jobs.",
        "cleanMsg": "BullMQ queues bound job retention, handle worker errors, and avoid sync blocking."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "BullMQ Doctor 任务队列诊断",
        "subtitle": "缺完成清理撑爆 Redis · 缺错误监听 · 大载荷入队 · 无退避死重试 · 同步阻塞锁超时",
        "auditTab": "队列缺陷",
        "guardTab": "安全 Worker 生成",
        "hits": "BullMQ 隐患",
        "scanBtn": "审计 BullMQ 队列",
        "genBtn": "生成稳健队列与 Worker",
        "noScan": "点击「审计 BullMQ 队列」，抓出已完成任务堆满 Redis 及同步任务卡死导致重复执行的问题。",
        "cleanMsg": "队列淘汰上限、指数退避、异常兜底与载荷字节检查均已配置妥当！"
      }
    };

    const CSS = `
.bm-root { --bm-bg:#f5f5f7; --bm-surface:#ffffff; --bm-glass:rgba(255,255,255,0.78); --bm-fill:rgba(118,118,128,0.12); --bm-border:rgba(60,60,67,0.12); --bm-text:#1d1d1f; --bm-text-2:rgba(29,29,31,0.68); --bm-blue:#0071e3; --bm-green:#248a3d; --bm-red:#d70015; --bm-red-tint:rgba(255,59,48,0.14); --bm-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --bm-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--bm-font); color:var(--bm-text); background:var(--bm-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .bm-root,[data-theme="dark"] .bm-root,[data-color-mode="dark"] .bm-root { --bm-bg:#000000; --bm-surface:#1c1c1e; --bm-glass:rgba(28,28,30,0.78); --bm-fill:rgba(118,118,128,0.24); --bm-border:rgba(255,255,255,0.12); --bm-text:#f5f5f7; --bm-text-2:rgba(245,245,247,0.70); --bm-blue:#0a84ff; --bm-green:#30d158; --bm-red:#ff453a; --bm-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .bm-root { --bm-bg:#000000; --bm-surface:#1c1c1e; --bm-glass:rgba(28,28,30,0.78); --bm-fill:rgba(118,118,128,0.24); --bm-border:rgba(255,255,255,0.12); --bm-text:#f5f5f7; --bm-text-2:rgba(245,245,247,0.70); --bm-blue:#0a84ff; --bm-green:#30d158; --bm-red:#ff453a; --bm-red-tint:rgba(255,69,58,0.18); } }
.bm-num { font-variant-numeric:tabular-nums; }
.bm-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--bm-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--bm-border); flex-wrap:wrap; }
.bm-seg { display:inline-flex; padding:2px; gap:2px; background:var(--bm-fill); border-radius:10px; }
.bm-seg button { border:0; background:transparent; color:var(--bm-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.bm-seg button[aria-selected="true"] { background:var(--bm-surface); color:var(--bm-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.bm-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--bm-fill); color:var(--bm-text); }
.bm-btn-primary { background:var(--bm-blue); color:#fff; }
.bm-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.bm-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.bm-card { background:var(--bm-surface); border:1px solid var(--bm-border); border-radius:14px; padding:13px 15px; }
.bm-kpi-label { font-size:11px; color:var(--bm-text-2); font-weight:500; }
.bm-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.bm-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--bm-border); background:var(--bm-fill); cursor:pointer; }
.bm-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.bm-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--bm-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--bm-text); font-family:var(--bm-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 6L14 6L14 10L4 10L4 6M4 13L17 13L17 17L4 17L4 13M18 6L20 9" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "bm-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("concurrency=10 keepCompleted=500 keepFailed=1000 lockDurationMs=30000");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "bm-root" },
        h("div", { className: "bm-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--bm-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "bm-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "bm-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "bm-btn bm-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "bm-body" },
          h("div", { className: "bm-bento bm-num" },
            h("div", { className: "bm-card" }, h("div", { className: "bm-kpi-label" }, t.filesScanned), h("div", { className: "bm-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "bm-card" }, h("div", { className: "bm-kpi-label" }, t.hits), h("div", { className: "bm-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--bm-red)" : "var(--bm-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "bm-card" }, h("div", { className: "bm-kpi-label" }, t.critical), h("div", { className: "bm-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--bm-red)" : "var(--bm-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "bm-card" }, h("div", { className: "bm-kpi-label" }, t.liveAlerts), h("div", { className: "bm-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "bm-card", style: { color: "var(--bm-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "bm-card", style: { color: "var(--bm-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "bm-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--bm-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "bm-badge", style: { background: "var(--bm-red-tint)", color: "var(--bm-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--bm-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--bm-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "bm-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "bm-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "bm-btn bm-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--bm-mono)", fontSize: 11.5, background: "var(--bm-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "bm-pill bm-num", onClick, title: "Open BullMQ Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `BULLMQ · ${c} flaws` : "BULLMQ · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 152, label: () => "BullMQ Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "BullMQ Doctor",
          guide: [{ id: "bmguide", order: 142, title: () => "BullMQ Doctor", description: () => "BullMQ Redis RAM-Leak & Stalled-Job Auditor" }],
        }), "dsh-bullmq-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-bullmq-doctor-hdr", order: 124 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
