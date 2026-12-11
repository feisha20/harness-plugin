window.__ModuleLoader__.load({
  id: '@local/server-monitor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const API_BASE = '/api/server-monitor';

    const css = `
.sm-root {
  --sm-bg: var(--dsw-alias-bg-base, #f6f7f9);
  --sm-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --sm-surface-2: var(--dsw-alias-bg-layer-2, #f1f4f8);
  --sm-border: var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1));
  --sm-border-strong: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.18));
  --sm-ink: var(--dsw-alias-label-primary, #0f172a);
  --sm-muted: var(--dsw-alias-label-secondary, #5b6475);
  --sm-accent: light-dark(#0f766e, #2dd4bf);
  --sm-blue: light-dark(#1d4ed8, #60a5fa);
  --sm-ok: light-dark(#059669, #34d399);
  --sm-warn: light-dark(#d97706, #fbbf24);
  --sm-danger: var(--dsw-alias-state-error-primary, #dc2626);
  --sm-soft: color-mix(in srgb, var(--sm-accent) 10%, var(--sm-surface));
  --sm-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  container-type: inline-size;
  background: color-mix(in srgb, var(--sm-bg) 97%, var(--sm-accent));
  color: var(--sm-ink);
  font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-variant-numeric: tabular-nums;
}
.sm-root *, .sm-root *::before, .sm-root *::after { box-sizing: border-box; }
.sm-root h1, .sm-root h2, .sm-root h3, .sm-root p, .sm-root dl, .sm-root dd, .sm-root pre { margin: 0; }
.sm-root :focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 2px; }

.sm-header {
  flex: none;
  background: var(--sm-surface);
  border-bottom: 1px solid var(--sm-border);
}
.sm-wrap {
  width: min(100%, 1440px);
  margin-inline: auto;
  padding-inline: clamp(12px, 2cqi, 24px);
}
.sm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 0 6px;
  flex-wrap: wrap;
}
.sm-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.sm-mark {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: linear-gradient(135deg, #0f172a, #134e4a);
  color: #5eead4;
  display: grid;
  place-items: center;
  flex: none;
}
.sm-title-box { min-width: 0; }
.sm-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sm-title-row h1 { font-size: 16px; font-weight: 730; letter-spacing: -.2px; }
.sm-sub {
  font-size: 11.5px;
  color: var(--sm-muted);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.sm-controls {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.sm-server-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  flex-wrap: wrap;
}
.sm-server-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid var(--sm-border-strong);
  background: var(--sm-surface-2);
  color: var(--sm-ink);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.sm-server-pill:hover { border-color: var(--sm-accent); }
.sm-server-pill[aria-pressed="true"] {
  background: var(--sm-soft);
  border-color: var(--sm-accent);
  color: var(--sm-accent);
}
.sm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--sm-muted);
  flex: none;
}
.sm-dot.healthy, .sm-dot.ok { background: var(--sm-ok); }
.sm-dot.warning { background: var(--sm-warn); }
.sm-dot.critical, .sm-dot.err { background: var(--sm-danger); }

.sm-nav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid var(--sm-border);
}
.sm-nav {
  display: flex;
  gap: 18px;
  overflow-x: auto;
}
.sm-nav button {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--sm-muted);
  font: inherit;
  font-weight: 620;
  padding: 7px 2px;
  cursor: pointer;
}
.sm-nav button:hover { color: var(--sm-accent); }
.sm-nav button[aria-current="page"] {
  color: var(--sm-accent);
  border-bottom-color: currentColor;
}
.sm-nav-meta {
  font-size: 11.5px;
  color: var(--sm-muted);
  white-space: nowrap;
}

.sm-scroll {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
.sm-content {
  display: grid;
  gap: 12px;
  align-content: start;
  padding: 12px 0 20px;
}

.sm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 30px;
  padding: 4px 11px;
  border-radius: 8px;
  border: 1px solid var(--sm-border-strong);
  background: var(--sm-surface);
  color: var(--sm-ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.sm-btn:hover:not(:disabled) {
  border-color: var(--sm-accent);
  color: var(--sm-accent);
  background: var(--sm-soft);
}
.sm-btn.primary {
  background: var(--sm-accent);
  border-color: var(--sm-accent);
  color: #ffffff;
}
.sm-btn.primary:hover:not(:disabled) {
  filter: brightness(1.06);
  color: #ffffff;
  background: var(--sm-accent);
}
.sm-btn.danger {
  color: var(--sm-danger);
  border-color: color-mix(in srgb, var(--sm-danger) 35%, var(--sm-border));
}
.sm-btn.sm {
  min-height: 24px;
  padding: 2px 7px;
  font-size: 11.5px;
}
.sm-btn.xs {
  min-height: 22px;
  padding: 1px 7px;
  font-size: 11.5px;
  border-radius: 6px;
}
.sm-btn:disabled { opacity: .55; cursor: default; }

.sm-select, .sm-input {
  border: 1px solid var(--sm-border-strong);
  background: var(--sm-bg);
  color: var(--sm-ink);
  border-radius: 8px;
  min-height: 30px;
  padding: 4px 9px;
  font: inherit;
  font-size: 12.5px;
}
.sm-input { width: 100%; min-width: 0; }

.sm-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 650;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface-2);
  color: var(--sm-muted);
  white-space: nowrap;
}
.sm-pill.ok, .sm-pill.healthy {
  color: var(--sm-ok);
  border-color: color-mix(in srgb, var(--sm-ok) 35%, transparent);
  background: color-mix(in srgb, var(--sm-ok) 11%, var(--sm-surface));
}
.sm-pill.warn, .sm-pill.warning {
  color: var(--sm-warn);
  border-color: color-mix(in srgb, var(--sm-warn) 38%, transparent);
  background: color-mix(in srgb, var(--sm-warn) 12%, var(--sm-surface));
}
.sm-pill.danger, .sm-pill.critical {
  color: var(--sm-danger);
  border-color: color-mix(in srgb, var(--sm-danger) 38%, transparent);
  background: color-mix(in srgb, var(--sm-danger) 11%, var(--sm-surface));
}
.sm-pill.info {
  color: var(--sm-blue);
  border-color: color-mix(in srgb, var(--sm-blue) 35%, transparent);
  background: color-mix(in srgb, var(--sm-blue) 10%, var(--sm-surface));
}

.sm-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 13px;
  border-radius: 10px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface);
  font-size: 12.5px;
}
.sm-banner.error {
  color: var(--sm-danger);
  border-color: color-mix(in srgb, var(--sm-danger) 40%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-danger) 7%, var(--sm-surface));
}
.sm-banner.warn {
  color: var(--sm-warn);
  border-color: color-mix(in srgb, var(--sm-warn) 40%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-warn) 7%, var(--sm-surface));
}
.sm-banner.ok {
  color: var(--sm-ok);
  border-color: color-mix(in srgb, var(--sm-ok) 40%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-ok) 7%, var(--sm-surface));
}

.sm-alerts {
  display: grid;
  gap: 8px;
}
.sm-alert-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 9px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface);
  flex-wrap: wrap;
}
.sm-alert-item.critical {
  border-color: color-mix(in srgb, var(--sm-danger) 42%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-danger) 8%, var(--sm-surface));
}
.sm-alert-item.warning {
  border-color: color-mix(in srgb, var(--sm-warn) 42%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-warn) 8%, var(--sm-surface));
}
.sm-alert-main { display: flex; align-items: center; gap: 10px; min-width: 0; flex-wrap: wrap; }
.sm-alert-detail { color: var(--sm-muted); font-size: 12px; }

.sm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.sm-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: start;
}
.sm-card {
  min-width: 0;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface);
  display: grid;
  gap: 8px;
}
.sm-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.sm-card-label {
  font-size: 12px;
  font-weight: 640;
  color: var(--sm-muted);
}
.sm-kpi-val-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.sm-kpi-val {
  font-size: 26px;
  font-weight: 760;
  line-height: 1.1;
  letter-spacing: -.03em;
}
.sm-kpi-sub {
  font-size: 12px;
  color: var(--sm-muted);
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.sm-meter {
  height: 6px;
  border-radius: 999px;
  background: var(--sm-surface-2);
  overflow: hidden;
}
.sm-meter > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--sm-accent);
  transition: width .25s ease;
}
.sm-meter.warn > span { background: var(--sm-warn); }
.sm-meter.critical > span { background: var(--sm-danger); }

.sm-spark {
  width: 96px;
  height: 28px;
  flex: none;
}

.sm-kv {
  display: grid;
  gap: 7px;
}
.sm-kv > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  border-bottom: 1px dashed var(--sm-border);
  padding-bottom: 5px;
}
.sm-kv > div:last-child { border-bottom: 0; padding-bottom: 0; }
.sm-kv dt { color: var(--sm-muted); font-size: 12px; }
.sm-kv dd { font-weight: 620; text-align: right; overflow-wrap: anywhere; }

.sm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.sm-filter-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.sm-table-wrap { overflow-x: auto; }
.sm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.sm-table th, .sm-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--sm-border);
  vertical-align: middle;
}
.sm-table.dense th, .sm-table.dense td {
  padding: 6px 10px;
}
.sm-table.dense.fixed {
  table-layout: fixed;
}
.sm-table tbody tr:last-child td {
  border-bottom: 0;
}
.sm-table th {
  font-size: 11.5px;
  color: var(--sm-muted);
  font-weight: 650;
  white-space: nowrap;
}
.sm-table tbody tr:hover {
  background: color-mix(in srgb, var(--sm-accent) 4%, transparent);
}
.sm-table tbody tr.is-abnormal {
  background: color-mix(in srgb, var(--sm-danger) 5%, transparent);
}
.sm-mono {
  font-family: var(--sm-mono);
  font-size: 11.5px;
}
.sm-port-list {
  display: flex;
  gap: 4px;
  flex-wrap: nowrap;
  overflow: hidden;
  align-items: center;
}
.sm-port-tag {
  font-family: var(--sm-mono);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--sm-surface-2);
  border: 1px solid var(--sm-border);
  white-space: nowrap;
}
.sm-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.sm-row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-wrap: nowrap;
  white-space: nowrap;
}
.sm-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sm-link-btn {
  border: 0;
  background: none;
  padding: 0;
  margin: 0;
  font: inherit;
  font-weight: 660;
  color: var(--sm-ink);
  cursor: pointer;
  text-align: left;
  min-width: 0;
}
.sm-link-btn:hover { color: var(--sm-accent); text-decoration: underline; }
.sm-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--sm-border-strong);
  background: var(--sm-surface-2);
  gap: 2px;
}
.sm-seg button {
  border: 0;
  background: transparent;
  color: var(--sm-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
.sm-seg button[aria-pressed="true"] {
  background: var(--sm-surface);
  color: var(--sm-accent);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.sm-group {
  border: 1px solid var(--sm-border);
  border-radius: 10px;
  background: var(--sm-surface);
  overflow: hidden;
}
.sm-group.has-abnormal {
  border-left: 3px solid var(--sm-danger);
}
.sm-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 36px;
  padding: 6px 12px;
  border: 0;
  border-bottom: 1px solid transparent;
  background: var(--sm-surface-2);
  color: var(--sm-ink);
  font: inherit;
  cursor: pointer;
  text-align: left;
}
.sm-group-head[aria-expanded="true"] {
  border-bottom-color: var(--sm-border);
}
.sm-group-head:hover {
  background: color-mix(in srgb, var(--sm-accent) 7%, var(--sm-surface-2));
}
.sm-group-left, .sm-group-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}
.sm-proj-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.sm-proj-tile {
  display: grid;
  gap: 4px;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface-2);
  color: var(--sm-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.sm-proj-tile:hover {
  border-color: var(--sm-accent);
  background: var(--sm-soft);
}
.sm-proj-tile.has-abnormal {
  border-color: color-mix(in srgb, var(--sm-danger) 42%, var(--sm-border));
  background: color-mix(in srgb, var(--sm-danger) 6%, var(--sm-surface));
}
.sm-live-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.sm-live-box {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--sm-border);
  background: var(--sm-surface-2);
  display: grid;
  gap: 2px;
}
.sm-live-box span { font-size: 11px; color: var(--sm-muted); }
.sm-live-box strong { font-size: 12.5px; font-family: var(--sm-mono); }

.sm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(2, 6, 23, 0.54);
  display: grid;
  place-items: center;
  padding: 16px;
}
.sm-dialog {
  width: min(580px, 100%);
  max-height: 90vh;
  overflow: auto;
  background: var(--sm-surface);
  border: 1px solid var(--sm-border-strong);
  border-radius: 14px;
  padding: 18px 20px;
  display: grid;
  gap: 14px;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.28);
}
.sm-dialog.wide { width: min(880px, 100%); }
.sm-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.sm-fields .wide { grid-column: 1 / -1; }
.sm-field {
  display: grid;
  gap: 4px;
  font-size: 12px;
  color: var(--sm-muted);
}
.sm-logbox {
  background: #0b1220;
  color: #e2e8f0;
  border: 1px solid var(--sm-border-strong);
  border-radius: 10px;
  padding: 12px;
  font: 12px/1.5 var(--sm-mono);
  max-height: 460px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
.sm-empty {
  padding: 36px 20px;
  text-align: center;
  color: var(--sm-muted);
  display: grid;
  gap: 10px;
  justify-items: center;
}

@container (max-width: 1020px) {
  .sm-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sm-table.dense.fixed { table-layout: auto; }
}
@container (max-width: 720px) {
  .sm-kpi-grid, .sm-grid-2, .sm-fields, .sm-proj-grid, .sm-live-strip { grid-template-columns: 1fr; }
  .sm-nav-meta { display: none; }
}
`;

    function Icon({ size = 18 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 3, y: 3, width: 18, height: 7, rx: 2 }),
        h('rect', { x: 3, y: 14, width: 18, height: 7, rx: 2 }),
        h('circle', { cx: 7, cy: 6.5, r: 0.9, fill: 'currentColor' }),
        h('path', { d: 'M11 6.5h6' }),
        h('path', { d: 'M6 17.5h3l1.5-2 2 4 1.5-2H18' }),
      );
    }

    async function api(path, body) {
      const res = await fetch(`${API_BASE}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `请求失败 (${res.status})`);
      return data;
    }

    function fmtBytes(bytes, digits = 1) {
      const n = Number(bytes);
      if (!Number.isFinite(n) || n < 0) return '—';
      if (n < 1024) return `${n} B`;
      const units = ['KiB', 'MiB', 'GiB', 'TiB'];
      let val = n / 1024;
      let idx = 0;
      while (val >= 1024 && idx < units.length - 1) {
        val /= 1024;
        idx += 1;
      }
      return `${val.toFixed(digits)} ${units[idx]}`;
    }

    function fmtRate(bps) {
      if (bps === null || bps === undefined || !Number.isFinite(Number(bps))) return '计算中…';
      return `${fmtBytes(bps, 1)}/s`;
    }

    function fmtTime(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleTimeString('zh-CN', { hour12: false });
    }

    function levelClass(val, warn, crit) {
      if (val >= crit) return 'critical';
      if (val >= warn) return 'warning';
      return '';
    }

    function Sparkline({ values, color = 'var(--sm-accent)', max = 100 }) {
      const nums = (values || []).filter((v) => Number.isFinite(Number(v))).map(Number);
      if (nums.length < 2) {
        return h('svg', { className: 'sm-spark', viewBox: '0 0 96 28' },
          h('line', { x1: 2, y1: 22, x2: 94, y2: 22, stroke: 'var(--sm-border-strong)', strokeDasharray: '2 2' }),
        );
      }
      const w = 96;
      const ht = 28;
      const topMax = Math.max(max, ...nums, 1);
      const step = (w - 4) / Math.max(1, nums.length - 1);
      const pts = nums.map((v, i) => {
        const x = 2 + i * step;
        const y = ht - 3 - Math.min(1, Math.max(0, v / topMax)) * (ht - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      return h('svg', { className: 'sm-spark', viewBox: `0 0 ${w} ${ht}`, 'aria-hidden': 'true' },
        h('polyline', {
          fill: 'none',
          stroke: color,
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          points: pts,
        }),
      );
    }

    function fmtShortStatus(statusStr) {
      const raw = String(statusStr || '').trim();
      if (!raw) return '—';
      const clean = raw.replace(/\s*\((healthy|unhealthy|health:\s*starting)\)\s*/gi, ' ').trim();
      const unitMap = {
        second: '秒', seconds: '秒',
        minute: '分钟', minutes: '分钟',
        hour: '小时', hours: '小时',
        day: '天', days: '天',
        week: '周', weeks: '周',
        month: '个月', months: '个月',
        year: '年', years: '年',
      };
      const translateDur = (d) => {
        const s = d.trim();
        if (/^less than a second$/i.test(s)) return '<1秒';
        if (/^about an? (minute|hour|day|week|month|year)$/i.test(s)) {
          const u = s.split(/\s+/).pop().toLowerCase();
          return `约1${unitMap[u] || u}`;
        }
        const m = s.match(/^(?:about\s+)?(\d+)\s+(seconds?|minutes?|hours?|days?|weeks?|months?|years?)$/i);
        if (m) return `${m[1]}${unitMap[m[2].toLowerCase()] || m[2]}`;
        return s;
      };
      const restartMatch = clean.match(/^Restarting\s*\((\d+)\)\s*(.+?)\s*ago$/i);
      if (restartMatch) return `退出(${restartMatch[1]})·${translateDur(restartMatch[2])}前`;
      const exitedMatch = clean.match(/^Exited\s*\((\d+)\)\s*(.+?)\s*ago$/i);
      if (exitedMatch) return `${translateDur(exitedMatch[2])}前退出`;
      const upMatch = clean.match(/^Up\s+(.+)$/i);
      if (upMatch) return translateDur(upMatch[1]);
      return clean;
    }

    function fmtShortPort(portStr) {
      const s = String(portStr || '').trim();
      const m = s.match(/^(\d+)->(\d+)(\/(?:tcp|udp))?$/i);
      if (m) {
        const proto = m[3] && m[3].toLowerCase() === '/udp' ? '/udp' : '';
        return `:${m[1]}→${m[2]}${proto}`;
      }
      return s.replace(/\/tcp$/i, '');
    }

    function ContainerStateBadge({ c, compact = false }) {
      if (c.state === 'restarting' || c.state === 'dead') {
        return h('span', { className: 'sm-pill danger' }, c.state === 'restarting' ? '重启循环' : '已僵死');
      }
      if (c.health === 'unhealthy') {
        return h('span', { className: 'sm-pill danger' }, '不健康');
      }
      if (c.state === 'running' && c.health === 'healthy') {
        return h('span', { className: 'sm-pill ok' }, compact ? '健康' : '运行中 · 健康');
      }
      if (c.state === 'running' && c.health === 'starting') {
        return h('span', { className: 'sm-pill warn' }, compact ? '启动中' : '启动检测中');
      }
      if (c.state === 'running') {
        return h('span', { className: 'sm-pill ok' }, compact ? '运行' : '运行中');
      }
      if (c.state === 'exited') {
        const isErr = c.exitCode !== null && c.exitCode !== 0;
        return h('span', { className: `sm-pill ${isErr ? 'danger' : 'warn'}` },
          isErr ? `异常(${c.exitCode})` : '已停止');
      }
      return h('span', { className: 'sm-pill warn' }, c.state || '未知');
    }

    function ContainerLogsModal({ state, onClose, onRefresh, onCopy }) {
      const [tail, setTail] = React.useState(120);
      const [keyword, setKeyword] = React.useState('');
      if (!state.open) return null;

      const lines = String(state.logs || '').split(/\r?\n/);
      const filtered = keyword.trim()
        ? lines.filter((l) => l.toLowerCase().includes(keyword.trim().toLowerCase()))
        : lines;

      return h('div', { className: 'sm-backdrop', onClick: (e) => e.target === e.currentTarget && onClose() },
        h('div', { className: 'sm-dialog wide' },
          h('div', { className: 'sm-card-head' },
            h('div', null,
              h('h2', null, `容器日志 · ${state.containerName}`),
              h('div', { className: 'sm-sub' }, `最近 ${state.tail} 行${state.truncated ? '（已截断尾部 200KB）' : ''} · 获取于 ${fmtTime(state.fetchedAt)}`),
            ),
            h('button', { className: 'sm-btn sm', type: 'button', onClick: onClose }, '关闭'),
          ),
          h('div', { className: 'sm-toolbar' },
            h('div', { className: 'sm-filter-group', style: { flex: '1 1 220px' } },
              h('input', {
                className: 'sm-input',
                placeholder: '按关键词过滤日志（如 error / exception / timeout）',
                value: keyword,
                onChange: (e) => setKeyword(e.target.value),
              }),
            ),
            h('div', { className: 'sm-actions' },
              h('select', {
                className: 'sm-select',
                value: tail,
                onChange: (e) => {
                  const nextTail = Number(e.target.value);
                  setTail(nextTail);
                  onRefresh(nextTail);
                },
              },
                h('option', { value: 50 }, '最近 50 行'),
                h('option', { value: 120 }, '最近 120 行'),
                h('option', { value: 300 }, '最近 300 行'),
                h('option', { value: 500 }, '最近 500 行'),
              ),
              h('button', {
                className: 'sm-btn',
                type: 'button',
                disabled: state.loading,
                onClick: () => onRefresh(tail),
              }, state.loading ? '刷新中…' : '刷新'),
              h('button', {
                className: 'sm-btn',
                type: 'button',
                onClick: () => onCopy(filtered.join('\n')),
              }, '复制日志'),
            ),
          ),
          state.error
            ? h('div', { className: 'sm-banner error' }, state.error)
            : h('pre', { className: 'sm-logbox' },
                state.loading && !state.logs
                  ? '正在读取容器日志…'
                  : (filtered.join('\n') || '（无匹配日志输出）'),
              ),
        ),
      );
    }

    function ContainerInspectModal({ state, onClose }) {
      if (!state.open) return null;
      const c = state.data;
      const live = state.live;
      return h('div', { className: 'sm-backdrop', onClick: (e) => e.target === e.currentTarget && onClose() },
        h('div', { className: 'sm-dialog wide' },
          h('div', { className: 'sm-card-head' },
            h('div', null,
              h('h2', null, `容器诊断详情 · ${state.containerName}`),
              c && h('div', { className: 'sm-sub' }, `${c.image} · ${c.shortId}${live?.composeProject ? ` · 项目 ${live.composeProject}` : ''}`),
            ),
            h('button', { className: 'sm-btn sm', type: 'button', onClick: onClose }, '关闭'),
          ),
          live && h('div', { className: 'sm-live-strip' },
            h('div', { className: 'sm-live-box' },
              h('span', null, '实时 CPU'),
              h('strong', null, live.cpuPct !== null && live.cpuPct !== undefined ? `${live.cpuPct}%` : '—'),
            ),
            h('div', { className: 'sm-live-box' },
              h('span', null, '内存占用'),
              h('strong', null, live.memUsageText ? `${live.memPct ?? 0}% (${live.memUsageText})` : '—'),
            ),
            h('div', { className: 'sm-live-box' },
              h('span', null, '网络 Net I/O'),
              h('strong', null, live.netIoText || '—'),
            ),
            h('div', { className: 'sm-live-box' },
              h('span', null, '磁盘 Block I/O · PIDs'),
              h('strong', null, `${live.blockIoText || '—'} · ${live.pids ?? '—'}`),
            ),
          ),
          state.loading && h('div', { className: 'sm-banner' }, '正在读取容器 Inspect 诊断信息…'),
          state.error && h('div', { className: 'sm-banner error' }, state.error),
          c && h('div', { className: 'sm-grid-2' },
            h('div', { className: 'sm-card' },
              h('h3', null, '运行与退出诊断'),
              h('dl', { className: 'sm-kv' },
                h('div', null, h('dt', null, '运行状态'), h('dd', null, c.state)),
                h('div', null, h('dt', null, '最近退出码'), h('dd', { style: c.exitCode ? { color: 'var(--sm-danger)' } : undefined }, String(c.exitCode ?? '—'))),
                h('div', null, h('dt', null, 'OOMKilled'), h('dd', { style: c.oomKilled ? { color: 'var(--sm-danger)' } : undefined }, c.oomKilled ? '是（内存溢出被杀）' : '否')),
                h('div', null, h('dt', null, '累计重启次数'), h('dd', null, String(c.restartCount))),
                h('div', null, h('dt', null, '重启策略'), h('dd', null, c.restartPolicy || 'no')),
                h('div', null, h('dt', null, '最近启动'), h('dd', { className: 'sm-mono' }, c.startedAt ? c.startedAt.slice(0, 19).replace('T', ' ') : '—')),
                h('div', null, h('dt', null, '最近停止'), h('dd', { className: 'sm-mono' }, c.finishedAt && !c.finishedAt.startsWith('0001-') ? c.finishedAt.slice(0, 19).replace('T', ' ') : '—')),
                c.error && h('div', null, h('dt', null, 'Docker 错误'), h('dd', { style: { color: 'var(--sm-danger)' } }, c.error)),
              ),
            ),
            h('div', { className: 'sm-card' },
              h('h3', null, '网络、端口与启动命令'),
              h('dl', { className: 'sm-kv' },
                h('div', null, h('dt', null, '网络'), h('dd', null, c.networks.join(', ') || '—')),
                h('div', null, h('dt', null, '端口映射'), h('dd', { className: 'sm-mono' }, c.ports.join(', ') || '无')),
                h('div', null, h('dt', null, '工作目录'), h('dd', { className: 'sm-mono' }, c.workingDir || '/')),
                h('div', null, h('dt', null, '入口点'), h('dd', { className: 'sm-mono' }, c.entrypoint.join(' ') || '—')),
                h('div', null, h('dt', null, '命令'), h('dd', { className: 'sm-mono' }, c.cmd.join(' ') || '—')),
                h('div', null, h('dt', null, '环境变量键'), h('dd', { className: 'sm-mono' }, c.envKeys.slice(0, 12).join(', ') + (c.envKeys.length > 12 ? ` 等 ${c.envKeys.length} 项` : '') || '—')),
              ),
            ),
          ),
          c && c.healthStatus !== 'none' && h('div', { className: 'sm-card' },
            h('div', { className: 'sm-card-head' },
              h('h3', null, `健康检查记录 (${c.healthStatus})`),
              h('span', { className: `sm-pill ${c.healthStatus === 'healthy' ? 'ok' : 'danger'}` }, `连续失败 ${c.failingStreak} 次`),
            ),
            c.healthLogs.length === 0
              ? h('p', { className: 'sm-sub' }, '暂无健康检查历史记录')
              : h('div', { className: 'sm-kv' },
                  c.healthLogs.map((log, i) =>
                    h('div', { key: i, style: { flexDirection: 'column', alignItems: 'stretch', gap: 4 } },
                      h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: 11.5 } },
                        h('span', { className: 'sm-mono' }, String(log.end || log.start).slice(0, 19).replace('T', ' ')),
                        h('span', { className: `sm-pill ${log.exitCode === 0 ? 'ok' : 'danger'}` }, `Exit ${log.exitCode}`),
                      ),
                      log.output && h('pre', { className: 'sm-logbox', style: { maxHeight: 110, padding: 8 } }, log.output),
                    ),
                  ),
                ),
          ),
          c && c.mounts.length > 0 && h('div', { className: 'sm-card' },
            h('h3', null, `挂载卷 (${c.mounts.length})`),
            h('div', { className: 'sm-table-wrap' },
              h('table', { className: 'sm-table' },
                h('thead', null, h('tr', null, h('th', null, '类型'), h('th', null, '源路径 / 卷名'), h('th', null, '容器内路径'), h('th', null, '权限'))),
                h('tbody', null,
                  c.mounts.map((m, i) =>
                    h('tr', { key: i },
                      h('td', null, m.type),
                      h('td', { className: 'sm-mono' }, m.source),
                      h('td', { className: 'sm-mono' }, m.destination),
                      h('td', null, m.rw ? '读写' : '只读'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    function ConfigModal({ open, onClose, appState, onStateChange, onSelectServer, onNotify }) {
      const [editingId, setEditingId] = React.useState('');
      const [name, setName] = React.useState('');
      const [host, setHost] = React.useState('');
      const [port, setPort] = React.useState(22);
      const [username, setUsername] = React.useState('root');
      const [authType, setAuthType] = React.useState('password');
      const [password, setPassword] = React.useState('');
      const [privateKeyPath, setPrivateKeyPath] = React.useState('');
      const [readOnly, setReadOnly] = React.useState(true);
      const [notes, setNotes] = React.useState('');
      const [thresholds, setThresholds] = React.useState(appState?.thresholds || {});
      const [busy, setBusy] = React.useState('');
      const [testMsg, setTestMsg] = React.useState(null);

      const loadServerForm = React.useCallback((srv) => {
        if (!srv) {
          setEditingId('');
          setName('');
          setHost('');
          setPort(22);
          setUsername('root');
          setAuthType('password');
          setPassword('');
          setPrivateKeyPath('');
          setReadOnly(true);
          setNotes('');
          setTestMsg(null);
          return;
        }
        setEditingId(srv.id);
        setName(srv.name || '');
        setHost(srv.host || '');
        setPort(srv.port || 22);
        setUsername(srv.username || 'root');
        setAuthType(srv.authType === 'key' ? 'key' : 'password');
        setPassword('');
        setPrivateKeyPath(srv.privateKeyPath || '');
        setReadOnly(srv.readOnly !== false);
        setNotes(srv.notes || '');
        setTestMsg(null);
      }, []);

      React.useEffect(() => {
        if (!open) return;
        setThresholds(appState?.thresholds || {});
        const active = (appState?.servers || []).find((s) => s.id === appState?.activeServerId) || appState?.servers?.[0];
        loadServerForm(active || null);
      }, [open, appState, loadServerForm]);

      if (!open) return null;

      const handleTest = async () => {
        setBusy('test');
        setTestMsg(null);
        try {
          const res = await api('/servers/test', {
            id: editingId || undefined,
            host,
            port: Number(port) || 22,
            username,
            authType,
            privateKeyPath,
            readOnly,
            password,
          });
          setTestMsg({ ok: true, text: `连接成功 (${res.latencyMs}ms) · ${res.hostname} · ${res.osName}${res.dockerVersion ? ` · Docker ${res.dockerVersion}` : ''}` });
        } catch (err) {
          setTestMsg({ ok: false, text: err.message });
        } finally {
          setBusy('');
        }
      };

      const handleSave = async (e) => {
        e.preventDefault();
        setBusy('save');
        setTestMsg(null);
        try {
          const res = await api('/servers/save', {
            id: editingId || undefined,
            name,
            host,
            port: Number(port) || 22,
            username,
            authType,
            privateKeyPath,
            readOnly,
            password,
            notes,
            setDefault: true,
          });
          onStateChange(res.state);
          if (res.testResult?.ok) {
            onNotify('ok', `已保存并连通 ${host} (${res.testResult.latencyMs}ms)`);
            onClose();
            onSelectServer(res.savedId);
          } else {
            setTestMsg({ ok: false, text: res.testResult?.error || '已保存，但连通性测试失败' });
          }
        } catch (err) {
          setTestMsg({ ok: false, text: err.message });
        } finally {
          setBusy('');
        }
      };

      const handleDelete = async (id) => {
        setBusy('delete');
        try {
          const nextState = await api('/servers/delete', { serverId: id });
          onStateChange(nextState);
          onNotify('ok', '已移除服务器配置');
          const nextSrv = nextState.servers[0] || null;
          loadServerForm(nextSrv);
        } catch (err) {
          setTestMsg({ ok: false, text: err.message });
        } finally {
          setBusy('');
        }
      };

      const handleSaveThresholds = async () => {
        setBusy('thresholds');
        try {
          const nextState = await api('/settings', { thresholds });
          onStateChange(nextState);
          onNotify('ok', '告警阈值已更新');
        } catch (err) {
          setTestMsg({ ok: false, text: err.message });
        } finally {
          setBusy('');
        }
      };

      return h('div', { className: 'sm-backdrop', onClick: (e) => e.target === e.currentTarget && onClose() },
        h('div', { className: 'sm-dialog wide' },
          h('div', { className: 'sm-card-head' },
            h('div', null,
              h('h2', null, '服务器连接与告警阈值配置'),
              h('div', { className: 'sm-sub' }, '密钥保存在本机 DSH 凭据存储或 .local/secrets.json 中，不会暴露给前端或写入仓库'),
            ),
            h('button', { className: 'sm-btn sm', type: 'button', onClick: onClose }, '关闭'),
          ),
          h('div', { className: 'sm-server-bar', style: { paddingBottom: 0 } },
            (appState?.servers || []).map((srv) =>
              h('button', {
                key: srv.id,
                type: 'button',
                className: 'sm-server-pill',
                'aria-pressed': editingId === srv.id,
                onClick: () => loadServerForm(srv),
              },
                h('span', { className: `sm-dot ${srv.lastTestOk === true ? 'ok' : srv.lastTestOk === false ? 'err' : ''}` }),
                `${srv.name} (${srv.host})`,
              ),
            ),
            h('button', {
              type: 'button',
              className: 'sm-btn sm',
              onClick: () => loadServerForm(null),
            }, '+ 新增服务器'),
          ),
          h('form', { className: 'sm-card', onSubmit: handleSave },
            h('h3', null, editingId ? '编辑服务器' : '添加新服务器'),
            h('div', { className: 'sm-fields' },
              h('label', { className: 'sm-field' }, '显示名称',
                h('input', { className: 'sm-input', required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: '如：测试环境主力机' }),
              ),
              h('label', { className: 'sm-field' }, '主机地址 (IP / 域名)',
                h('input', { className: 'sm-input', required: true, value: host, onChange: (e) => setHost(e.target.value), placeholder: '192.168.1.33' }),
              ),
              h('label', { className: 'sm-field' }, 'SSH 端口',
                h('input', { className: 'sm-input', type: 'number', min: 1, max: 65535, value: port, onChange: (e) => setPort(e.target.value) }),
              ),
              h('label', { className: 'sm-field' }, 'SSH 用户名',
                h('input', { className: 'sm-input', required: true, value: username, onChange: (e) => setUsername(e.target.value), placeholder: 'root' }),
              ),
              h('label', { className: 'sm-field' }, '认证方式',
                h('select', { className: 'sm-select', value: authType, onChange: (e) => setAuthType(e.target.value) },
                  h('option', { value: 'password' }, '密码认证 (SSH_ASKPASS)'),
                  h('option', { value: 'key' }, 'SSH 私钥认证'),
                ),
              ),
              authType === 'password'
                ? h('label', { className: 'sm-field' }, editingId ? 'SSH 密码（留空则保持原密码）' : 'SSH 密码',
                    h('input', { className: 'sm-input', type: 'password', value: password, onChange: (e) => setPassword(e.target.value), placeholder: editingId ? '••••（不修改请留空）' : '输入 SSH 密码' }),
                  )
                : h('label', { className: 'sm-field' }, '私钥路径（留空使用默认 ~/.ssh）',
                    h('input', { className: 'sm-input', value: privateKeyPath, onChange: (e) => setPrivateKeyPath(e.target.value), placeholder: '~/.ssh/id_ed25519' }),
                  ),
              h('label', { className: 'sm-field wide' }, '备注（可选）',
                h('input', { className: 'sm-input', value: notes, onChange: (e) => setNotes(e.target.value), placeholder: '如：部署 pwtest / sag / kuaibuddy 服务' }),
              ),
              h('label', { className: 'sm-field wide', style: { display: 'flex', alignItems: 'center', gap: 8, color: 'var(--sm-ink)', cursor: 'pointer' } },
                h('input', { type: 'checkbox', checked: readOnly, onChange: (e) => setReadOnly(e.target.checked) }),
                '纯只读观测模式（优先走 /usr/local/bin/docker-readonly，禁止在面板执行重启/启停操作）',
              ),
            ),
            testMsg && h('div', { className: `sm-banner ${testMsg.ok ? 'ok' : 'error'}` }, testMsg.text),
            h('div', { className: 'sm-toolbar' },
              editingId
                ? h('button', { className: 'sm-btn danger', type: 'button', disabled: Boolean(busy), onClick: () => handleDelete(editingId) }, '删除服务器')
                : h('span'),
              h('div', { className: 'sm-actions' },
                h('button', { className: 'sm-btn', type: 'button', disabled: Boolean(busy), onClick: handleTest }, busy === 'test' ? '测试中…' : '测试连接'),
                h('button', { className: 'sm-btn primary', type: 'submit', disabled: Boolean(busy) }, busy === 'save' ? '保存中…' : '测试并保存'),
              ),
            ),
          ),
          h('div', { className: 'sm-card' },
            h('div', { className: 'sm-card-head' },
              h('h3', null, '健康告警阈值 (%)'),
              h('button', { className: 'sm-btn sm', type: 'button', disabled: Boolean(busy), onClick: handleSaveThresholds }, busy === 'thresholds' ? '保存中…' : '保存阈值'),
            ),
            h('div', { className: 'sm-fields', style: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' } },
              [
                ['cpuWarn', 'CPU 警告'],
                ['cpuCrit', 'CPU 严重'],
                ['memWarn', '内存警告'],
                ['memCrit', '内存严重'],
                ['swapWarn', 'Swap 警告'],
                ['swapCrit', 'Swap 严重'],
                ['diskWarn', '磁盘警告'],
                ['diskCrit', '磁盘严重'],
              ].map(([key, label]) =>
                h('label', { key, className: 'sm-field' }, label,
                  h('input', {
                    className: 'sm-input',
                    type: 'number',
                    min: 1,
                    max: 100,
                    value: thresholds[key] ?? '',
                    onChange: (e) => setThresholds((prev) => ({ ...prev, [key]: Number(e.target.value) })),
                  }),
                ),
              ),
            ),
          ),
        ),
      );
    }

    function App() {
      const [appState, setAppState] = React.useState(null);
      const [snapshot, setSnapshot] = React.useState(null);
      const [dockerDf, setDockerDf] = React.useState(null);
      const [tab, setTab] = React.useState('overview');
      const [loading, setLoading] = React.useState(false);
      const [loadingDf, setLoadingDf] = React.useState(false);
      const [error, setError] = React.useState('');
      const [banner, setBanner] = React.useState(null);
      const [configOpen, setConfigOpen] = React.useState(false);
      const [containerFilter, setContainerFilter] = React.useState('all');
      const [composeFilter, setComposeFilter] = React.useState('all');
      const [containerSearch, setContainerSearch] = React.useState('');
      const [containerSort, setContainerSort] = React.useState('abnormal');
      const [containerViewMode, setContainerViewMode] = React.useState('grouped');
      const [collapsedGroups, setCollapsedGroups] = React.useState({});
      const [procSort, setProcSort] = React.useState('cpu');
      const [actionBusyId, setActionBusyId] = React.useState('');
      const [logsModal, setLogsModal] = React.useState({
        open: false, containerId: '', containerName: '', logs: '', tail: 120, loading: false, error: '', truncated: false, fetchedAt: '',
      });
      const [inspectModal, setInspectModal] = React.useState({
        open: false, containerId: '', containerName: '', data: null, live: null, loading: false, error: '',
      });

      const pollTimerRef = React.useRef(null);
      const activeReqIdRef = React.useRef(0);

      React.useEffect(() => {
        if (document.getElementById('sm-monitor-style')) return;
        const style = document.createElement('style');
        style.id = 'sm-monitor-style';
        style.textContent = css;
        document.head.appendChild(style);
      }, []);

      const notify = React.useCallback((kind, text) => {
        setBanner({ kind, text });
        setTimeout(() => {
          setBanner((prev) => (prev && prev.text === text ? null : prev));
        }, 4500);
      }, []);

      const fetchSnapshot = React.useCallback(async (serverId, { fresh = false, silent = false } = {}) => {
        const reqId = ++activeReqIdRef.current;
        if (!silent) setLoading(true);
        setError('');
        try {
          const q = new URLSearchParams();
          if (serverId) q.set('serverId', serverId);
          if (fresh) q.set('fresh', '1');
          const data = await api(`/snapshot?${q.toString()}`);
          if (reqId !== activeReqIdRef.current) return;
          setSnapshot(data);
        } catch (err) {
          if (reqId !== activeReqIdRef.current) return;
          setError(err.message);
        } finally {
          if (reqId === activeReqIdRef.current && !silent) {
            setLoading(false);
          }
        }
      }, []);

      const fetchDockerDf = React.useCallback(async (serverId, fresh = false) => {
        if (!serverId) return;
        setLoadingDf(true);
        try {
          const q = new URLSearchParams({ serverId });
          if (fresh) q.set('fresh', '1');
          const data = await api(`/docker/df?${q.toString()}`);
          setDockerDf(data);
        } catch (err) {
          notify('error', `Docker 磁盘统计获取失败: ${err.message}`);
        } finally {
          setLoadingDf(false);
        }
      }, [notify]);

      React.useEffect(() => {
        let mounted = true;
        api('/state')
          .then((st) => {
            if (!mounted) return;
            setAppState(st);
            if (st.activeServerId) {
              fetchSnapshot(st.activeServerId, { fresh: false });
            } else {
              setConfigOpen(true);
            }
          })
          .catch((err) => {
            if (mounted) setError(err.message);
          });
        return () => {
          mounted = false;
        };
      }, [fetchSnapshot]);

      React.useEffect(() => {
        if (pollTimerRef.current) {
          clearTimeout(pollTimerRef.current);
          pollTimerRef.current = null;
        }
        const intervalSec = Number(appState?.pollIntervalSec ?? 15);
        const serverId = appState?.activeServerId;
        if (!serverId || intervalSec <= 0 || configOpen || logsModal.open || inspectModal.open) {
          return undefined;
        }

        let cancelled = false;
        const scheduleNext = () => {
          pollTimerRef.current = setTimeout(async () => {
            if (cancelled) return;
            if (document.visibilityState === 'hidden') {
              scheduleNext();
              return;
            }
            await fetchSnapshot(serverId, { fresh: true, silent: true });
            if (!cancelled) scheduleNext();
          }, intervalSec * 1000);
        };
        scheduleNext();
        return () => {
          cancelled = true;
          if (pollTimerRef.current) {
            clearTimeout(pollTimerRef.current);
            pollTimerRef.current = null;
          }
        };
      }, [appState?.pollIntervalSec, appState?.activeServerId, configOpen, logsModal.open, inspectModal.open, fetchSnapshot]);

      React.useEffect(() => {
        if (tab === 'storage' && appState?.activeServerId && !dockerDf && !loadingDf && snapshot?.docker?.available) {
          fetchDockerDf(appState.activeServerId, false);
        }
      }, [tab, appState?.activeServerId, dockerDf, loadingDf, snapshot?.docker?.available, fetchDockerDf]);

      const handleSelectServer = async (serverId) => {
        try {
          const nextState = await api('/servers/select', { serverId });
          setAppState(nextState);
          setDockerDf(null);
          await fetchSnapshot(serverId, { fresh: false });
        } catch (err) {
          setError(err.message);
        }
      };

      const handlePollChange = async (sec) => {
        try {
          const nextState = await api('/settings', { pollIntervalSec: Number(sec) });
          setAppState(nextState);
        } catch (err) {
          notify('error', err.message);
        }
      };

      const openLogs = async (c, tail = 120) => {
        const serverId = appState?.activeServerId;
        setLogsModal({
          open: true,
          containerId: c.id,
          containerName: c.name,
          logs: '',
          tail,
          loading: true,
          error: '',
          truncated: false,
          fetchedAt: '',
        });
        try {
          const q = new URLSearchParams({ serverId: serverId || '', id: c.id, tail: String(tail) });
          const data = await api(`/containers/logs?${q.toString()}`);
          setLogsModal((prev) => ({
            ...prev,
            loading: false,
            logs: data.logs,
            tail: data.tail,
            truncated: data.truncated,
            fetchedAt: data.fetchedAt,
          }));
        } catch (err) {
          setLogsModal((prev) => ({ ...prev, loading: false, error: err.message }));
        }
      };

      const refreshLogs = async (tail) => {
        const serverId = appState?.activeServerId;
        setLogsModal((prev) => ({ ...prev, loading: true, error: '' }));
        try {
          const q = new URLSearchParams({
            serverId: serverId || '',
            id: logsModal.containerId,
            tail: String(tail),
          });
          const data = await api(`/containers/logs?${q.toString()}`);
          setLogsModal((prev) => ({
            ...prev,
            loading: false,
            logs: data.logs,
            tail: data.tail,
            truncated: data.truncated,
            fetchedAt: data.fetchedAt,
          }));
        } catch (err) {
          setLogsModal((prev) => ({ ...prev, loading: false, error: err.message }));
        }
      };

      const openInspect = async (c) => {
        const serverId = appState?.activeServerId;
        setInspectModal({
          open: true,
          containerId: c.id,
          containerName: c.name,
          data: null,
          live: {
            cpuPct: c.cpuPct,
            memPct: c.memPct,
            memUsageText: c.memUsageText,
            netIoText: c.netIoText,
            blockIoText: c.blockIoText,
            pids: c.pids,
            status: c.status,
            composeProject: c.composeProject,
            composeService: c.composeService,
          },
          loading: true,
          error: '',
        });
        try {
          const q = new URLSearchParams({ serverId: serverId || '', id: c.id });
          const data = await api(`/containers/inspect?${q.toString()}`);
          setInspectModal((prev) => ({ ...prev, loading: false, data: data.container }));
        } catch (err) {
          setInspectModal((prev) => ({ ...prev, loading: false, error: err.message }));
        }
      };

      const runContainerAction = async (c, action) => {
        const actionLabels = { restart: '重启', start: '启动', stop: '停止' };
        const label = actionLabels[action] || action;
        if (!window.confirm(`确认要${label}容器「${c.name}」吗？`)) return;
        setActionBusyId(c.id);
        try {
          await api('/containers/action', {
            serverId: appState?.activeServerId,
            containerId: c.id,
            action,
          });
          notify('ok', `已发送${label}指令：${c.name}`);
          await fetchSnapshot(appState?.activeServerId, { fresh: true });
        } catch (err) {
          notify('error', `容器${label}失败：${err.message}`);
        } finally {
          setActionBusyId('');
        }
      };

      const copyText = async (text) => {
        try {
          await navigator.clipboard.writeText(text || '');
          notify('ok', '已复制到剪贴板');
        } catch {
          notify('error', '复制失败，请手动选中复制');
        }
      };

      const thresholds = appState?.thresholds || {
        cpuWarn: 75, cpuCrit: 90, memWarn: 80, memCrit: 92, swapWarn: 80, swapCrit: 95, diskWarn: 75, diskCrit: 90,
      };
      const servers = appState?.servers || [];
      const activeServer = servers.find((s) => s.id === appState?.activeServerId) || servers[0] || null;
      const isReadOnly = Boolean(snapshot?.server?.readOnly ?? activeServer?.readOnly);
      const healthStatus = snapshot?.health?.status || (activeServer?.lastTestOk === false ? 'critical' : 'ok');
      const alerts = snapshot?.health?.alerts || [];
      const containers = snapshot?.docker?.containers || [];
      const summary = snapshot?.docker?.summary || { total: 0, running: 0, healthy: 0, unhealthy: 0, restarting: 0, stopped: 0, abnormal: 0 };
      const history = snapshot?.history || [];

      const composeProjects = Array.from(
        new Set(containers.map((c) => c.composeProject).filter(Boolean)),
      ).sort();

      const visibleContainers = React.useMemo(() => {
        const q = containerSearch.trim().toLowerCase();
        const filtered = containers.filter((c) => {
          if (containerFilter === 'abnormal' && !c.abnormal) return false;
          if (containerFilter === 'running' && c.state !== 'running') return false;
          if (containerFilter === 'stopped' && (c.state === 'running' || c.state === 'restarting')) return false;
          if (composeFilter === '__standalone__' && c.composeProject) return false;
          if (composeFilter !== 'all' && composeFilter !== '__standalone__' && c.composeProject !== composeFilter) return false;
          if (q) {
            const hay = `${c.name} ${c.image} ${c.composeProject} ${c.ports.join(' ')}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        if (containerSort === 'abnormal') return filtered;
        return [...filtered].sort((a, b) => {
          if (containerSort === 'mem') return (b.memPct ?? -1) - (a.memPct ?? -1);
          if (containerSort === 'cpu') return (b.cpuPct ?? -1) - (a.cpuPct ?? -1);
          return String(a.name).localeCompare(String(b.name));
        });
      }, [containers, containerFilter, composeFilter, containerSearch, containerSort]);

      const buildProjectGroups = React.useCallback((list) => {
        const map = new Map();
        for (const c of list) {
          const key = c.composeProject || '__standalone__';
          const title = c.composeProject || '独立容器';
          if (!map.has(key)) {
            map.set(key, {
              key,
              title,
              isStandalone: !c.composeProject,
              items: [],
              total: 0,
              running: 0,
              abnormal: 0,
              healthy: 0,
              stopped: 0,
              totalCpuPct: 0,
              totalMemBytes: 0,
              exposedPorts: [],
              _portSet: new Set(),
            });
          }
          const g = map.get(key);
          g.items.push(c);
          g.total += 1;
          if (c.state === 'running') g.running += 1;
          else if (c.state !== 'restarting') g.stopped += 1;
          if (c.abnormal) g.abnormal += 1;
          if (c.health === 'healthy') g.healthy += 1;
          if (Number.isFinite(c.cpuPct)) g.totalCpuPct += c.cpuPct;
          if (Number.isFinite(c.memUsedBytes)) g.totalMemBytes += c.memUsedBytes;
          for (const p of c.ports || []) {
            if (p.includes('->') && !g._portSet.has(p)) {
              g._portSet.add(p);
              g.exposedPorts.push(p);
            }
          }
        }
        return Array.from(map.values())
          .map(({ _portSet, ...rest }) => ({
            ...rest,
            totalCpuPct: Math.round(rest.totalCpuPct * 100) / 100,
          }))
          .sort((a, b) => {
            if (a.abnormal !== b.abnormal) return b.abnormal - a.abnormal;
            if (a.isStandalone !== b.isStandalone) return a.isStandalone ? 1 : -1;
            if (a.totalMemBytes !== b.totalMemBytes) return b.totalMemBytes - a.totalMemBytes;
            if (a.total !== b.total) return b.total - a.total;
            return a.title.localeCompare(b.title);
          });
      }, []);

      const allProjectGroups = React.useMemo(() => buildProjectGroups(containers), [containers, buildProjectGroups]);
      const projectGroups = React.useMemo(() => buildProjectGroups(visibleContainers), [visibleContainers, buildProjectGroups]);

      const toggleGroup = (key) => {
        setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
      };
      const allGroupsCollapsed = projectGroups.length > 0 && projectGroups.every((g) => Boolean(collapsedGroups[g.key]));
      const toggleAllGroups = () => {
        if (allGroupsCollapsed) {
          setCollapsedGroups({});
        } else {
          const next = {};
          for (const g of projectGroups) next[g.key] = true;
          setCollapsedGroups(next);
        }
      };

      const rootDisk = snapshot?.disks?.find((d) => d.mountpoint === '/') || snapshot?.disks?.[0] || null;
      const maxDisk = snapshot?.disks?.reduce((acc, d) => (!acc || d.usedPct > acc.usedPct ? d : acc), null) || null;
      const abnormalContainers = containers.filter((c) => c.abnormal);
      const topContainers = [...containers]
        .filter((c) => c.state === 'running')
        .sort((a, b) => (b.memPct ?? 0) - (a.memPct ?? 0))
        .slice(0, 6);

      const jumpFromAlert = (alert) => {
        setTab(alert.targetTab || 'overview');
        if (alert.targetTab === 'containers') {
          setContainerFilter('abnormal');
        }
      };

      const renderOverview = () => {
        if (!snapshot) return null;
        const cpuLvl = levelClass(snapshot.cpu.totalPct, thresholds.cpuWarn, thresholds.cpuCrit);
        const memLvl = levelClass(snapshot.memory.usedPct, thresholds.memWarn, thresholds.memCrit);
        const diskLvl = levelClass(maxDisk?.usedPct ?? 0, thresholds.diskWarn, thresholds.diskCrit);
        const dockerLvl = summary.abnormal > 0 ? 'critical' : summary.stopped > 0 ? 'warning' : 'ok';

        return h(React.Fragment, null,
          alerts.length > 0 && h('div', { className: 'sm-alerts' },
            alerts.map((al, i) =>
              h('div', { key: i, className: `sm-alert-item ${al.level}` },
                h('div', { className: 'sm-alert-main' },
                  h('span', { className: `sm-pill ${al.level === 'critical' ? 'danger' : 'warn'}` }, al.level === 'critical' ? '严重' : '警告'),
                  h('strong', null, al.title),
                  h('span', { className: 'sm-alert-detail' }, al.detail),
                ),
                h('button', { className: 'sm-btn sm', type: 'button', onClick: () => jumpFromAlert(al) }, '定位排查 →'),
              ),
            ),
          ),

          h('div', { className: 'sm-kpi-grid' },
            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('span', { className: 'sm-card-label' }, `CPU 使用率 · ${snapshot.cpu.cores} 核`),
                h('span', { className: `sm-pill ${cpuLvl || 'ok'}` }, `Load ${snapshot.cpu.loadAvg[0]}`),
              ),
              h('div', { className: 'sm-kpi-val-row' },
                h('span', { className: 'sm-kpi-val' }, `${snapshot.cpu.totalPct}%`),
                h(Sparkline, { values: history.map((p) => p.cpuPct), color: cpuLvl === 'critical' ? 'var(--sm-danger)' : 'var(--sm-accent)' }),
              ),
              h('div', { className: `sm-meter ${cpuLvl}` }, h('span', { style: { width: `${Math.min(100, snapshot.cpu.totalPct)}%` } })),
              h('div', { className: 'sm-kpi-sub' },
                h('span', null, `用户 ${snapshot.cpu.userPct}% · 系统 ${snapshot.cpu.systemPct}% · IO等待 ${snapshot.cpu.iowaitPct}%`),
              ),
            ),

            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('span', { className: 'sm-card-label' }, '物理内存与 Swap'),
                snapshot.memory.swapTotalBytes > 0 && h('span', {
                  className: `sm-pill ${levelClass(snapshot.memory.swapUsedPct, thresholds.swapWarn, thresholds.swapCrit) || ''}`,
                }, `Swap ${snapshot.memory.swapUsedPct}%`),
              ),
              h('div', { className: 'sm-kpi-val-row' },
                h('span', { className: 'sm-kpi-val' }, `${snapshot.memory.usedPct}%`),
                h(Sparkline, { values: history.map((p) => p.memPct), color: memLvl === 'critical' ? 'var(--sm-danger)' : 'var(--sm-blue)' }),
              ),
              h('div', { className: `sm-meter ${memLvl}` }, h('span', { style: { width: `${Math.min(100, snapshot.memory.usedPct)}%` } })),
              h('div', { className: 'sm-kpi-sub' },
                h('span', null, `已用 ${fmtBytes(snapshot.memory.usedBytes)} / ${fmtBytes(snapshot.memory.totalBytes)}`),
                h('span', null, `可用 ${fmtBytes(snapshot.memory.availableBytes)}`),
              ),
            ),

            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('span', { className: 'sm-card-label' }, `磁盘空间 (${maxDisk?.mountpoint || '/'})`),
                rootDisk?.inodePct !== null && rootDisk?.inodePct !== undefined &&
                  h('span', { className: `sm-pill ${rootDisk.inodePct >= 85 ? 'warn' : ''}` }, `Inode ${rootDisk.inodePct}%`),
              ),
              h('div', { className: 'sm-kpi-val-row' },
                h('span', { className: 'sm-kpi-val' }, maxDisk ? `${maxDisk.usedPct}%` : '—'),
                h(Sparkline, { values: history.map((p) => p.maxDiskPct), color: diskLvl === 'critical' ? 'var(--sm-danger)' : 'var(--sm-warn)' }),
              ),
              h('div', { className: `sm-meter ${diskLvl}` }, h('span', { style: { width: `${Math.min(100, maxDisk?.usedPct || 0)}%` } })),
              h('div', { className: 'sm-kpi-sub' },
                maxDisk
                  ? h(React.Fragment, null,
                      h('span', null, `已用 ${fmtBytes(maxDisk.usedBytes)} / ${fmtBytes(maxDisk.totalBytes)}`),
                      h('span', null, `剩余 ${fmtBytes(maxDisk.availBytes)}`),
                    )
                  : h('span', null, '未读取到磁盘分区'),
              ),
            ),

            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('span', { className: 'sm-card-label' }, 'Docker 容器健康'),
                h('span', { className: `sm-pill ${dockerLvl}` },
                  summary.abnormal > 0 ? `${summary.abnormal} 异常` : '全部正常'),
              ),
              h('div', { className: 'sm-kpi-val-row' },
                h('span', { className: 'sm-kpi-val' }, `${summary.running} / ${summary.total}`),
                h('button', { className: 'sm-btn sm', type: 'button', onClick: () => setTab('containers') }, '查看全部'),
              ),
              h('div', { className: `sm-meter ${summary.abnormal > 0 ? 'critical' : ''}` },
                h('span', { style: { width: `${summary.total > 0 ? Math.round((summary.running / summary.total) * 100) : 0}%` } }),
              ),
              h('div', { className: 'sm-kpi-sub' },
                h('span', null, `健康 ${summary.healthy} · 不健康 ${summary.unhealthy} · 重启中 ${summary.restarting} · 停止 ${summary.stopped}`),
              ),
            ),
          ),

          h('div', { className: 'sm-grid-2' },
            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('h3', null, abnormalContainers.length > 0 ? `项目健康一览 · 含 ${abnormalContainers.length} 个异常容器` : '项目健康一览'),
                h('button', {
                  className: 'sm-btn sm',
                  type: 'button',
                  onClick: () => {
                    setContainerFilter(abnormalContainers.length > 0 ? 'abnormal' : 'all');
                    setComposeFilter('all');
                    setTab('containers');
                  },
                }, abnormalContainers.length > 0 ? '排查异常' : '全部容器'),
              ),
              snapshot.docker.statsWarning && h('div', { className: 'sm-banner warn' }, snapshot.docker.statsWarning),
              abnormalContainers.length > 0 && h('div', { className: 'sm-table-wrap' },
                h('table', { className: 'sm-table dense' },
                  h('thead', null, h('tr', null, h('th', null, '异常容器'), h('th', null, '状态'), h('th', { style: { textAlign: 'right' } }, '操作'))),
                  h('tbody', null,
                    abnormalContainers.map((c) =>
                      h('tr', { key: c.id, className: 'is-abnormal' },
                        h('td', null,
                          h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                            h('button', { className: 'sm-link-btn', type: 'button', onClick: () => openInspect(c) }, c.name),
                            c.composeProject && h('span', { className: 'sm-pill' }, c.composeProject),
                          ),
                        ),
                        h('td', { style: { whiteSpace: 'nowrap' }, title: c.status },
                          h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                            h(ContainerStateBadge, { c, compact: true }),
                            h('span', { className: 'sm-sub' }, fmtShortStatus(c.status)),
                          ),
                        ),
                        h('td', { style: { textAlign: 'right' } },
                          h('div', { className: 'sm-row-actions' },
                            h('button', { className: 'sm-btn xs', type: 'button', onClick: () => openLogs(c) }, '日志'),
                            h('button', { className: 'sm-btn xs', type: 'button', onClick: () => openInspect(c) }, '详情'),
                            !isReadOnly && h('button', {
                              className: 'sm-btn xs',
                              type: 'button',
                              disabled: actionBusyId === c.id,
                              onClick: () => runContainerAction(c, 'restart'),
                            }, actionBusyId === c.id ? '…' : '重启'),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              allProjectGroups.length === 0
                ? h('p', { className: 'sm-sub' }, snapshot.docker.available ? '当前暂无容器' : (snapshot.docker.error || 'Docker 不可用'))
                : h('div', { className: 'sm-proj-grid' },
                    allProjectGroups.map((g) => {
                      const pillCls = g.abnormal > 0 ? 'danger' : g.running === g.total ? 'ok' : 'warn';
                      const pillText = g.abnormal > 0
                        ? `${g.running}/${g.total} · ${g.abnormal}异常`
                        : g.running === g.total
                          ? `${g.running}/${g.total} 正常`
                          : `${g.running}/${g.total} 运行`;
                      return h('button', {
                        key: g.key,
                        type: 'button',
                        className: `sm-proj-tile ${g.abnormal > 0 ? 'has-abnormal' : ''}`,
                        onClick: () => {
                          setContainerFilter('all');
                          setComposeFilter(g.key);
                          setContainerViewMode('grouped');
                          setCollapsedGroups((prev) => ({ ...prev, [g.key]: false }));
                          setTab('containers');
                        },
                      },
                        h('div', { className: 'sm-card-head' },
                          h('strong', { className: 'sm-ellipsis' }, g.title),
                          h('span', { className: `sm-pill ${pillCls}` }, pillText),
                        ),
                        h('div', { className: 'sm-sub' },
                          h('span', null, `CPU ${g.totalCpuPct}%`),
                          h('span', null, `· 内存 ${fmtBytes(g.totalMemBytes)}`),
                          g.exposedPorts.length > 0 && h('span', { className: 'sm-mono' }, `· ${g.exposedPorts.slice(0, 2).map(fmtShortPort).join(' ')}`),
                        ),
                      );
                    }),
                  ),
            ),

            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('h3', null, '主机概览与网络吞吐'),
                h('span', { className: 'sm-pill info' },
                  `↓ ${fmtRate(snapshot.network.totalRxBytesPerSec)} · ↑ ${fmtRate(snapshot.network.totalTxBytesPerSec)}`),
              ),
              h('dl', { className: 'sm-kv' },
                h('div', null, h('dt', null, '主机名 / 系统'), h('dd', null, `${snapshot.meta.hostname} · ${snapshot.meta.osName}`)),
                h('div', null, h('dt', null, '内核与运行时长'), h('dd', null, `${snapshot.meta.kernel} · 已运行 ${snapshot.meta.uptimeText}`)),
                h('div', null, h('dt', null, 'CPU 型号'), h('dd', null, snapshot.cpu.model)),
                h('div', null, h('dt', null, 'Load Average (1/5/15m)'), h('dd', { className: 'sm-mono' }, `${snapshot.cpu.loadAvg.join(' / ')} · 进程 ${snapshot.cpu.runningTasks ?? '—'}/${snapshot.cpu.totalTasks ?? '—'}`)),
                h('div', null, h('dt', null, '缓存与 Buffers'), h('dd', null, `Cached ${fmtBytes(snapshot.memory.cachedBytes)} · Buffers ${fmtBytes(snapshot.memory.buffersBytes)}`)),
                snapshot.docker.info && h('div', null,
                  h('dt', null, 'Docker 引擎'),
                  h('dd', null, `v${snapshot.docker.info.serverVersion} · ${snapshot.docker.info.storageDriver} · ${snapshot.docker.info.imagesCount} 镜像`),
                ),
              ),
              snapshot.network.interfaces.length > 0 && h('div', { className: 'sm-table-wrap' },
                h('table', { className: 'sm-table' },
                  h('thead', null, h('tr', null, h('th', null, '网卡'), h('th', null, '实时速率 (入/出)'), h('th', null, '累计流量'), h('th', null, '丢包/错包'))),
                  h('tbody', null,
                    snapshot.network.interfaces.map((iface) =>
                      h('tr', { key: iface.name },
                        h('td', { className: 'sm-mono', style: { fontWeight: 650 } }, iface.name),
                        h('td', { className: 'sm-mono' }, `${fmtRate(iface.rxBytesPerSec)} / ${fmtRate(iface.txBytesPerSec)}`),
                        h('td', { className: 'sm-mono' }, `↓ ${fmtBytes(iface.rxBytes)} · ↑ ${fmtBytes(iface.txBytes)}`),
                        h('td', { className: 'sm-mono' }, `${iface.rxDrop + iface.txDrop} / ${iface.rxErrs + iface.txErrs}`),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      };

      const renderContainerTable = (rows, { showProjectBadge = false } = {}) => {
        return h('div', { className: 'sm-table-wrap' },
          h('table', { className: 'sm-table dense fixed' },
            h('colgroup', null,
              h('col'),
              h('col', { style: { width: '162px' } }),
              h('col', { style: { width: '68px' } }),
              h('col', { style: { width: '140px' } }),
              h('col', { style: { width: '150px' } }),
              h('col', { style: { width: isReadOnly ? '112px' : '196px' } }),
            ),
            h('thead', null,
              h('tr', null,
                h('th', null, '容器 / 镜像'),
                h('th', null, '状态'),
                h('th', { style: { textAlign: 'right' } }, 'CPU'),
                h('th', null, '内存'),
                h('th', null, '端口'),
                h('th', { style: { textAlign: 'right' } }, '操作'),
              ),
            ),
            h('tbody', null,
              rows.map((c) => {
                const isBusy = actionBusyId === c.id;
                const dotCls = c.abnormal ? 'critical' : c.state === 'running' ? 'ok' : 'warning';
                const cpuCls = c.cpuPct >= 80 ? 'var(--sm-danger)' : c.cpuPct >= 50 ? 'var(--sm-warn)' : undefined;
                const hoverDetail = [
                  c.image,
                  c.shortId,
                  c.netIoText ? `Net: ${c.netIoText}` : '',
                  c.blockIoText ? `Block: ${c.blockIoText}` : '',
                  c.pids !== null && c.pids !== undefined ? `PIDs: ${c.pids}` : '',
                ].filter(Boolean).join(' · ');

                return h('tr', { key: c.id, className: c.abnormal ? 'is-abnormal' : '' },
                  h('td', { title: hoverDetail },
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 } },
                      h('span', { className: `sm-dot ${dotCls}` }),
                      h('button', {
                        type: 'button',
                        className: 'sm-link-btn sm-ellipsis',
                        onClick: () => openInspect(c),
                      }, c.name),
                      showProjectBadge && c.composeProject && h('span', { className: 'sm-pill' }, c.composeProject),
                    ),
                    h('div', { className: 'sm-sub sm-mono sm-ellipsis' }, c.image),
                  ),
                  h('td', { title: c.status, style: { whiteSpace: 'nowrap' } },
                    h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                      h(ContainerStateBadge, { c, compact: true }),
                      h('span', { className: 'sm-sub' }, fmtShortStatus(c.status)),
                    ),
                  ),
                  h('td', {
                    className: 'sm-mono',
                    style: { textAlign: 'right', whiteSpace: 'nowrap', color: cpuCls, fontWeight: c.cpuPct >= 50 ? 680 : undefined },
                  }, c.cpuPct !== null ? `${c.cpuPct}%` : '—'),
                  h('td', { title: c.memUsageText || '' },
                    c.memPct !== null
                      ? h('div', { style: { display: 'grid', gap: 3 } },
                          h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 11.5 }, className: 'sm-mono' },
                            h('span', null, fmtBytes(c.memUsedBytes)),
                            h('span', { style: { color: 'var(--sm-muted)' } }, `${c.memPct}%`),
                          ),
                          h('div', { className: 'sm-meter', style: { height: 4 } },
                            h('span', {
                              style: {
                                width: `${Math.min(100, c.memPct)}%`,
                                minWidth: c.memPct > 0 ? '3px' : '0px',
                              },
                            }),
                          ),
                        )
                      : '—',
                  ),
                  h('td', { title: c.ports.join(', ') || '无端口映射' },
                    c.ports.length > 0
                      ? h('div', { className: 'sm-port-list' },
                          c.ports.slice(0, 2).map((p, idx) => h('span', { key: idx, className: 'sm-port-tag' }, fmtShortPort(p))),
                          c.ports.length > 2 && h('span', { className: 'sm-port-tag' }, `+${c.ports.length - 2}`),
                        )
                      : h('span', { className: 'sm-sub' }, '—'),
                  ),
                  h('td', { style: { textAlign: 'right' } },
                    h('div', { className: 'sm-row-actions' },
                      h('button', { className: 'sm-btn xs', type: 'button', onClick: () => openLogs(c) }, '日志'),
                      h('button', { className: 'sm-btn xs', type: 'button', onClick: () => openInspect(c) }, '详情'),
                      !isReadOnly && h('button', {
                        className: 'sm-btn xs',
                        type: 'button',
                        disabled: isBusy,
                        onClick: () => runContainerAction(c, 'restart'),
                      }, isBusy ? '…' : '重启'),
                      !isReadOnly && (c.state === 'running'
                        ? h('button', {
                            className: 'sm-btn xs danger',
                            type: 'button',
                            disabled: isBusy,
                            onClick: () => runContainerAction(c, 'stop'),
                          }, '停止')
                        : h('button', {
                            className: 'sm-btn xs',
                            type: 'button',
                            disabled: isBusy,
                            onClick: () => runContainerAction(c, 'start'),
                          }, '启动')),
                    ),
                  ),
                );
              }),
            ),
          ),
        );
      };

      const renderContainers = () => {
        if (!snapshot) return null;
        return h('div', { style: { display: 'grid', gap: 10 } },
          h('div', { className: 'sm-card', style: { padding: '10px 12px' } },
            h('div', { className: 'sm-toolbar' },
              h('div', { className: 'sm-filter-group' },
                [
                  ['all', `全部 (${summary.total})`],
                  ['abnormal', `异常 (${summary.abnormal})`],
                  ['running', `运行中 (${summary.running})`],
                  ['stopped', `已停止 (${summary.stopped + summary.paused})`],
                ].map(([k, label]) =>
                  h('button', {
                    key: k,
                    type: 'button',
                    className: 'sm-server-pill',
                    'aria-pressed': containerFilter === k,
                    onClick: () => setContainerFilter(k),
                  }, label),
                ),
                h('div', { className: 'sm-seg' },
                  h('button', {
                    type: 'button',
                    'aria-pressed': containerViewMode === 'grouped',
                    onClick: () => setContainerViewMode('grouped'),
                  }, '项目分组'),
                  h('button', {
                    type: 'button',
                    'aria-pressed': containerViewMode === 'flat',
                    onClick: () => setContainerViewMode('flat'),
                  }, '平铺列表'),
                ),
              ),
              h('div', { className: 'sm-actions', style: { justifyContent: 'flex-end' } },
                composeFilter !== 'all' && h('button', {
                  className: 'sm-btn sm',
                  type: 'button',
                  onClick: () => setComposeFilter('all'),
                }, `项目: ${composeFilter === '__standalone__' ? '独立容器' : composeFilter} ✕`),
                containerViewMode === 'grouped' && projectGroups.length > 1 && h('button', {
                  className: 'sm-btn sm',
                  type: 'button',
                  onClick: toggleAllGroups,
                }, allGroupsCollapsed ? '全部展开' : '全部折叠'),
                composeProjects.length > 0 && h('select', {
                  className: 'sm-select',
                  value: composeFilter,
                  onChange: (e) => setComposeFilter(e.target.value),
                },
                  h('option', { value: 'all' }, `所有项目 (${allProjectGroups.length})`),
                  composeProjects.map((p) => h('option', { key: p, value: p }, p)),
                  containers.some((c) => !c.composeProject) && h('option', { value: '__standalone__' }, '独立容器'),
                ),
                h('select', {
                  className: 'sm-select',
                  value: containerSort,
                  onChange: (e) => setContainerSort(e.target.value),
                },
                  h('option', { value: 'abnormal' }, '排序：异常优先'),
                  h('option', { value: 'mem' }, '排序：内存占用'),
                  h('option', { value: 'cpu' }, '排序：CPU 占用'),
                  h('option', { value: 'name' }, '排序：名称 A-Z'),
                ),
                h('input', {
                  className: 'sm-input',
                  style: { width: 190 },
                  placeholder: '搜索项目 / 容器 / 端口',
                  value: containerSearch,
                  onChange: (e) => setContainerSearch(e.target.value),
                }),
              ),
            ),
          ),

          snapshot.docker.statsWarning && h('div', { className: 'sm-banner warn' }, snapshot.docker.statsWarning),

          !snapshot.docker.available
            ? h('div', { className: 'sm-card sm-empty' }, snapshot.docker.error || '当前服务器未检测到 Docker 服务')
            : visibleContainers.length === 0
              ? h('div', { className: 'sm-card sm-empty' }, '没有符合当前筛选条件的容器')
              : containerViewMode === 'flat'
                ? h('div', { className: 'sm-card', style: { padding: 0, overflow: 'hidden' } },
                    renderContainerTable(visibleContainers, { showProjectBadge: true }),
                  )
                : projectGroups.map((g) => {
                    const isCollapsed = Boolean(collapsedGroups[g.key]);
                    const statusCls = g.abnormal > 0 ? 'danger' : g.running === g.total ? 'ok' : 'warn';
                    const statusText = g.abnormal > 0
                      ? `${g.running}/${g.total} 运行 · ${g.abnormal} 异常`
                      : g.running === g.total
                        ? `${g.running}/${g.total} 健康`
                        : `${g.running}/${g.total} 运行`;
                    return h('section', { key: g.key, className: `sm-group ${g.abnormal > 0 ? 'has-abnormal' : ''}` },
                      h('button', {
                        type: 'button',
                        className: 'sm-group-head',
                        'aria-expanded': !isCollapsed,
                        onClick: () => toggleGroup(g.key),
                      },
                        h('div', { className: 'sm-group-left' },
                          h('span', { className: 'sm-mono', style: { width: 12, color: 'var(--sm-muted)' } }, isCollapsed ? '▸' : '▾'),
                          h('strong', null, g.title),
                          h('span', { className: 'sm-sub' }, `${g.total} 个容器`),
                          h('span', { className: `sm-pill ${statusCls}` }, statusText),
                        ),
                        h('div', { className: 'sm-group-right' },
                          isCollapsed && g.exposedPorts.slice(0, 3).map((p, i) =>
                            h('span', { key: i, className: 'sm-port-tag' }, fmtShortPort(p)),
                          ),
                          h('span', { className: 'sm-sub sm-mono' }, `CPU ${g.totalCpuPct}% · 内存 ${fmtBytes(g.totalMemBytes)}`),
                        ),
                      ),
                      !isCollapsed && renderContainerTable(g.items, { showProjectBadge: false }),
                    );
                  }),
        );
      };

      const renderStorageAndProcesses = () => {
        if (!snapshot) return null;
        const procList = procSort === 'mem' ? snapshot.processes.byMem : snapshot.processes.byCpu;
        return h(React.Fragment, null,
          h('div', { className: 'sm-card' },
            h('div', { className: 'sm-card-head' },
              h('h3', null, `磁盘分区使用情况 (${snapshot.disks.length})`),
              h('span', { className: 'sm-sub' }, '已自动过滤 tmpfs / overlay / squashfs 等虚拟挂载'),
            ),
            h('div', { className: 'sm-table-wrap' },
              h('table', { className: 'sm-table dense' },
                h('thead', null,
                  h('tr', null,
                    h('th', null, '挂载点'),
                    h('th', null, '设备 / 文件系统'),
                    h('th', null, '已用 / 总容量'),
                    h('th', null, '可用'),
                    h('th', null, '占用率'),
                    h('th', null, 'Inode 占用'),
                  ),
                ),
                h('tbody', null,
                  snapshot.disks.map((d) => {
                    const lvl = levelClass(d.usedPct, thresholds.diskWarn, thresholds.diskCrit);
                    return h('tr', { key: `${d.filesystem}:${d.mountpoint}` },
                      h('td', { className: 'sm-mono', style: { fontWeight: 700 } }, d.mountpoint),
                      h('td', { className: 'sm-mono' }, `${d.filesystem} (${d.fsType})`),
                      h('td', { className: 'sm-mono' }, `${fmtBytes(d.usedBytes)} / ${fmtBytes(d.totalBytes)}`),
                      h('td', { className: 'sm-mono' }, fmtBytes(d.availBytes)),
                      h('td', { style: { minWidth: 150 } },
                        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                          h('div', { className: `sm-meter ${lvl}`, style: { flex: 1 } },
                            h('span', { style: { width: `${Math.min(100, d.usedPct)}%` } }),
                          ),
                          h('span', { className: `sm-pill ${lvl}` }, `${d.usedPct}%`),
                        ),
                      ),
                      h('td', { className: 'sm-mono' }, d.inodePct !== null ? `${d.inodePct}%` : '—'),
                    );
                  }),
                ),
              ),
            ),
          ),

          h('div', { className: 'sm-grid-2' },
            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('h3', null, 'Docker 空间占用 (docker system df)'),
                h('button', {
                  className: 'sm-btn sm',
                  type: 'button',
                  disabled: loadingDf || !snapshot.docker.available,
                  onClick: () => fetchDockerDf(appState?.activeServerId, true),
                }, loadingDf ? '统计中…' : '重新统计'),
              ),
              !snapshot.docker.available
                ? h('p', { className: 'sm-sub' }, 'Docker 不可用')
                : loadingDf && !dockerDf
                  ? h('p', { className: 'sm-sub' }, '正在计算 Docker 镜像、卷和构建缓存占用（约 3-6 秒）…')
                  : dockerDf?.items?.length
                    ? h('div', { className: 'sm-table-wrap' },
                        h('table', { className: 'sm-table dense' },
                          h('thead', null, h('tr', null, h('th', null, '资源类型'), h('th', null, '活跃 / 总数'), h('th', null, '总大小'), h('th', null, '可回收'))),
                          h('tbody', null,
                            dockerDf.items.map((item) =>
                              h('tr', { key: item.type },
                                h('td', { style: { fontWeight: 650 } }, item.type),
                                h('td', { className: 'sm-mono' }, `${item.active} / ${item.totalCount}`),
                                h('td', { className: 'sm-mono' }, item.size),
                                h('td', { className: 'sm-mono', style: item.reclaimableBytes > 1024 ** 3 ? { color: 'var(--sm-warn)' } : undefined }, item.reclaimable),
                              ),
                            ),
                          ),
                        ),
                      )
                    : h('p', { className: 'sm-sub' }, '点击右上角「重新统计」获取 Docker 空间分析'),
            ),

            h('div', { className: 'sm-card' },
              h('div', { className: 'sm-card-head' },
                h('h3', null, '主机 Top 进程'),
                h('div', { className: 'sm-actions' },
                  h('button', {
                    className: `sm-server-pill`,
                    type: 'button',
                    'aria-pressed': procSort === 'cpu',
                    onClick: () => setProcSort('cpu'),
                  }, '按 CPU'),
                  h('button', {
                    className: `sm-server-pill`,
                    type: 'button',
                    'aria-pressed': procSort === 'mem',
                    onClick: () => setProcSort('mem'),
                  }, '按内存'),
                ),
              ),
              h('div', { className: 'sm-table-wrap' },
                h('table', { className: 'sm-table dense' },
                  h('thead', null, h('tr', null, h('th', null, 'PID / 用户'), h('th', null, '命令'), h('th', null, 'CPU%'), h('th', null, '内存 / RSS'))),
                  h('tbody', null,
                    procList.map((p) =>
                      h('tr', { key: `${p.pid}-${p.command}` },
                        h('td', { className: 'sm-mono' }, `${p.pid} · ${p.user}`),
                        h('td', { className: 'sm-mono', style: { fontWeight: 650 } }, p.command),
                        h('td', { className: 'sm-mono' }, `${p.cpuPct}%`),
                        h('td', { className: 'sm-mono' }, `${p.memPct}% (${fmtBytes(p.rssBytes)})`),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      };

      return h('div', { className: 'sm-root' },
        h('header', { className: 'sm-header' },
          h('div', { className: 'sm-wrap' },
            h('div', { className: 'sm-top' },
              h('div', { className: 'sm-brand' },
                h('div', { className: 'sm-mark' }, h(Icon, { size: 18 })),
                h('div', { className: 'sm-title-box' },
                  h('div', { className: 'sm-title-row' },
                    h('h1', null, '服务器健康监控'),
                    snapshot && h('span', { className: `sm-pill ${healthStatus}` },
                      healthStatus === 'healthy' ? '健康' : healthStatus === 'warning' ? '存在警告' : '存在异常'),
                    isReadOnly && h('span', { className: 'sm-pill info', title: '当前节点启用了纯只读观测模式，无法执行容器启停/重启' }, '只读观测'),
                    activeServer && servers.length === 1 && h('span', { className: 'sm-pill' },
                      h('span', { className: `sm-dot ${snapshot ? healthStatus : activeServer.lastTestOk === true ? 'ok' : activeServer.lastTestOk === false ? 'err' : ''}` }),
                      activeServer.name,
                    ),
                  ),
                  h('div', { className: 'sm-sub' },
                    snapshot
                      ? h(React.Fragment, null,
                          h('span', null, `${snapshot.meta.hostname} (${snapshot.server.host})`),
                          h('span', null, `· ${snapshot.meta.osName}`),
                          h('span', null, `· 已运行 ${snapshot.meta.uptimeText}`),
                        )
                      : h('span', null, activeServer ? `目标节点：${activeServer.username}@${activeServer.host}:${activeServer.port}` : '尚未配置测试服务器'),
                  ),
                ),
              ),
              h('div', { className: 'sm-controls' },
                servers.length > 1 && h('select', {
                  className: 'sm-select',
                  title: '切换监控服务器',
                  value: activeServer?.id || '',
                  onChange: (e) => handleSelectServer(e.target.value),
                },
                  servers.map((srv) => h('option', { key: srv.id, value: srv.id }, `${srv.name} (${srv.host})`)),
                ),
                h('select', {
                  className: 'sm-select',
                  title: '自动刷新间隔',
                  value: appState?.pollIntervalSec ?? 15,
                  onChange: (e) => handlePollChange(e.target.value),
                },
                  h('option', { value: 0 }, '自动刷新：手动'),
                  h('option', { value: 10 }, '每 10 秒刷新'),
                  h('option', { value: 15 }, '每 15 秒刷新'),
                  h('option', { value: 30 }, '每 30 秒刷新'),
                  h('option', { value: 60 }, '每 60 秒刷新'),
                ),
                h('button', {
                  className: 'sm-btn primary',
                  type: 'button',
                  disabled: loading || !activeServer,
                  onClick: () => fetchSnapshot(activeServer?.id, { fresh: true }),
                }, loading ? '采集中…' : '立即刷新'),
                h('button', {
                  className: 'sm-btn',
                  type: 'button',
                  onClick: () => setConfigOpen(true),
                }, '服务器配置'),
              ),
            ),

            h('div', { className: 'sm-nav-row' },
              h('nav', { className: 'sm-nav' },
                h('button', { type: 'button', 'aria-current': tab === 'overview' ? 'page' : undefined, onClick: () => setTab('overview') }, '总览'),
                h('button', { type: 'button', 'aria-current': tab === 'containers' ? 'page' : undefined, onClick: () => setTab('containers') },
                  '容器运行',
                  snapshot && h('span', { className: `sm-pill ${summary.abnormal > 0 ? 'danger' : 'ok'}` },
                    `${summary.running}/${summary.total}${summary.abnormal > 0 ? ` · ${summary.abnormal}异常` : ''}`),
                ),
                h('button', { type: 'button', 'aria-current': tab === 'storage' ? 'page' : undefined, onClick: () => setTab('storage') }, '存储与进程'),
              ),
              snapshot && h('div', { className: 'sm-nav-meta sm-mono' },
                `更新于 ${fmtTime(snapshot.collectedAt)} (${snapshot.latencyMs}ms${snapshot.cached ? ' 缓存' : ''})`),
            ),
          ),
        ),

        h('main', { className: 'sm-scroll' },
          h('div', { className: 'sm-wrap sm-content' },
            banner && h('div', { className: `sm-banner ${banner.kind}` },
              h('span', null, banner.text),
              h('button', { className: 'sm-btn sm', type: 'button', onClick: () => setBanner(null) }, '知道了'),
            ),
            error && h('div', { className: 'sm-banner error' },
              h('span', null, `采集失败：${error}`),
              h('div', { className: 'sm-actions' },
                h('button', { className: 'sm-btn sm', type: 'button', onClick: () => fetchSnapshot(activeServer?.id, { fresh: true }) }, '重试'),
                h('button', { className: 'sm-btn sm', type: 'button', onClick: () => setConfigOpen(true) }, '检查配置'),
              ),
            ),
            !activeServer && h('div', { className: 'sm-card sm-empty' },
              h('h2', null, '尚未配置监控服务器'),
              h('p', null, '点击右上角「服务器配置」添加测试服务器 IP、SSH 账号与认证凭据即可开始实时监控。'),
              h('button', { className: 'sm-btn primary', type: 'button', onClick: () => setConfigOpen(true) }, '添加服务器'),
            ),
            activeServer && !snapshot && loading && h('div', { className: 'sm-card sm-empty' },
              h('p', null, `正在通过 SSH 连接 ${activeServer.host} 并采集主机与容器健康指标…`),
            ),
            snapshot && tab === 'overview' && renderOverview(),
            snapshot && tab === 'containers' && renderContainers(),
            snapshot && tab === 'storage' && renderStorageAndProcesses(),
          ),
        ),

        h(ContainerLogsModal, {
          state: logsModal,
          onClose: () => setLogsModal((prev) => ({ ...prev, open: false })),
          onRefresh: refreshLogs,
          onCopy: copyText,
        }),
        h(ContainerInspectModal, {
          state: inspectModal,
          onClose: () => setInspectModal((prev) => ({ ...prev, open: false })),
        }),
        h(ConfigModal, {
          open: configOpen,
          onClose: () => setConfigOpen(false),
          appState,
          onStateChange: setAppState,
          onSelectServer: handleSelectServer,
          onNotify: notify,
        }),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('serverMonitor', 'zh', { navLabel: '服务器监控' }));
        ctx.effect(() => ctx.locale.register('serverMonitor', 'en', { navLabel: 'Server Monitor' }));
        const t = ctx.locale.bind('serverMonitor');
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'server-monitor' }, App));
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: 'server-monitor', order: 25, label: () => t('navLabel') },
            Icon,
          ),
        );
      },
    };
  },
});
