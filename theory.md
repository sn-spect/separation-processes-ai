## Problem and assumptions

A gas stream of flow $G$ (mol/s) carrying a solute at mole fraction $y_\text{in}$ meets a solvent of flow $L$ (mol/s) moving the opposite way through $N$ equilibrium stages. The page computes the number of stages needed to remove a given fraction of the solute, and the least solvent that could do it.

The assumptions are:

- the solute is dilute, so $L$ and $G$ are the same on every stage;
- the equilibrium relation is linear, $y = m x$ (Henry's law form), with $y$ the gas and $x$ the liquid mole fraction of solute;
- each stage is ideal: gas and liquid leave it in equilibrium;
- the solvent enters the top with solute mole fraction $x_\text{in}$ (zero for fresh solvent).

Stages are numbered from the top, where solvent enters and treated gas leaves.

## Overall balance and the target

The recovery $R$ is the fraction of entering solute removed from the gas:

$$ y_\text{out} = y_\text{in}\,(1 - R) \tag{1} $$

A solute balance over the whole column gives the outlet liquid:

$$ G\,(y_\text{in} - y_\text{out}) = L\,(x_\text{out} - x_\text{in}) \tag{2} $$

The design needs $m\,x_\text{in} < y_\text{out}$. Otherwise the entering solvent is already too rich in solute to bring the gas down to $y_\text{out}$, and the page reports the case as infeasible.

## Operating line and minimum solvent

A balance around the top $n$ stages relates the gas entering stage $n$ to the liquid leaving it:

$$ y_{n+1} = y_\text{out} + \frac{L}{G}\,(x_n - x_\text{in}) \tag{3} $$

This is a straight line of slope $L/G$ on the $x$–$y$ diagram, the operating line. It runs from $(x_\text{in}, y_\text{out})$ at the top to $(x_\text{out}, y_\text{in})$ at the bottom.

The least solvent corresponds to the operating line touching the equilibrium line at the bottom, where the outlet liquid would be in equilibrium with the inlet gas, $x_\text{out} = y_\text{in}/m$. That would need infinitely many stages. Putting this into Eq. 2 gives

$$ \left(\frac{L}{G}\right)_\text{min} = \frac{y_\text{in} - y_\text{out}}{y_\text{in}/m - x_\text{in}} \tag{4} $$

The page sets the actual solvent rate as a multiple $f = L/L_\text{min}$, with $f > 1$.

## Stepping off stages

Gas leaving stage $n$ is in equilibrium with liquid leaving it, $y_n = m x_n$. Starting at the top with $y_1 = y_\text{out}$:

1. $x_1 = y_1/m$ from equilibrium;
2. $y_2$ from the operating line (Eq. 3);
3. repeat until the gas entering a stage reaches $y_\text{in}$.

On the $x$–$y$ diagram this is the staircase between the operating line and the equilibrium line. The number of steps is the integer number of ideal stages.

## Kremser equation

Define the absorption factor

$$ A = \frac{L}{m\,G} \tag{5} $$

and the fraction of the maximum possible absorption

$$ \phi = \frac{y_\text{in} - y_\text{out}}{y_\text{in} - m\,x_\text{in}} \tag{6} $$

The denominator is the largest possible change in gas composition, reached with infinite stages and $A \ge 1$. For $N$ ideal stages with constant $A$ the stage balances can be solved in closed form (the Kremser equation, derived below):

$$ \phi = \frac{A^{N+1} - A}{A^{N+1} - 1} \quad (A \neq 1), \qquad \phi = \frac{N}{N+1} \quad (A = 1) \tag{7} $$

Solving Eq. 7 for $N$ gives the number of stages needed:

$$ N = \frac{\ln\!\big[(A - \phi)/(1 - \phi)\big]}{\ln A} - 1 \quad (A \neq 1), \qquad N = \frac{\phi}{1 - \phi} \quad (A = 1) \tag{8} $$

Eq. 8 needs $A > \phi$. At the minimum solvent rate $A = \phi$, the logarithm goes to $-\infty$ and $N \to \infty$, consistent with Eq. 4.

$N$ from Eq. 8 is generally not an integer. The page reports it as given and also the next whole number, which is the number of real stepped stages. The two agree exactly when $N$ is an integer, and the tests check this.

## Deriving the Kremser equation

Number the stages $1$ to $N$ from the top. Let $x_0 = x_\text{in}$ be the liquid entering stage 1, and let the gas entering the bottom stage be $y_{N+1} = y_\text{in}$. A solute balance around stage $n$ (gas in from below, liquid in from above, both leave in equilibrium) is

$$ G\,(y_{n+1} - y_n) = L\,(x_n - x_{n-1}) \tag{9} $$

Substitute the equilibrium relation $y_n = m x_n$ and divide by $m G$. With $A = L/(mG)$ this becomes a linear recurrence in the liquid compositions:

$$ (x_{n+1} - x_n) = A\,(x_n - x_{n-1}), \qquad n = 1, \dots, N \tag{10} $$

Write $d_n = x_{n+1} - x_n$. Eq. 10 says $d_n = A\,d_{n-1}$, so each difference is $A$ times the one before, and $d_n = A^{\,n} d_0$. Adding the differences from the top of the column to the bottom,

$$ x_{N+1} - x_0 = \sum_{n=0}^{N} d_n = d_0\,(1 + A + \dots + A^{N}) = d_0\,\frac{A^{N+1} - 1}{A - 1} \qquad (A \neq 1) \tag{11} $$

The two ends of the column are known. At the top the liquid is $x_0 = x_\text{in}$. At the bottom, $x_{N+1}$ is defined as $y_\text{in}/m$, the liquid that would be in equilibrium with the entering gas. Solving Eq. 11 for the first difference gives

$$ d_0 = x_1 - x_\text{in} = \left(\frac{y_\text{in}}{m} - x_\text{in}\right)\frac{A - 1}{A^{N+1} - 1} \tag{12} $$

The treated gas leaves stage 1 in equilibrium with $x_1$, so $y_\text{out} = m x_1 = m x_\text{in} + m\,d_0$. Then

$$ y_\text{in} - y_\text{out} = (y_\text{in} - m x_\text{in})\left[1 - \frac{A-1}{A^{N+1}-1}\right] = (y_\text{in} - m x_\text{in})\,\frac{A^{N+1} - A}{A^{N+1} - 1} $$

Dividing by $y_\text{in} - m x_\text{in}$ gives the first form of Eq. 7. For $A = 1$ every difference is equal, $d_n = d_0$, the sum in Eq. 11 is $(N+1)\,d_0$, and the same steps give $\phi = N/(N+1)$.

To get Eq. 8, multiply out $\phi\,(A^{N+1} - 1) = A^{N+1} - A$ and collect the terms in $A^{N+1}$:

$$ A^{N+1} = \frac{A - \phi}{1 - \phi} \tag{13} $$

Taking logarithms of both sides and subtracting 1 from $N + 1$ gives Eq. 8. The argument of the logarithm must be positive, which is why Eq. 8 needs $A > \phi$. As $N$ grows, $\phi$ approaches 1 if $A > 1$ and approaches $A$ if $A < 1$, so no number of stages can reach a specification $\phi \ge \min(A, 1)$.

The derivation uses three things the page assumes throughout: $A$ is the same on every stage (dilute solute, constant $L$ and $G$), the equilibrium line is straight and passes through the origin, and every stage is ideal. If any of these fails, Eq. 10 no longer has constant coefficients and there is no closed form.

## Ideal stages and real trays

Everything on this page counts ideal (equilibrium) stages: the gas and liquid leaving a stage are exactly in equilibrium. A real tray or packed height does not reach equilibrium, so a real column needs more trays than ideal stages. The usual correction divides by an overall efficiency $E$ between 0 and 1:

$$ N_\text{real} = \frac{N_\text{ideal}}{E} $$

The page does not model efficiency, and the value of $E$ depends on the equipment and the system, so the stage counts here are lower bounds for a real column, not tray counts.

## What was checked

The tests compare the Kremser equation with an independent solution of the $N$ linear stage balances, check that Eq. 8 inverts Eq. 7, check that stage stepping gives the same integer stage count as Eq. 8, and check that the closed-form liquid compositions from the derivation (Eqs. 11 and 12) match the linear solve stage by stage. They are listed in the Tests tab.
