"""Build dist/absorber-design-lab-standalone.html. Fails loudly on any problem."""
import contextlib, html, io, json, math, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).parent
sys.path.insert(0, str(ROOT / "python"))
import absorber  # noqa: E402
import cells  # noqa: E402
from markdown_it import MarkdownIt  # noqa: E402
from pygments import highlight  # noqa: E402
from pygments.formatters import HtmlFormatter  # noqa: E402
from pygments.lexers import JavascriptLexer, PythonLexer  # noqa: E402

KATEX = "/opt/npm-tools/node_modules/katex"
FMT = HtmlFormatter(nowrap=True, classprefix="")


def hl(code, lexer):
    return f'<pre class="hl"><code>{highlight(code, lexer, FMT)}</code></pre>'


# ---------- math ----------
def protect_math(md):
    store = []
    def keep(m, display):
        store.append((m.group(1).strip(), display)); return f"MATHTOKEN{len(store)-1}X"
    parts = re.split(r"(```.*?```|`[^`]*`)", md, flags=re.S)
    for i, p in enumerate(parts):
        if i % 2 == 0:
            p = re.sub(r"\$\$(.+?)\$\$", lambda m: keep(m, True), p, flags=re.S)
            p = re.sub(r"\$(.+?)\$", lambda m: keep(m, False), p)
            parts[i] = p
    return "".join(parts), store


def render_math(store):
    if not store:
        return []
    js = ("const k=require('%s');const a=JSON.parse(require('fs').readFileSync(0,'utf8'));"
          "console.log(JSON.stringify(a.map(([t,d])=>k.renderToString(t,{displayMode:d,throwOnError:true}))))" % KATEX)
    r = subprocess.run(["node", "-e", js], input=json.dumps(store), capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("KaTeX failed:\n" + r.stderr)
    return json.loads(r.stdout)


def md_to_html(md):
    """Render markdown; math is protected and rendered by one batched KaTeX call."""
    md, store = protect_math(md)
    out = MarkdownIt("commonmark").enable("table").render(md)
    for i, h in enumerate(render_math(store)):
        out = out.replace(f"MATHTOKEN{i}X", h)
    if "MATHTOKEN" in out:
        raise SystemExit("unreplaced math token")
    return out


def add_ids_and_toc(htm, prefix):
    """Give every h2/h3 an id and build a table of contents from them."""
    entries = []
    def sub(m):
        lvl, inner = m.group(1), m.group(2)
        text = re.sub(r"<[^>]+>", "", inner)
        id_ = f"{prefix}-{len(entries)}-" + re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:40]
        entries.append((lvl, id_, text))
        return f'<h{lvl} id="{id_}">{inner}</h{lvl}>'
    htm = re.sub(r"<h([23])>(.*?)</h\1>", sub, htm, flags=re.S)
    if not entries:
        raise SystemExit(f"no headings for table of contents ({prefix})")
    items = "".join(f'<li class="h{l}"><a href="#{i}">{html.escape(t)}</a></li>' for l, i, t in entries)
    toc = f'<nav class="toc"><details open><summary>Contents</summary><ul>{items}</ul></details></nav>'
    return htm, toc


# ---------- breakdown ----------
def run_cells():
    ns = {"USER_INPUTS": dict(cells.USER_INPUTS), "math": math}
    exec("from absorber import *", ns)
    steps = []
    for i, c in enumerate(cells.CELLS, 1):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec(c["code"], ns)
        out = buf.getvalue().rstrip()
        body = md_to_html(c["md"])
        steps.append(f'<h3>{i}. {html.escape(c["title"])}</h3>{body}{hl(c["code"], PythonLexer())}'
                     f'<pre class="out">{html.escape(out)}</pre>')
    return "\n".join(steps), ns


def pytest_output():
    r = subprocess.run([sys.executable, "-m", "pytest", "-v", "--no-header", "-p", "no:cacheprovider", str(ROOT / "python")],
                       capture_output=True, text=True, cwd=ROOT / "python")
    if r.returncode:
        raise SystemExit("pytest failed:\n" + r.stdout + r.stderr)
    lines = [l for l in r.stdout.splitlines() if l.strip()]
    return "\n".join(lines)


def py_ref():
    cases = [(100, 0.05, 0.95, 0.8, 0.0, 1.5), (100, 0.02, 0.99, 2.0, 0.0, 1.2), (50, 0.10, 0.90, 0.3, 0.0, 2.5),
             (100, 0.05, 0.95, 0.8, 0.001, 1.5), (100, 0.05, 0.80, 1.0, 0.0, 1.0001), (200, 0.15, 0.995, 0.25, 0.0, 4.0),
             (100, 0.05, 0.90, 1.0, 0.0, 1.05)]
    out = []
    for c in cases:
        d = absorber.design(*c)
        if "error" in d:
            raise SystemExit(f"reference case infeasible: {c}")
        steps = len(absorber.step_stages(c[1], d["y_out"], c[3], c[4], d["LG"]))
        rows_ = absorber.step_stages(c[1], d["y_out"], c[3], c[4], d["LG"]); xf = absorber.stage_transfers(c[0], c[1], rows_)
        out.append(dict(**{"in": list(c)}, xfer_first=xf[0], xfer_last=xf[-1], N=d["N"], L_min=d["L_min"], A=d["A"], x_out=d["x_out"], N_int=d["N_int"], steps=steps,
                        rec_int=100 * absorber.kremser_fraction(d["A"], d["N_int"]) * (c[1] - c[3] * c[4]) / c[1]))
    return json.dumps(out)


def main():
    tpl = (ROOT / "web/template.html").read_text()
    js = (ROOT / "web/app.js").read_text()
    theory, theory_toc = add_ids_and_toc(md_to_html((ROOT / "web/theory.md").read_text()), "th")
    steps, _ = run_cells()
    steps, py_toc = add_ids_and_toc(steps, "py")
    calc_js = js.split("// ---------- formatting")[0]
    values = {
        "CSS": (ROOT / "web/style.css").read_text(),
        "THEORY": theory, "THEORY_TOC": theory_toc,
        "PY_STEPS": steps, "PY_TOC": py_toc,
        "SOURCE_PY": hl((ROOT / "python/absorber.py").read_text(), PythonLexer()),
        "SOURCE_JS": hl(calc_js, JavascriptLexer()),
        "PYTEST": html.escape(pytest_output()),
        "PY_REF": py_ref(),
        "TRANSCRIPT": html.escape((ROOT / "web/transcript.txt").read_text()),
        "JS": js,
    }
    page = tpl
    for k, v in values.items():
        page = page.replace(f"@@{k}@@", v)
    left = re.findall(r"@@[A-Z0-9_]+@@", page)
    if left:
        raise SystemExit(f"unfilled placeholders: {set(left)}")
    out = ROOT / "dist/absorber-design-lab-standalone.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page)
    print("wrote", out, len(page), "bytes")


if __name__ == "__main__":
    main()
