"""Reference implementation: dilute countercurrent absorber, linear equilibrium.

Assumptions: dilute solute (L and G constant), equilibrium y = m x,
ideal (equilibrium) stages, solute-lean gas leaving at the top.
Stage 1 is the top stage (solvent enters, treated gas leaves).
"""
import math


def recovery_to_y_out(y_in, recovery):
    """Outlet gas mole fraction for a given fractional recovery."""
    return y_in * (1.0 - recovery)


def min_solvent_ratio(y_in, y_out, m, x_in):
    """(L/G)min: outlet liquid in equilibrium with the inlet gas (pinch at the bottom)."""
    return (y_in - y_out) / (y_in / m - x_in)


def absorption_factor(L, G, m):
    """A = L / (m G)."""
    return L / (m * G)


def kremser_fraction(A, N):
    """Fraction of the maximum possible absorption achieved with N stages:
    (y_in - y_out) / (y_in - m x_in)."""
    if abs(A - 1.0) < 1e-9:
        return N / (N + 1.0)
    return (A ** (N + 1.0) - A) / (A ** (N + 1.0) - 1.0)


def kremser_stages(A, phi):
    """Number of ideal stages (non-integer) for a given fraction phi.
    Requires phi < min(A, 1)."""
    if abs(A - 1.0) < 1e-9:
        return phi / (1.0 - phi)
    return math.log((A - phi) / (1.0 - phi)) / math.log(A) - 1.0


def phi_from_spec(y_in, y_out, m, x_in):
    """phi = (y_in - y_out) / (y_in - m x_in)."""
    return (y_in - y_out) / (y_in - m * x_in)


def step_stages(y_in, y_out, m, x_in, L_over_G, max_stages=500):
    """Step off stages from the top, as on the x-y diagram.

    Returns a list of (x_n, y_n, y_np1) per stage: liquid leaving stage n,
    gas leaving stage n (= m x_n), gas entering stage n (operating line).
    Stops at the first stage whose entering gas reaches y_in."""
    rows = []
    y_n = y_out
    for _ in range(max_stages):
        x_n = y_n / m
        y_next = y_out + L_over_G * (x_n - x_in)
        rows.append((x_n, y_n, y_next))
        if y_next >= y_in * (1.0 - 1e-9):  # tolerance: exact integer N lands on y_in
            break
        y_n = y_next
    return rows


def stage_transfers(G, y_in, rows):
    """Solute moved from gas to liquid in each stage, mol/s: G (y_{n+1} - y_n).
    The bottom stage receives the feed, so its entering gas is y_in, not the stepped y_{N+1}."""
    out = []
    for i, (x_n, y_n, y_next) in enumerate(rows):
        enter = y_in if i == len(rows) - 1 else y_next
        out.append(G * (enter - y_n))
    return out


def design(G, y_in, recovery, m, x_in, L_factor):
    """Full design. Returns a dict, or {'error': message} if infeasible."""
    y_out = recovery_to_y_out(y_in, recovery)
    if not (0.0 < recovery < 1.0):
        return {"error": "Recovery must be between 0 and 1."}
    if L_factor <= 1.0:
        return {"error": "L/L_min must be above 1; at 1 the column needs infinite stages."}
    if m * x_in >= y_out * (1.0 - 1e-9):
        return {"error": "Infeasible: m x_in must be below the target outlet y_out."}
    lg_min = min_solvent_ratio(y_in, y_out, m, x_in)
    L_min = lg_min * G
    L = L_factor * L_min
    A = absorption_factor(L, G, m)
    phi = phi_from_spec(y_in, y_out, m, x_in)
    N = kremser_stages(A, phi)
    x_out = x_in + G * (y_in - y_out) / L
    return {
        "y_out": y_out, "L_min": L_min, "L": L, "A": A, "phi": phi,
        "N": N, "N_int": math.ceil(N - 1e-12), "x_out": x_out,
        "LG": L / G, "LG_min": lg_min,
    }
