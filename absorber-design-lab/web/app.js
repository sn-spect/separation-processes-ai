"use strict";
// JavaScript port of python/absorber.py: same function names, same order of operations.
const MINUS = "−", THIN = " ";

function recovery_to_y_out(y_in, recovery) { return y_in * (1.0 - recovery); }
function min_solvent_ratio(y_in, y_out, m, x_in) { return (y_in - y_out) / (y_in / m - x_in); }
function absorption_factor(L, G, m) { return L / (m * G); }
function kremser_fraction(A, N) {
  if (Math.abs(A - 1.0) < 1e-9) return N / (N + 1.0);
  return (Math.pow(A, N + 1.0) - A) / (Math.pow(A, N + 1.0) - 1.0);
}
function kremser_stages(A, phi) {
  if (Math.abs(A - 1.0) < 1e-9) return phi / (1.0 - phi);
  return Math.log((A - phi) / (1.0 - phi)) / Math.log(A) - 1.0;
}
function phi_from_spec(y_in, y_out, m, x_in) { return (y_in - y_out) / (y_in - m * x_in); }
function step_stages(y_in, y_out, m, x_in, L_over_G, max_stages = 500) {
  const rows = []; let y_n = y_out;
  for (let i = 0; i < max_stages; i++) {
    const x_n = y_n / m;
    const y_next = y_out + L_over_G * (x_n - x_in);
    rows.push([x_n, y_n, y_next]);
    if (y_next >= y_in * (1.0 - 1e-9)) break;
    y_n = y_next;
  }
  return rows;
}
function stage_transfers(G, y_in, rows) {
  return rows.map((row, i) => G * ((i === rows.length - 1 ? y_in : row[2]) - row[1]));
}
function design(G, y_in, recovery, m, x_in, L_factor) {
  const y_out = recovery_to_y_out(y_in, recovery);
  if (!(recovery > 0.0 && recovery < 1.0)) return { error: "Recovery must be between 0 and 1." };
  if (L_factor <= 1.0) return { error: "L/L_min must be above 1; at 1 the column needs infinite stages." };
  if (m * x_in >= y_out * (1.0 - 1e-9)) return { error: "Infeasible: m·x_in must be below the target outlet y_out. Lower the solvent inlet composition, or raise y_in or lower the recovery." };
  const lg_min = min_solvent_ratio(y_in, y_out, m, x_in);
  const L_min = lg_min * G, L = L_factor * L_min;
  const A = absorption_factor(L, G, m);
  const phi = phi_from_spec(y_in, y_out, m, x_in);
  const N = kremser_stages(A, phi);
  const x_out = x_in + G * (y_in - y_out) / L;
  return { y_out, L_min, L, A, phi, N, N_int: Math.ceil(N - 1e-12), x_out, LG: L / G, LG_min: lg_min };
}

// ---------- formatting ----------
const fmt = (v, d) => (v < 0 ? MINUS : "") + Math.abs(v).toFixed(d);
function sig(v, n) { return Number(v.toPrecision(n)).toString().replace("-", MINUS); }

// ---------- SVG chart ----------
function niceStep(range, target) {
  const raw = range / target, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}
function ticks(lo, hi, target = 5) {
  const s = niceStep(hi - lo, target), out = [];
  for (let t = Math.ceil(lo / s - 1e-9) * s; t <= hi + 1e-9; t += s) out.push(+t.toPrecision(10));
  return out;
}
function tickLabel(t, step) { return fmt(t, Math.max(0, Math.min(4, -Math.floor(Math.log10(step)) + (step < 1 ? 0 : 0)))); }

function chart(el, o) {
  // o: xlab, ylab, xr:[lo,hi], yr:[lo,hi], lines:[{pts,cls,color,dash,label,lx,ly}], marks:[{x,y,label}]
  const W = 520, H = 340, m = { l: 62, r: 16, t: 12, b: 48 };
  const sx = v => m.l + (v - o.xr[0]) / (o.xr[1] - o.xr[0]) * (W - m.l - m.r);
  const sy = v => H - m.b - (v - o.yr[0]) / (o.yr[1] - o.yr[0]) * (H - m.t - m.b);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${o.aria}">`;
  const xs = niceStep(o.xr[1] - o.xr[0], 5), ys = niceStep(o.yr[1] - o.yr[0], 5);
  for (const t of (o.xticks || ticks(o.xr[0], o.xr[1]))) s += `<line class="tick" x1="${sx(t)}" x2="${sx(t)}" y1="${H - m.b}" y2="${H - m.b + 4}" style="stroke:var(--fg)"/><text x="${sx(t)}" y="${H - m.b + 16}" text-anchor="middle">${o.xticks ? t : tickLabel(t, xs)}</text>`;
  for (const t of ticks(o.yr[0], o.yr[1])) s += `<line class="tick" x1="${m.l - 4}" x2="${m.l}" y1="${sy(t)}" y2="${sy(t)}" style="stroke:var(--fg)"/><text x="${m.l - 8}" y="${sy(t) + 4}" text-anchor="end">${tickLabel(t, ys)}</text>`;
  s += `<path class="ax" d="M${m.l},${m.t}V${H - m.b}H${W - m.r}"/>`;
  s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 8}" text-anchor="middle">${o.xlab}</text>`;
  s += `<text transform="translate(14,${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${o.ylab}</text>`;
  for (const l of o.lines) {
    const d = l.pts.map((p, i) => (i ? "L" : "M") + sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1)).join("");
    s += `<path d="${d}" fill="none" stroke="${l.color}" stroke-width="${l.w || 1.75}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ""}/>`;
    if (l.dots) for (const p of l.pts) s += `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="3.5" fill="${l.color}"/>`;
    if (l.label) s += `<text x="${sx(l.lx)}" y="${sy(l.ly)}" fill="${l.color}" style="fill:${l.color}" text-anchor="${l.anchor || "start"}">${l.label}</text>`;
  }
  for (const k of o.marks || []) {
    s += `<circle cx="${sx(k.x)}" cy="${sy(k.y)}" r="4" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5"/>`;
    if (k.label) s += `<text x="${sx(k.x) + (k.anchor === "end" ? -8 : 8)}" y="${sy(k.y) + (k.below ? 16 : -6)}" text-anchor="${k.anchor || "start"}">${k.label}</text>`;
  }
  el.innerHTML = s + "</svg>";
}



// ---------- animation (simulated time, not frames) ----------
const REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ANIM = { playing: !REDUCE, sim: 0, last: null, geom: null, speed: 45, ref: 24, liq: [], gas: [] };
const clamp01 = v => Math.max(0, Math.min(1, v));
function lerp(a, b, u) { return a + (b - a) * u; }
// solute carried by gas / liquid at a given height in the drawn column
function gasAt(g, y) {
  if (y <= g.yTop) return g.r.y_out;
  if (y >= g.yBot) return g.p.y_in;
  const k = Math.min(g.idx.length - 1, Math.floor((y - g.yTop) / g.slotH)), i = g.idx[k];
  const u = (g.yTop + (k + 1) * g.slotH - y) / g.slotH;            // 0 at slot bottom, 1 at slot top
  if (i === null) return lerp(g.rows[3][2], g.rows[g.nS - 4][1], 1 - u);
  const enter = i === g.nS - 1 ? g.p.y_in : g.rows[i][2];
  return lerp(enter, g.rows[i][1], u);
}
function liqAt(g, y) {
  if (y <= g.yTop) return g.p.x_in;
  if (y >= g.yBot) return g.r.x_out;
  const k = Math.min(g.idx.length - 1, Math.floor((y - g.yTop) / g.slotH)), i = g.idx[k];
  const v = (y - (g.yTop + k * g.slotH)) / g.slotH;                 // 0 at slot top, 1 at slot bottom
  if (i === null) return lerp(g.rows[3][0], g.rows[g.nS - 5][0], v);
  const enter = i === 0 ? g.p.x_in : g.rows[i - 1][0];
  return lerp(enter, g.rows[i][0], v);
}
function setupDots() {
  const g = ANIM.geom, ns = "http://www.w3.org/2000/svg";
  const L = g.y1 - g.y0, big = Math.max(g.p.G, g.r.L);
  const mk = (grp, n, c) => { const out = []; for (let i = 0; i < n; i++) { const e = document.createElementNS(ns, "circle"); e.setAttribute("r", 3); e.setAttribute("fill", c); grp.appendChild(e); out.push(e); } return out; };
  const spG = ANIM.ref * big / g.p.G, spL = ANIM.ref * big / g.r.L;   // spacing is inverse to molar flow
  const nG = Math.ceil(L / spG), nL = Math.ceil(L / spL);
  g.sp = { G: spG, L: spL, len: L, nG, nL };
  ANIM.gas = [mk(document.getElementById("gasdots"), nG, "var(--accent)"), mk(document.getElementById("gasdots"), nG, "var(--accent)")];
  ANIM.liq = [mk(document.getElementById("liqdots"), nL, "var(--eq)"), mk(document.getElementById("liqdots"), nL, "var(--eq)")];
  const lx = [g.xl - 10, g.xl + 10], gx = [g.xg - 10, g.xg + 10];
  g.lanes = { lx, gx };
  paintDots();
}
function paintDots() {
  const g = ANIM.geom; if (!g || !g.sp) return;
  const d = ANIM.sim * ANIM.speed, gmax = g.p.y_in, lmax = Math.max(...g.rows.map(r => r[0]), g.r.x_out);
  for (let lane = 0; lane < 2; lane++) {
    const shift = lane * 0.5;
    ANIM.gas[lane].forEach((e, i) => {
      const pos = (((d + (i + shift) * g.sp.G) % g.sp.len) + g.sp.len) % g.sp.len, y = g.y1 - pos;
      e.setAttribute("cx", g.lanes.gx[lane]); e.setAttribute("cy", y.toFixed(1));
      e.setAttribute("fill-opacity", (0.25 + 0.75 * clamp01(gasAt(g, y) / gmax)).toFixed(2));
    });
    ANIM.liq[lane].forEach((e, i) => {
      const pos = (((d + (i + shift) * g.sp.L) % g.sp.len) + g.sp.len) % g.sp.len, y = g.y0 + pos;
      e.setAttribute("cx", g.lanes.lx[lane]); e.setAttribute("cy", y.toFixed(1));
      e.setAttribute("fill-opacity", (0.25 + 0.75 * clamp01(liqAt(g, y) / lmax)).toFixed(2));
    });
  }
}
function frame(now) {
  const dt = ANIM.last == null ? 0 : Math.min(0.05, (now - ANIM.last) / 1000); ANIM.last = now;
  const vis = document.getElementById("column").classList.contains("on") && !document.hidden;
  if (vis) { if (ANIM.playing) { ANIM.sim += dt; paintDots(); paintXfer(); } if (ANIM.geom && ANIM.geom.barMax != null && (smoothBars(dt) || ANIM.barsDirty)) { paintBars(); ANIM.barsDirty = false; } }
  requestAnimationFrame(frame);
}
function setPlaying(on) {
  ANIM.playing = on; const b = document.getElementById("col_play");
  if (b) { b.textContent = on ? "Pause flow" : "Play flow"; b.setAttribute("aria-pressed", String(!on)); }
}
// result numbers ease to new values
const NUM = {};
function setNum(id, v, f) {
  const el = document.getElementById(id), from = NUM[id] && NUM[id].v != null ? NUM[id].v : v;
  if (NUM[id] && NUM[id].raf) cancelAnimationFrame(NUM[id].raf);
  NUM[id] = { v, raf: 0 };
  if (REDUCE || from === v) { el.textContent = f(v); return; }
  const t0 = performance.now();
  const step = now => {
    const u = Math.min(1, (now - t0) / 250), e = 1 - Math.pow(1 - u, 3);
    el.textContent = f(lerp(from, v, e));
    NUM[id].raf = u < 1 ? requestAnimationFrame(step) : 0;
  };
  NUM[id].raf = requestAnimationFrame(step);
}


// ---------- solute transferred per stage: bars and crossing dots ----------
ANIM.bars = { cur: [], tgt: [] };
function renderBars() {
  const g = ANIM.geom, p = g.p, r = g.r, n = g.idx.length, x0 = 34, maxLen = 250;
  let s = `<svg viewBox="0 0 ${g.W} ${g.H}" width="100%" style="max-width:460px" role="img" aria-label="Solute moved from gas to liquid in each stage">`;
  s += `<text x="${x0}" y="${g.topH - 14}" class="muted">Solute moved from gas to liquid (mol/s)</text>`;
  g.idx.forEach((i, k) => {
    const yc = g.yTop + (k + 0.5) * g.slotH;
    s += `<line x1="${x0}" x2="${g.W - 8}" y1="${g.yTop + k * g.slotH}" y2="${g.yTop + k * g.slotH}" stroke="var(--rule)"/>`;
    if (i === null) { s += `<text x="${x0 + 6}" y="${yc + 4}" class="muted">stages 5 to ${g.nS - 4}: average shown</text>`; return; }
    s += `<text x="${x0 - 8}" y="${yc + 4}" text-anchor="end">${i + 1}</text>`;
  });
  s += `<line x1="${x0}" x2="${g.W - 8}" y1="${g.yBot}" y2="${g.yBot}" stroke="var(--rule)"/>`;
  g.idx.forEach((i, k) => {
    if (i === null) return;
    const yc = g.yTop + (k + 0.5) * g.slotH;
    s += `<rect id="bar${k}" x="${x0}" y="${yc - 8}" width="0" height="16" fill="var(--muted)"/><text id="barv${k}" x="${x0}" y="${yc + 4}"></text>`;
  });
  s += `<text x="${x0}" y="${g.yBot + 30}">Total, G (y_in − y_out) = ${sig(p.G * (p.y_in - r.y_out), 3)} mol/s</text>`;
  s += `<text x="${x0}" y="${g.yBot + 46}" class="muted">Each stage's bar is G (y_(n+1) − y_n); the bars add to the total.</text>`;
  s += "</svg>";
  g.barMax = g.tMax; g.barLen = maxLen; g.barX0 = x0;
  ANIM.bars.tgt = g.slotT.slice();
  if (ANIM.bars.cur.length !== n) ANIM.bars.cur = ANIM.bars.tgt.slice();
  return s;
}
function paintBars() {
  const g = ANIM.geom; if (!g || g.barMax == null) return;
  g.idx.forEach((i, k) => {
    if (i === null) return;
    const v = ANIM.bars.cur[k], w = g.barMax > 0 ? g.barLen * v / g.barMax : 0;
    const bar = document.getElementById("bar" + k), tx = document.getElementById("barv" + k);
    if (bar) bar.setAttribute("width", Math.max(0, w).toFixed(1));
    if (tx) { tx.setAttribute("x", (g.barX0 + w + 6).toFixed(1)); tx.textContent = sig(v, 2); }
  });
}
function smoothBars(dt) {
  const a = 1 - Math.exp(-dt * 9); let moving = false;
  ANIM.bars.cur = ANIM.bars.cur.map((c, k) => { const t = ANIM.bars.tgt[k], d = t - c; if (Math.abs(d) > 1e-6 * Math.max(1, Math.abs(t))) moving = true; return c + d * (Math.abs(d) < 1e-6 * Math.max(1, Math.abs(t)) ? 1 : a); });
  return moving;
}
// dots that cross each stage from the gas lane to the liquid lane; more dots = more solute moved there
function setupXfer() {
  const g = ANIM.geom, ns = "http://www.w3.org/2000/svg", grp = document.getElementById("xferdots"); ANIM.xfer = [];
  g.idx.forEach((i, k) => {
    const n = g.tMax > 0 ? Math.max(1, Math.round(6 * g.slotT[k] / g.tMax)) : 1;
    for (let j = 0; j < n; j++) {
      const e = document.createElementNS(ns, "circle"); e.setAttribute("r", 2.4); e.setAttribute("fill", "var(--fg)"); grp.appendChild(e);
      ANIM.xfer.push({ e, k, ph: j / n + k * 0.137, dy: ((j * 7) % 5 - 2) * 3.2 });
    }
  });
}
function paintXfer() {
  const g = ANIM.geom; if (!g || !ANIM.xfer) return;
  for (const d of ANIM.xfer) {
    const ph = (((ANIM.sim / 1.6 + d.ph) % 1) + 1) % 1, yc = g.yTop + (d.k + 0.5) * g.slotH + d.dy;
    d.e.setAttribute("cx", lerp(g.xg - 12, g.xl + 12, ph).toFixed(1)); d.e.setAttribute("cy", yc.toFixed(1));
    d.e.setAttribute("fill-opacity", (0.75 * Math.sin(Math.PI * ph)).toFixed(2));
  }
}

// ---------- column diagram ----------
function renderColumn(p, r, rows) {
  const nS = rows.length, W = 420, slotH = 34, topH = 96, botH = 96;
  const idx = nS <= 10 ? [...Array(nS).keys()] : [0, 1, 2, 3, null, nS - 4, nS - 3, nS - 2, nS - 1];
  const yTop = topH, yBot = topH + idx.length * slotH, H = yBot + botH;
  const cx0 = 140, cx1 = 250, xl = 165, xg = 225, A = "var(--accent)", Q = "var(--eq)";
  const arrow = (x, y1, y2, c) => {
    const d = y2 > y1 ? 1 : -1;
    return `<path d="M${x},${y1}V${y2 - d * 6}" stroke="${c}" stroke-width="2" fill="none"/><path d="M${x - 5},${y2 - d * 8}L${x},${y2}L${x + 5},${y2 - d * 8}Z" fill="${c}"/>`;
  };
  const lines = (x, y, anchor, c, arr) => arr.map((t, i) => `<text x="${x}" y="${y + i * 14}" text-anchor="${anchor}" ${i === 0 ? `style="fill:${c}"` : ""}>${t}</text>`).join("");
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:460px" role="img" aria-label="Absorber column with ${nS} stages, streams and compositions">`;
  s += `<rect x="${cx0}" y="${yTop}" width="${cx1 - cx0}" height="${yBot - yTop}" fill="none" stroke="var(--fg)" stroke-width="1.5"/>`;
  for (let k = 1; k < idx.length; k++) s += `<line x1="${cx0}" x2="${cx1}" y1="${yTop + k * slotH}" y2="${yTop + k * slotH}" stroke="var(--fg)" stroke-width="1"/>`;
  idx.forEach((i, k) => {
    const yc = yTop + (k + 0.5) * slotH + 4;
    if (i === null) { s += `<text x="${(cx0 + cx1) / 2}" y="${yc}" text-anchor="middle" class="muted">⋮</text><text x="${cx1 + 12}" y="${yc}" class="muted">stages 5 to ${nS - 4} not drawn</text>`; return; }
    const row = rows[i];
    s += `<text x="${cx0 - 8}" y="${yc}" text-anchor="end">${i + 1}</text>`;
    s += `<text x="${cx1 + 12}" y="${yc}"><tspan style="fill:${A}">y = ${fmt(row[1], 4)}</tspan>  <tspan style="fill:${Q}">x = ${fmt(row[0], 4)}</tspan></text>`;
  });
  s += `<text x="${cx1 + 12}" y="${yTop - 8}" class="muted">leaving each stage</text>`;
  // streams
  s += `<g opacity="0.4">` + arrow(xl, 36, yTop, Q) + arrow(xg, yTop, 36, A) + arrow(xg, yBot + 60, yBot, A) + arrow(xl, yBot, yBot + 60, Q) + `</g>`;
  s += `<g id="liqdots"></g><g id="gasdots"></g><g id="xferdots"></g>`;
  const allT = stage_transfers(p.G, p.y_in, rows);
  const hid = allT.slice(4, Math.max(4, nS - 4)), hidMean = hid.length ? hid.reduce((a, b) => a + b, 0) / hid.length : 0;
  const slotT = idx.map(i => i === null ? hidMean : allT[i]);
  ANIM.geom = { yTop, yBot, slotH, idx, rows, nS, p, r, y0: 36, y1: yBot + 60, xl, xg, slotT, tMax: Math.max(...slotT), H, W, topH };
  s += lines(xl - 20, 24, "end", Q, ["Solvent in", `L = ${sig(r.L, 3)} mol/s`, `x = ${fmt(p.x_in, 4)}`]);
  s += lines(xg + 20, 24, "start", A, ["Treated gas out", `G = ${sig(p.G, 3)} mol/s`, `y = ${fmt(r.y_out, 4)}`]);
  s += lines(xg + 20, yBot + 36, "start", A, ["Feed gas in", `G = ${sig(p.G, 3)} mol/s`, `y = ${fmt(p.y_in, 4)}`]);
  s += lines(xl - 20, yBot + 36, "end", Q, ["Rich liquid out", `L = ${sig(r.L, 3)} mol/s`, `x = ${fmt(r.x_out, 4)}`]);
  return s + "</svg>";
}

// ---------- app ----------
const COLORS = { op: "var(--accent)", eq: "var(--eq)" };
const ids = ["G", "y_in", "R", "m", "x_in", "f"];
function readInputs() {
  const v = {}; for (const i of ids) v[i] = parseFloat(document.getElementById(i).value);
  return { G: v.G, y_in: v.y_in, recovery: v.R / 100, m: v.m, x_in: v.x_in, f: v.f };
}
function updateOutputs() {
  const d = { G: 0, y_in: 3, R: 1, m: 2, x_in: 4, f: 2 };
  for (const i of ids) document.getElementById(i + "_o").textContent = fmt(parseFloat(document.getElementById(i).value), d[i]);
}
function render() {
  updateOutputs();
  const p = readInputs();
  const r = design(p.G, p.y_in, p.recovery, p.m, p.x_in, p.f);
  const err = document.getElementById("err"), cards = document.getElementById("cards"), charts = document.getElementById("charts");
  const colEl = document.getElementById("col");
  if (r.error) { err.textContent = r.error; err.hidden = false; cards.hidden = charts.hidden = true; colEl.innerHTML = `<p class="err">${r.error}</p>`; document.getElementById("bars").innerHTML = ""; ANIM.geom = null; return; }
  err.hidden = true; cards.hidden = charts.hidden = false;
  const set = (id, v) => document.getElementById(id).textContent = v;
  setNum("c_N", r.N, v => sig(v, 3)); set("c_Nint", String(r.N_int));
  setNum("c_Lmin", r.L_min, v => sig(v, 3)); setNum("c_L", r.L, v => sig(v, 3));
  setNum("c_A", r.A, v => sig(v, 3)); setNum("c_xout", r.x_out, v => fmt(v, 4));

  // x-y diagram
  const rows = step_stages(p.y_in, r.y_out, p.m, p.x_in, r.LG);
  const xmax = Math.max(r.x_out, ...rows.map(row => row[0])) * 1.08;
  const ymax = p.y_in * 1.1;
  const xr = [0, ticks(0, xmax, 5).slice(-1)[0] >= xmax ? ticks(0, xmax, 5).slice(-1)[0] : ticks(0, xmax, 5).slice(-1)[0] + niceStep(xmax, 5)];
  const yr = [0, (() => { const t = ticks(0, ymax, 5); return t[t.length - 1] >= ymax ? t[t.length - 1] : t[t.length - 1] + niceStep(ymax, 5); })()];
  const xe = Math.min(xr[1], yr[1] / p.m);
  const stairs = [[p.x_in, r.y_out]];
  rows.forEach((row, i) => {
    stairs.push([row[0], row[1]]);                       // horizontal to equilibrium line
    stairs.push([row[0], Math.min(row[2], p.y_in)]);     // vertical to operating line (clipped at y_in)
  });
  chart(document.getElementById("xy"), {
    aria: "x-y diagram with equilibrium line, operating line and stepped stages",
    xlab: "Liquid solute mole fraction, x (–)", ylab: "Gas solute mole fraction, y (–)", xr, yr,
    lines: [
      { pts: [[0, 0], [xe, xe * p.m]], color: COLORS.eq, dash: "6 3", label: "equilibrium, y = mx", lx: xe * 0.97, ly: xe * p.m * 0.97 - yr[1] * 0.3, anchor: "end" },
      { pts: [[p.x_in, r.y_out], [r.x_out, p.y_in]], color: COLORS.op, label: "operating line", lx: r.x_out * 0.98, ly: p.y_in * 1.03, anchor: "end" },
      { pts: stairs, color: "var(--fg)", w: 1 },
    ],
  });
  // N vs L/Lmin
  const curve = []; for (let f = 1.05; f <= 4.0001; f += 0.05) {
    const a = absorption_factor(f * r.L_min, p.G, p.m), n = kremser_stages(a, r.phi);
    if (isFinite(n)) curve.push([f, n]);
  }
  const nmax = Math.min(Math.max(...curve.map(c => c[1])), 60);
  const clipped = curve.filter(c => c[1] <= nmax);
  const nt = ticks(0, nmax * 1.05, 5);
  chart(document.getElementById("nl"), {
    aria: "Ideal stages against solvent rate relative to minimum",
    xlab: "Solvent rate relative to minimum, L/L_min (–)", ylab: "Ideal stages, N (–)", xr: [1, 4], yr: [0, nt[nt.length - 1]],
    lines: [{ pts: clipped, color: COLORS.op }], marks: [{ x: p.f, y: r.N, label: "current" }],
  });
  // recovery against number of ideal stages at the current solvent rate (Kremser, Eq. 11)
  const recAt = n => 100 * kremser_fraction(r.A, n) * (p.y_in - p.m * p.x_in) / p.y_in;
  const recMax = Math.max(2 * r.N, r.N_int + 2, 4), recT = ticks(0, recMax, 5), recX = recT[recT.length - 1] >= recMax ? recT[recT.length - 1] : recT[recT.length - 1] + niceStep(recMax, 5);
  const rec = []; for (let i = 0; i <= 120; i++) { const n = recX * i / 120; rec.push([n, recAt(n)]); }
  const half = r.N > recX * 0.6;
  chart(document.getElementById("rec"), {
    aria: "Recovery against number of ideal stages",
    xlab: "Ideal stages, N (\u2013)", ylab: "Recovery, R (%)", xr: [0, recX], yr: [0, 100],
    lines: [{ pts: rec, color: COLORS.op }],
    marks: [{ x: r.N, y: p.recovery * 100, label: `target ${fmt(p.recovery * 100, 1)} % at N = ${sig(r.N, 3)}`, anchor: half ? "end" : "start", below: true }],
  });
  colEl.innerHTML = renderColumn(p, r, rows); setupDots(); setupXfer();
  document.getElementById("bars").innerHTML = renderBars(); ANIM.barsDirty = true; paintBars(); paintXfer();
  document.getElementById("col_note").textContent = `Drawn with ${rows.length} stages (N = ${sig(r.N, 3)}, rounded up). Stage 1 is the top stage. Gas flows up, liquid flows down; L and G are the same on every stage because the solute is dilute. Dots move at the same speed in both streams, and the spacing shows the flow rate: the larger flow has the closer dots. Darker dots carry more solute, so the gas thins out as it rises and the liquid darkens as it falls. Grey dots crossing a stage show solute moving from the gas to the liquid; more dots means more solute moved in that stage.`;
  // composition leaving each stage (stage 1 = top)
  const nS = rows.length, gasPts = rows.map((row, i) => [i + 1, row[1]]), liqPts = rows.map((row, i) => [i + 1, row[0]]);
  const pmax = Math.max(p.y_in, ...liqPts.map(q => q[1])) * 1.08, pt = ticks(0, pmax, 5);
  const xstep = Math.max(1, Math.ceil(nS / 8)), xt = []; for (let k = 1; k <= nS; k += xstep) xt.push(k);
  chart(document.getElementById("prof"), {
    aria: "Gas and liquid solute composition leaving each stage",
    xlab: "Stage number, n (1 = top)", ylab: "Solute mole fraction leaving stage (\u2013)", xr: [0.5, Math.max(nS, 2) + 0.5],
    xticks: xt, yr: [0, pt[pt.length - 1] >= pmax ? pt[pt.length - 1] : pt[pt.length - 1] + niceStep(pmax, 5)],
    lines: [
      { pts: liqPts, color: COLORS.eq, dash: "6 3", dots: true, label: "liquid, x", lx: nS + 0.4, ly: liqPts[nS - 1][1] + pmax * 0.06, anchor: "end" },
      { pts: gasPts, color: COLORS.op, dots: true, label: "gas, y", lx: nS + 0.4, ly: gasPts[nS - 1][1] - pmax * 0.09, anchor: "end" },
    ],
  });
  document.getElementById("n_note").textContent =
    Number.isInteger(+r.N.toFixed(9))
      ? `The staircase has ${rows.length} stages and ends exactly on the operating line.`
      : `The staircase has ${rows.length} stages. N = ${sig(r.N, 3)} is not a whole number, so the last step goes past the end of the operating line (x_out = ${fmt(r.x_out, 4)}): the whole-stage design does slightly better than the specification.`;
}

// ---------- tabs, toc ----------
function showTab(id) {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.id === id));
  document.querySelectorAll("nav.tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === id));
  try { history.replaceState(null, "", "#" + id); } catch (e) { }
  const bar = document.querySelector("nav.tabs"); if (bar && window.scrollY > bar.offsetTop) window.scrollTo({ top: Math.max(0, bar.offsetTop - 8) });
}
function setupToc() {
  document.querySelectorAll("nav.toc").forEach(nav => {
    const links = [...nav.querySelectorAll("a")];
    const targets = links.map(a => document.getElementById(a.getAttribute("href").slice(1)));
    const upd = () => {
      let cur = 0; targets.forEach((t, i) => { if (t && t.offsetParent !== null && t.getBoundingClientRect().top < 80) cur = i; });
      links.forEach((a, i) => a.classList.toggle("cur", i === cur));
    };
    window.addEventListener("scroll", upd, { passive: true }); upd();
  });
}

// ---------- self-test: JS vs embedded Python reference values ----------
function selfTest() {
  const ref = window.PY_REF, out = [];
  let worst = 0, ok = true;
  for (const c of ref) {
    const [G, y_in, R, m, x_in, f] = c.in, d = design(G, y_in, R, m, x_in, f);
    const rows = step_stages(y_in, d.y_out, m, x_in, d.LG);
    const pairs = [["N", d.N, c.N], ["L_min", d.L_min, c.L_min], ["A", d.A, c.A], ["x_out", d.x_out, c.x_out], ["N_int", d.N_int, c.N_int], ["steps", rows.length, c.steps], ["xfer_first", stage_transfers(G, y_in, rows)[0], c.xfer_first], ["xfer_last", stage_transfers(G, y_in, rows)[rows.length - 1], c.xfer_last], ["rec_int", 100 * kremser_fraction(d.A, d.N_int) * (y_in - m * x_in) / y_in, c.rec_int]];
    for (const [k, a, b] of pairs) {
      const rel = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); worst = Math.max(worst, rel);
      if (rel > 1e-10) ok = false;
      out.push({ case: JSON.stringify(c.in), k, js: a, py: b, rel });
    }
  }
  window.SELFTEST = { ok, worst, n: out.length };
  return { ok, worst, out };
}
function renderSelfTest() {
  const r = selfTest(), el = document.getElementById("selftest");
  el.innerHTML = `<p class="${r.ok ? "pass" : "fail"}">${r.ok ? "Pass" : "FAIL"}: ${r.out.length} values compared, largest relative difference ${r.worst.toExponential(1)} (tolerance 1e−10).</p>` +
    `<table><tr><th>Case (G, y_in, R, m, x_in, f)</th><th>Quantity</th><th>JavaScript</th><th>Python</th></tr>` +
    r.out.map(o => `<tr><td>${o.case}</td><td>${o.k}</td><td>${o.js.toPrecision(12)}</td><td>${o.py.toPrecision(12)}</td></tr>`).join("") + `</table>`;
}

document.addEventListener("DOMContentLoaded", () => {
  ids.forEach(i => document.getElementById(i).addEventListener("input", render));
  document.querySelectorAll("nav.tabs button").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); showTab(a.dataset.goto); }));
  document.getElementById("col_play").addEventListener("click", () => setPlaying(!ANIM.playing));
  setPlaying(ANIM.playing); requestAnimationFrame(frame);
  const h = location.hash.slice(1); showTab(document.getElementById(h) && h || "app");
  render(); setupToc(); renderSelfTest();
});
