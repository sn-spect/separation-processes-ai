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

The denominator is the largest possible change in gas composition, reached with infinite stages and $A \ge 1$. For $N$ ideal stages with constant $A$ the stage balances can be solved in closed form (the Kremser equation):

$$ \phi = \frac{A^{N+1} - A}{A^{N+1} - 1} \quad (A \neq 1), \qquad \phi = \frac{N}{N+1} \quad (A = 1) \tag{7} $$

Solving Eq. 7 for $N$ gives the number of stages needed:

$$ N = \frac{\ln\!\big[(A - \phi)/(1 - \phi)\big]}{\ln A} - 1 \quad (A \neq 1), \qquad N = \frac{\phi}{1 - \phi} \quad (A = 1) \tag{8} $$

Eq. 8 needs $A > \phi$. At the minimum solvent rate $A = \phi$, the logarithm goes to $-\infty$ and $N \to \infty$, consistent with Eq. 4.

$N$ from Eq. 8 is generally not an integer. The page reports it as given and also the next whole number, which is the number of real stepped stages. The two agree exactly when $N$ is an integer, and the tests check this.

## What was checked

The tests compare the Kremser equation with an independent solution of the $N$ linear stage balances, check that Eq. 8 inverts Eq. 7, and check that stage stepping gives the same integer stage count as Eq. 8. They are listed in the Tests tab.
