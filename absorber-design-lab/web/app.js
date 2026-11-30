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
    if (k.label) s += `<text x="${sx(k.x) + 8}" y="${sy(k.y) - 6}">${k.label}</text>`;
  }
  el.innerHTML = s + "</svg>";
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
    s += `<text x="${cx0 + 8}" y="${yc}">${i + 1}</text>`;
    s += `<text x="${cx1 + 12}" y="${yc}"><tspan style="fill:${A}">y = ${fmt(row[1], 4)}</tspan>  <tspan style="fill:${Q}">x = ${fmt(row[0], 4)}</tspan></text>`;
  });
  s += `<text x="${cx1 + 12}" y="${yTop - 8}" class="muted">leaving each stage</text>`;
  // streams
  s += arrow(xl, 36, yTop, Q) + arrow(xg, yTop, 36, A) + arrow(xg, yBot + 60, yBot, A) + arrow(xl, yBot, yBot + 60, Q);
  s += lines(xl - 8, 24, "end", Q, ["Solvent in", `L = ${sig(r.L, 3)} mol/s`, `x = ${fmt(p.x_in, 4)}`]);
  s += lines(xg + 8, 24, "start", A, ["Treated gas out", `G = ${sig(p.G, 3)} mol/s`, `y = ${fmt(r.y_out, 4)}`]);
  s += lines(xg + 8, yBot + 36, "start", A, ["Feed gas in", `G = ${sig(p.G, 3)} mol/s`, `y = ${fmt(p.y_in, 4)}`]);
  s += lines(xl - 8, yBot + 36, "end", Q, ["Rich liquid out", `L = ${sig(r.L, 3)} mol/s`, `x = ${fmt(r.x_out, 4)}`]);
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
  if (r.error) { err.textContent = r.error; err.hidden = false; cards.hidden = charts.hidden = true; colEl.innerHTML = `<p class="err">${r.error}</p>`; return; }
  err.hidden = true; cards.hidden = charts.hidden = false;
  const set = (id, v) => document.getElementById(id).textContent = v;
  set("c_N", sig(r.N, 3)); set("c_Nint", String(r.N_int));
  set("c_Lmin", sig(r.L_min, 3)); set("c_L", sig(r.L, 3));
  set("c_A", sig(r.A, 3)); set("c_xout", fmt(r.x_out, 4));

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
  colEl.innerHTML = renderColumn(p, r, rows);
  document.getElementById("col_note").textContent = `Drawn with ${rows.length} stages (N = ${sig(r.N, 3)}, rounded up). Stage 1 is the top stage. Gas flows up, liquid flows down; L and G are the same on every stage because the solute is dilute.`;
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
    const pairs = [["N", d.N, c.N], ["L_min", d.L_min, c.L_min], ["A", d.A, c.A], ["x_out", d.x_out, c.x_out], ["N_int", d.N_int, c.N_int], ["steps", rows.length, c.steps]];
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
  const h = location.hash.slice(1); showTab(document.getElementById(h) && h || "app");
  render(); setupToc(); renderSelfTest();
});
