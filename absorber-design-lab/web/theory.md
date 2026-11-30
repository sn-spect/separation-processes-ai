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

### Absorption factor and fraction absorbed

Define the absorption factor

$$ A = \frac{L}{m\,G} \tag{5} $$

and the fraction of the maximum possible absorption

$$ \phi = \frac{y_\text{in} - y_\text{out}}{y_\text{in} - m\,x_\text{in}} \tag{6} $$

The denominator is the largest possible change in gas composition, reached with infinite stages and $A \ge 1$.

### Derivation from the stage balances

Let $x_n$ be the liquid leaving stage $n$, with $x_0 = x_\text{in}$ entering the top stage. The gas leaving stage $n$ is $y_n = m x_n$, and the gas entering it comes from stage $n+1$. A solute balance on stage $n$ is

$$ G\,(y_{n+1} - y_n) = L\,(x_n - x_{n-1}) \tag{7} $$

Substituting $y = m x$ and dividing by $m\,G$ gives a recurrence in the liquid compositions alone:

$$ x_{n+1} - x_n = A\,(x_n - x_{n-1}) \tag{8} $$

For the bottom stage, $n = N$, the gas entering is the feed, $y_\text{in}$. Eq. 8 then holds with $x_{N+1} \equiv y_\text{in}/m$, the liquid that would be in equilibrium with the feed gas. This is a bookkeeping value, not a stream in the column.

Eq. 8 says each difference $x_{n+1} - x_n$ is $A$ times the one before it, so the differences form a geometric sequence. Adding up the $N+1$ differences from $x_0$ to $x_{N+1}$ gives

$$ x_{N+1} - x_0 = (x_1 - x_0)\,\big(1 + A + A^2 + \dots + A^N\big) \tag{9} $$

The top-stage gas is $y_1 = y_\text{out} = m x_1$, so $x_1 = y_\text{out}/m$. Writing the sum in closed form and multiplying through by $m$:

$$ \frac{y_\text{in} - m\,x_\text{in}}{y_\text{out} - m\,x_\text{in}} = \frac{A^{N+1} - 1}{A - 1} \quad (A \neq 1), \qquad \frac{y_\text{in} - m\,x_\text{in}}{y_\text{out} - m\,x_\text{in}} = N + 1 \quad (A = 1) \tag{10} $$

The left side is $1/(1-\phi)$, because $1 - \phi = (y_\text{out} - m x_\text{in})/(y_\text{in} - m x_\text{in})$. The $A = 1$ case needs its own form because the sum then has $N+1$ equal terms and the closed form divides by zero.

### Kremser equation and the stages needed

Solving Eq. 10 for $\phi$ gives the Kremser equation:

$$ \phi = \frac{A^{N+1} - A}{A^{N+1} - 1} \quad (A \neq 1), \qquad \phi = \frac{N}{N+1} \quad (A = 1) \tag{11} $$

Solving it for $N$ gives the number of stages needed:

$$ N = \frac{\ln\!\big[(A - \phi)/(1 - \phi)\big]}{\ln A} - 1 \quad (A \neq 1), \qquad N = \frac{\phi}{1 - \phi} \quad (A = 1) \tag{12} $$

Eq. 12 needs $A > \phi$. At the minimum solvent rate $A = \phi$, the logarithm goes to $-\infty$ and $N \to \infty$, consistent with Eq. 4. At $A = 1$ the count is finite: for $\phi = 0.95$, $N = 0.95/0.05 = 19$. The count diverges at $A = \phi$, not at $A = 1$.

$N$ from Eq. 12 is generally not an integer. The page reports it as given and also the next whole number, which is the number of stages stepped on the diagram. The two agree exactly when $N$ is an integer, and the tests check this.

### Ideal stages and real trays

$N$ counts ideal equilibrium stages, where the gas and liquid leaving are in equilibrium. A real column needs more trays than $N$, or more packing height, because real contacting does not reach equilibrium. The page does not model tray efficiency or packing.

## What was checked

The tests compare the Kremser equation with an independent solution of the $N$ linear stage balances, check that Eq. 12 inverts Eq. 11, check that the stage-to-stage differences from the linear solve grow by the factor $A$ as Eq. 8 says, and check that stage stepping gives the same integer stage count as Eq. 12. They are listed in the Tests tab.
