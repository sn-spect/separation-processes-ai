import math
import numpy as np
import pytest
from absorber import (design, kremser_fraction, kremser_stages, step_stages,
                      min_solvent_ratio, phi_from_spec)

CASES = [
    # G, y_in, recovery, m, x_in, L_factor
    (100, 0.05, 0.95, 0.8, 0.0, 1.5),
    (100, 0.02, 0.99, 2.0, 0.0, 1.2),
    (50, 0.10, 0.90, 0.3, 0.0, 2.5),
    (100, 0.05, 0.95, 0.8, 0.001, 1.5),
    (100, 0.05, 0.80, 1.0, 0.0, 1.0001),
]


def matrix_recovery(N, A, m, y_in, x_in):
    """Independent method: solve the N linear stage balances at once.
    Stage n: G (y_{n+1} - y_n) = L (x_n - x_{n-1}), y_n = m x_n, y_{N+1} = y_in,
    x_0 = x_in. Unknowns x_1..x_N. Divide by m G:  (x_{N+1}-x_n) - A (x_n - x_{n-1}) = 0
    with x_{N+1} = y_in / m."""
    M = np.zeros((N, N))
    b = np.zeros(N)
    for i in range(N):  # stage n = i + 1
        M[i, i] = -1.0 - A          # x_n terms
        if i > 0:
            M[i, i - 1] = A          # x_{n-1}
        else:
            b[i] -= A * x_in
        if i < N - 1:
            M[i, i + 1] = 1.0        # x_{n+1} (gas from stage below is m x_{n+1})
        else:
            b[i] -= y_in / m
    x = np.linalg.solve(M, b)
    y_out = m * x[0]
    return y_out


@pytest.mark.parametrize("N", [1, 2, 5, 9])
@pytest.mark.parametrize("A", [0.5, 1.0, 1.7, 4.0])
def test_kremser_matches_matrix_solution(N, A):
    m, y_in, x_in = 0.8, 0.05, 0.001
    y_out_matrix = matrix_recovery(N, A, m, y_in, x_in)
    phi = kremser_fraction(A, N)
    y_out_kremser = y_in - phi * (y_in - m * x_in)
    assert y_out_kremser == pytest.approx(y_out_matrix, rel=1e-10)


@pytest.mark.parametrize("A", [0.5, 1.0, 1.7, 4.0])
def test_stages_inverts_fraction(A):
    for N in [0.5, 1, 3.3, 8]:
        phi = kremser_fraction(A, N)
        assert kremser_stages(A, phi) == pytest.approx(N, rel=1e-9)


@pytest.mark.parametrize("case", CASES)
def test_stepping_agrees_with_kremser(case):
    G, y_in, R, m, x_in, f = case
    d = design(G, y_in, R, m, x_in, f)
    rows = step_stages(y_in, d["y_out"], m, x_in, d["LG"])
    assert len(rows) == d["N_int"]
    assert rows[-1][2] >= y_in * (1 - 1e-12)
    if len(rows) > 1:
        assert rows[-2][2] < y_in


def test_integer_N_closes_exactly():
    # choose integer N and A, compute y_out forward, design backwards
    N, A, m, y_in, x_in = 4, 1.6, 0.9, 0.04, 0.0
    phi = kremser_fraction(A, N)
    y_out = y_in - phi * (y_in - m * x_in)
    rows = step_stages(y_in, y_out, m, x_in, A * m)
    assert len(rows) == N
    assert rows[-1][2] == pytest.approx(y_in, rel=1e-9)


@pytest.mark.parametrize("case", CASES)
def test_overall_balance_and_minimum_solvent(case):
    G, y_in, R, m, x_in, f = case
    d = design(G, y_in, R, m, x_in, f)
    # solute balance: G (y_in - y_out) = L (x_out - x_in)
    assert G * (y_in - d["y_out"]) == pytest.approx(d["L"] * (d["x_out"] - x_in), rel=1e-12)
    # at L_min the outlet liquid is in equilibrium with inlet gas: x_out = y_in / m
    lg = min_solvent_ratio(y_in, d["y_out"], m, x_in)
    x_out_min = x_in + (y_in - d["y_out"]) / lg
    assert x_out_min == pytest.approx(y_in / m, rel=1e-12)
    # at L_min, A = phi so N -> infinity (log argument -> 0 numerically)
    A_min = lg / m
    assert A_min == pytest.approx(phi_from_spec(y_in, d["y_out"], m, x_in), rel=1e-12)


def test_stages_grow_toward_minimum_solvent():
    Ns = [design(100, 0.05, 0.95, 0.8, 0.0, f)["N"] for f in (3.0, 2.0, 1.5, 1.1, 1.01)]
    assert all(a < b for a, b in zip(Ns, Ns[1:]))


def test_infeasible_inputs_report_error():
    assert "error" in design(100, 0.05, 0.95, 0.8, 0.01, 1.5)
    assert "error" in design(100, 0.05, 1.0, 0.8, 0.0, 1.5)


def test_solvent_at_or_below_minimum_is_an_error():
    assert "error" in design(100, 0.05, 0.95, 0.8, 0.0, 1.0)
    assert "error" in design(100, 0.05, 0.95, 0.8, 0.0, 0.5)


def test_borderline_feasibility_is_an_error_not_nan():
    # m x_in equals y_out up to rounding (0.2 * 0.05 = 0.010000000000000002)
    assert "error" in design(100, 0.2, 0.95, 1.0, 0.01, 1.5)


def matrix_liquid_profile(N, A, m, y_in, x_in):
    """Independent method: liquid compositions x_1..x_N from the N linear stage balances."""
    M = np.zeros((N, N))
    b = np.zeros(N)
    for i in range(N):
        M[i, i] = -1.0 - A
        if i > 0:
            M[i, i - 1] = A
        else:
            b[i] -= A * x_in
        if i < N - 1:
            M[i, i + 1] = 1.0
        else:
            b[i] -= y_in / m
    return np.linalg.solve(M, b)


@pytest.mark.parametrize("N", [1, 3, 7])
@pytest.mark.parametrize("A", [0.6, 1.0, 1.4, 3.0])
def test_derivation_closed_form_matches_linear_solve(N, A):
    # Theory tab, Eqs. 11 and 12: x_n = x_in + d0 (A^n - 1)/(A - 1), with
    # d0 = (y_in/m - x_in)(A - 1)/(A^(N+1) - 1); for A = 1, d0 = (y_in/m - x_in)/(N + 1), x_n = x_in + n d0.
    m, y_in, x_in = 0.8, 0.05, 0.001
    x_lin = matrix_liquid_profile(N, A, m, y_in, x_in)
    n = np.arange(1, N + 1)
    if A == 1.0:
        d0 = (y_in / m - x_in) / (N + 1)
        x_closed = x_in + n * d0
    else:
        d0 = (y_in / m - x_in) * (A - 1) / (A ** (N + 1) - 1)
        x_closed = x_in + d0 * (A ** n - 1) / (A - 1)
    assert x_closed == pytest.approx(x_lin, rel=1e-10)


@pytest.mark.parametrize("case", CASES)
def test_stage_profile_is_consistent(case):
    # Data behind the composition chart and stage table.
    G, y_in, R, m, x_in, f = case
    d = design(G, y_in, R, m, x_in, f)
    rows = step_stages(y_in, d["y_out"], m, x_in, d["LG"])
    assert rows[0][1] == pytest.approx(d["y_out"], rel=1e-12)        # top stage leaves at y_out
    for x_n, y_n, y_next in rows:
        assert y_n == pytest.approx(m * x_n, rel=1e-12)             # equilibrium
        assert y_next == pytest.approx(d["y_out"] + d["LG"] * (x_n - x_in), rel=1e-12)  # operating line
    for (_, _, y_next), (_, y_n_below, _) in zip(rows, rows[1:]):
        assert y_next == pytest.approx(y_n_below, rel=1e-12)        # gas passes from stage n+1 up to stage n
    ys = [r[1] for r in rows]
    assert all(a < b for a, b in zip(ys, ys[1:]))                   # gas gets richer going down
