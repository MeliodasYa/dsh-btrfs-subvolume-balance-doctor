/**
 * dsh-btrfs-subvolume-balance-doctor — Browser UI (Apple HIG Btrfs Subvol & Balance Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-btrfs-subvolume-balance-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-btrfs-subvolume-balance-doctor-panel";
    const SIDE_ID = "dsh-btrfs-subvolume-balance-doctor-side";
    const API_BASE = "/dsh-btrfs-subvolume-balance-doctor/api";
    const STYLE_ID = "dsh-btrfs-subvolume-balance-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Btrfs Subvol & Balance Doctor",
        "subtitle": "Safe RAID1/10 · Filtered Balance · Checksums On · discard=async + v2 · Scrub Timer",
        "auditTab": "Btrfs Issues",
        "guardTab": "Btrfs Plan Gen",
        "hits": "Btrfs Issues",
        "scanBtn": "Audit Btrfs",
        "genBtn": "Generate Btrfs Plan",
        "noScan": "Click Audit Btrfs to block RAID5/6 write-holes, unfiltered balance wear, and nodatacow mounts.",
        "cleanMsg": "Safe RAID1/10 profile, filtered balance, CoW checksums, discard=async, space_cache=v2, and scrub set."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Btrfs 子卷与平衡诊断",
        "subtitle": "远离 RAID5/6 · 过滤式平衡 · 保留校验和 · 异步裁剪与 v2 缓存 · 定期 Scrub",
        "auditTab": "文件系统维护隐患",
        "guardTab": "Btrfs 方案生成",
        "hits": "Btrfs 隐患",
        "scanBtn": "审计 Btrfs 配置",
        "genBtn": "生成安全 Btrfs 方案",
        "noScan": "点击「审计 Btrfs 配置」，拦截 RAID5/6 写洞、无过滤全盘重写与全局关闭校验和。",
        "cleanMsg": "安全 RAID 策略、限量过滤平衡、校验和、异步 discard 与定期巡检均已就位！"
      }
    };

    const CSS = `
.bsb-root { --bsb-bg:#f5f5f7; --bsb-surface:#ffffff; --bsb-glass:rgba(255,255,255,0.78); --bsb-fill:rgba(118,118,128,0.12); --bsb-border:rgba(60,60,67,0.12); --bsb-text:#1d1d1f; --bsb-text-2:rgba(29,29,31,0.68); --bsb-blue:#0071e3; --bsb-green:#248a3d; --bsb-red:#d70015; --bsb-red-tint:rgba(255,59,48,0.14); --bsb-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --bsb-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--bsb-font); color:var(--bsb-text); background:var(--bsb-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .bsb-root,[data-theme="dark"] .bsb-root,[data-color-mode="dark"] .bsb-root { --bsb-bg:#000000; --bsb-surface:#1c1c1e; --bsb-glass:rgba(28,28,30,0.78); --bsb-fill:rgba(118,118,128,0.24); --bsb-border:rgba(255,255,255,0.12); --bsb-text:#f5f5f7; --bsb-text-2:rgba(245,245,247,0.70); --bsb-blue:#0a84ff; --bsb-green:#30d158; --bsb-red:#ff453a; --bsb-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .bsb-root { --bsb-bg:#000000; --bsb-surface:#1c1c1e; --bsb-glass:rgba(28,28,30,0.78); --bsb-fill:rgba(118,118,128,0.24); --bsb-border:rgba(255,255,255,0.12); --bsb-text:#f5f5f7; --bsb-text-2:rgba(245,245,247,0.70); --bsb-blue:#0a84ff; --bsb-green:#30d158; --bsb-red:#ff453a; --bsb-red-tint:rgba(255,69,58,0.18); } }
.bsb-num { font-variant-numeric:tabular-nums; }
.bsb-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--bsb-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--bsb-border); flex-wrap:wrap; }
.bsb-seg { display:inline-flex; padding:2px; gap:2px; background:var(--bsb-fill); border-radius:10px; }
.bsb-seg button { border:0; background:transparent; color:var(--bsb-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.bsb-seg button[aria-selected="true"] { background:var(--bsb-surface); color:var(--bsb-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.bsb-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--bsb-fill); color:var(--bsb-text); }
.bsb-btn-primary { background:var(--bsb-blue); color:#fff; }
.bsb-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.bsb-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.bsb-card { background:var(--bsb-surface); border:1px solid var(--bsb-border); border-radius:14px; padding:13px 15px; }
.bsb-kpi-label { font-size:11px; color:var(--bsb-text-2); font-weight:500; }
.bsb-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.bsb-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--bsb-border); background:var(--bsb-fill); cursor:pointer; }
.bsb-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.bsb-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--bsb-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--bsb-text); font-family:var(--bsb-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M6 5L14 5L17 8L14 12L6 12L6 5M6 12L15 12L18 15L15 19L6 19L6 12" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "bsb-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("mountPoint=/srv/data subvol=@data profile=raid1 compress=zstd:3 usageThreshold=50");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "bsb-root" },
        h("div", { className: "bsb-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--bsb-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "bsb-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "bsb-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "bsb-btn bsb-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "bsb-body" },
          h("div", { className: "bsb-bento bsb-num" },
            h("div", { className: "bsb-card" }, h("div", { className: "bsb-kpi-label" }, t.filesScanned), h("div", { className: "bsb-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "bsb-card" }, h("div", { className: "bsb-kpi-label" }, t.hits), h("div", { className: "bsb-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--bsb-red)" : "var(--bsb-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "bsb-card" }, h("div", { className: "bsb-kpi-label" }, t.critical), h("div", { className: "bsb-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--bsb-red)" : "var(--bsb-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "bsb-card" }, h("div", { className: "bsb-kpi-label" }, t.liveAlerts), h("div", { className: "bsb-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "bsb-card", style: { color: "var(--bsb-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "bsb-card", style: { color: "var(--bsb-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "bsb-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--bsb-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "bsb-badge", style: { background: "var(--bsb-red-tint)", color: "var(--bsb-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--bsb-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--bsb-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "bsb-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "bsb-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "bsb-btn bsb-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--bsb-mono)", fontSize: 11.5, background: "var(--bsb-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "bsb-pill bsb-num", onClick, title: "Open Btrfs Subvol & Balance Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `BTRFS · ${c} issues` : "BTRFS · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 1278, label: () => "Btrfs Subvol & Balance Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Btrfs Subvol & Balance Doctor",
          guide: [{ id: "bsbguide", order: 1268, title: () => "Btrfs Subvol & Balance Doctor", description: () => "Btrfs Subvolume Mounts, RAID5/6 Avoidance, Filtered Balance & Scrub Auditor" }],
        }), "dsh-btrfs-subvolume-balance-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-btrfs-subvolume-balance-doctor-hdr", order: 1250 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
