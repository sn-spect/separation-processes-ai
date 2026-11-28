"""Step-by-step breakdown: one idea per cell, cells share one namespace."""

USER_INPUTS = dict(G=100.0, y_in=0.05, recovery=0.95, m=0.8, x_in=0.0, L_factor=1.5)

CELLS = [
    dict(
        title="Inputs and target outlet composition",
        md="""The design specification is the gas flow $G$, the inlet solute mole fraction $y_\\text{in}$,
the required fractional recovery $R$, the equilibrium slope $m$ in $y = m x$, the solvent inlet
composition $x_\\text{in}$, and how far above the minimum the solvent rate is set.
The recovery fixes the outlet gas composition, $y_\\text{out} = y_\\text{in}(1-R)$.""",
        code="""G = USER_INPUTS["G"]; y_in = USER_INPUTS["y_in"]; R = USER_INPUTS["recovery"]
m = USER_INPUTS["m"]; x_in = USER_INPUTS["x_in"]; f = USER_INPUTS["L_factor"]
y_out = recovery_to_y_out(y_in, R)
print(f"y_out = {y_out:.5f}")""",
    ),
    dict(
        title="Minimum solvent rate",
        md="""With infinite stages the outlet liquid reaches equilibrium with the inlet gas, $x_\\text{out,max} = y_\\text{in}/m$.
A solute balance then gives $(L/G)_\\text{min} = (y_\\text{in}-y_\\text{out})/(y_\\text{in}/m - x_\\text{in})$.""",
        code="""lg_min = min_solvent_ratio(y_in, y_out, m, x_in)
print(f"(L/G)min = {lg_min:.4f}   L_min = {lg_min*G:.2f} mol/s")""",
    ),
    dict(
        title="Actual solvent rate and absorption factor",
        md="""The solvent rate is set to $f$ times the minimum. The absorption factor is $A = L/(mG)$.""",
        code="""L = f * lg_min * G
A = absorption_factor(L, G, m)
print(f"L = {L:.2f} mol/s   L/G = {L/G:.4f}   A = {A:.4f}")""",
    ),
    dict(
        title="Stages from the Kremser equation",
        md="""The fraction of the maximum possible absorption is $\\phi = (y_\\text{in}-y_\\text{out})/(y_\\text{in}-m x_\\text{in})$.
Inverting the Kremser equation for $N$ gives the number of ideal stages directly.""",
        code="""phi = phi_from_spec(y_in, y_out, m, x_in)
N = kremser_stages(A, phi)
print(f"phi = {phi:.4f}   N = {N:.3f} ideal stages   -> {math.ceil(N)} stages")""",
    ),
    dict(
        title="Check by stepping off stages",
        md="""Starting at the top, each stage leaves in equilibrium, $y_n = m x_n$, and the operating line gives the gas entering it,
$y_{n+1} = y_\\text{out} + (L/G)(x_n - x_\\text{in})$. Stepping continues until the entering gas reaches $y_\\text{in}$.""",
        code="""rows = step_stages(y_in, y_out, m, x_in, L / G)
print(" n      x_n      y_n    y_n+1")
for n, (x_n, y_n, y_next) in enumerate(rows, 1):
    print(f"{n:2d}  {x_n:.5f}  {y_n:.5f}  {y_next:.5f}")
print("stages stepped:", len(rows))""",
    ),
    dict(
        title="Check with an independent linear solve",
        md="""The $N$ stage balances form a tridiagonal linear system in the liquid compositions. Solving it
directly with numpy and rounding $N$ up to the integer stage count gives the outlet gas the integer design actually delivers.
This uses no Kremser formula.""",
        code="""import numpy as np
Ni = math.ceil(N)
M = np.zeros((Ni, Ni)); b = np.zeros(Ni)
for i in range(Ni):
    M[i, i] = -1.0 - A
    if i > 0: M[i, i-1] = A
    else:     b[i] -= A * x_in
    if i < Ni - 1: M[i, i+1] = 1.0
    else:          b[i] -= y_in / m
x = np.linalg.solve(M, b)
y_out_actual = m * x[0]
print(f"integer design ({Ni} stages): y_out = {y_out_actual:.5f}  (target {y_out:.5f})")
print(f"recovery = {1 - y_out_actual / y_in:.4f}")""",
    ),
]
