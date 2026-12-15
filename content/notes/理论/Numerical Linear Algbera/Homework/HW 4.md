# Numerical Methods I, Homework 4

Schäfer, Fall 2026

Deadline: Nov. 09 Monday, 4:55 pm

## 1 Power Method [30 pts]

Let $\boldsymbol{Q}=[\boldsymbol{q}_1,\ldots,\boldsymbol{q}_m]$ be orthogonal, with
$$
\boldsymbol{Q}^T\boldsymbol{A}\boldsymbol{Q}
=\operatorname{diag}(\lambda_1,\ldots,\lambda_m).
\tag{1}
$$
Starting from $\|\boldsymbol{\nu}^{(0)}\|_2=1$, set
$$
\boldsymbol{z}^{(k)}=\boldsymbol{A}\boldsymbol{\nu}^{(k-1)},
\tag{2}
$$
$$
\boldsymbol{\nu}^{(k)}=\frac{\boldsymbol{z}^{(k)}}{\|\boldsymbol{z}^{(k)}\|_2}.
\tag{3}
$$
Measure the angle with the first eigenvector by
$$
\cos\theta_k=\boldsymbol{q}_1^T\boldsymbol{\nu}^{(k)}.
\tag{4}
$$
Write $a_i=\boldsymbol{q}_i^T\boldsymbol{\nu}^{(0)}$. Assuming $a_1\ne 0$ and $\lambda_1\ne 0$, prove
$$
1-\cos^2\theta_k
\le \frac{1}{a_1^2}\sum_{i=2}^m a_i^2
\left(\frac{\lambda_i}{\lambda_1}\right)^{2k}.
\tag{5}
$$

### Solution to 1

> **1. Expand in the eigenbasis.** As in [Lecture 10, §10.5](<../10. Eigenvalues and Iterative Methods.md#convergence-of-power-iteration>), $\boldsymbol{A}\boldsymbol{q}_i=\lambda_i\boldsymbol{q}_i$, so
> $$
> \boldsymbol{\nu}^{(0)}=\sum_{i=1}^m a_i\boldsymbol{q}_i,
> \qquad
> \boldsymbol{A}^k\boldsymbol{\nu}^{(0)}
> =\sum_{i=1}^m a_i\lambda_i^k\boldsymbol{q}_i.
> $$
> The first coefficient $a_1\lambda_1^k$ never vanishes.
>
> **2. Cancel the intermediate normalizations.** Suppose $\boldsymbol{\nu}^{(k-1)}$ is obtained by normalizing $\boldsymbol{A}^{k-1}\boldsymbol{\nu}^{(0)}$. Then
> $$
> \begin{aligned}
> \boldsymbol{z}^{(k)}
> &=\frac{\boldsymbol{A}^k\boldsymbol{\nu}^{(0)}}
> {\|\boldsymbol{A}^{k-1}\boldsymbol{\nu}^{(0)}\|_2},\\
> \boldsymbol{\nu}^{(k)}
> &=\frac{\boldsymbol{A}^k\boldsymbol{\nu}^{(0)}}
> {\|\boldsymbol{A}^k\boldsymbol{\nu}^{(0)}\|_2}.
> \end{aligned}
> $$
> The second identity holds at $k=0$ by the unit-norm assumption, so it holds for all $k$ by induction.
>
> **3. Separate the first component.** Put $s_k=\sum_{i=2}^m a_i^2\lambda_i^{2k}$. Orthogonality gives
> $$
> \begin{aligned}
> \|\boldsymbol{A}^k\boldsymbol{\nu}^{(0)}\|_2^2
> &=a_1^2\lambda_1^{2k}+s_k,\\
> \cos^2\theta_k
> &=\frac{a_1^2\lambda_1^{2k}}{a_1^2\lambda_1^{2k}+s_k},\\
> 1-\cos^2\theta_k
> &=\frac{s_k}{a_1^2\lambda_1^{2k}+s_k}
> \le \frac{s_k}{a_1^2\lambda_1^{2k}}\\
> &=\frac{1}{a_1^2}\sum_{i=2}^m a_i^2
> \left(\frac{\lambda_i}{\lambda_1}\right)^{2k}.
> \end{aligned}
> $$
>
> *Note.* The inequality needs no spectral gap. If $\rho=\max_{i\ge2}|\lambda_i/\lambda_1|<1$, it gives $|\sin\theta_k|\le \sqrt{1-a_1^2}\,\rho^k/|a_1|$. A negative $\lambda_1$ can reverse the sign of the iterate at each step.

## 2 The LU iteration algorithm [30 pts]

Start with any nonsingular $\boldsymbol{G}_0\in\mathbb{C}^{m\times m}$. At each step form
$$
\boldsymbol{Z}_k=\boldsymbol{A}\boldsymbol{G}_{k-1},
\tag{6}
$$
then factor without pivoting:
$$
\boldsymbol{G}_k\boldsymbol{R}_k=\boldsymbol{Z}_k,
\tag{7}
$$
with $\boldsymbol{G}_k$ unit lower triangular and $\boldsymbol{R}_k$ upper triangular. Derive a QR-like iteration for
$$
\boldsymbol{T}_k=\boldsymbol{G}_k^{-1}\boldsymbol{A}\boldsymbol{G}_k.
\tag{8}
$$

### Solution to 2

> **1. Factor the old iterate.** Following the change of basis in [Lecture 13, §13.5](<../13. QR without Shifts.md#deriving-basic-qr-iteration>), define $\boldsymbol{L}_k=\boldsymbol{G}_{k-1}^{-1}\boldsymbol{G}_k$. Then
> $$
> \begin{aligned}
> \boldsymbol{T}_{k-1}
> &=\boldsymbol{G}_{k-1}^{-1}\boldsymbol{A}\boldsymbol{G}_{k-1}\\
> &=\boldsymbol{G}_{k-1}^{-1}\boldsymbol{G}_k\boldsymbol{R}_k
> =\boldsymbol{L}_k\boldsymbol{R}_k.
> \end{aligned}
> $$
>
> **2. Reverse the factors.** Since $\boldsymbol{G}_k=\boldsymbol{G}_{k-1}\boldsymbol{L}_k$,
> $$
> \begin{aligned}
> \boldsymbol{T}_k
> &=\boldsymbol{L}_k^{-1}\boldsymbol{T}_{k-1}\boldsymbol{L}_k\\
> &=\boldsymbol{L}_k^{-1}(\boldsymbol{L}_k\boldsymbol{R}_k)\boldsymbol{L}_k
> =\boldsymbol{R}_k\boldsymbol{L}_k.
> \end{aligned}
> $$
>
> **3. Initialize carefully.** For a general $\boldsymbol{G}_0$, the matrix $\boldsymbol{L}_1$ need not be lower triangular. Factor $\boldsymbol{A}\boldsymbol{G}_0=\boldsymbol{G}_1\boldsymbol{R}_1$ without pivoting, solve $\boldsymbol{G}_0\boldsymbol{L}_1=\boldsymbol{G}_1$, and set
> $$
> \boldsymbol{T}_0=\boldsymbol{L}_1\boldsymbol{R}_1,
> \qquad
> \boldsymbol{T}_1=\boldsymbol{R}_1\boldsymbol{L}_1.
> $$
>
> **4. Iterate using only $\boldsymbol{T}$.** For $k\ge2$, both $\boldsymbol{G}_{k-1}$ and $\boldsymbol{G}_k$ are unit lower triangular, hence so is $\boldsymbol{L}_k$ ([Lecture 3, §3.4](<../3. LU Factorization and Zero Pivots.md#algebra-of-lower-triangular-matrices>)). Thus the first product in the following pair is an ordinary unpivoted LU factorization:
> $$
> \boxed{
> \boldsymbol{T}_{k-1}=\boldsymbol{L}_k\boldsymbol{R}_k,
> \qquad
> \boldsymbol{T}_k=\boldsymbol{R}_k\boldsymbol{L}_k.
> }
> $$
> For $\boldsymbol{G}_0=\boldsymbol{I}$, start this rule at $k=1$ with $\boldsymbol{T}_0=\boldsymbol{A}$.
>
> *Note.* The recurrence assumes no [zero-pivot breakdown](<../3. LU Factorization and Zero Pivots.md#zero-pivots>). Similarity preserves the eigenvalues at every step. If $\boldsymbol{T}_k$ converges to a triangular matrix, its limiting diagonal lists the eigenvalues; a finite iterate generally does not.

## 4 LU and QR iteration [20 bonus pts]

Let $\boldsymbol{A}_0$ be real symmetric positive definite. At each step use the upper Cholesky factor $\boldsymbol{G}_i$ with positive diagonal and reverse the factors:
$$
\boldsymbol{A}_i=\boldsymbol{G}_i^T\boldsymbol{G}_i,
\qquad
\boldsymbol{A}_{i+1}=\boldsymbol{G}_i\boldsymbol{G}_i^T.
\tag{13}
$$
Compare two such steps with one unshifted QR step, taking $\boldsymbol{R}$ with positive diagonal:
$$
\boldsymbol{A}_0=\boldsymbol{Q}\boldsymbol{R},
\qquad
\boldsymbol{A}'=\boldsymbol{R}\boldsymbol{Q}.
\tag{14}
$$

### (a) [10 bonus pts]

Find the upper Cholesky factor of $\boldsymbol{A}_0^2$ in two ways to prove
$$
\boldsymbol{R}=\boldsymbol{G}_1\boldsymbol{G}_0.
\tag{15}
$$

#### Solution to 4(a)

> **1. Use QR.** Symmetry and $\boldsymbol{Q}^T\boldsymbol{Q}=\boldsymbol{I}$ give the Gram matrix identity from [Lecture 9, §9.10](<../9. Cholesky Factorization and Schur Complements.md#cholesky-and-qr>):
> $$
> \boldsymbol{A}_0^2
> =\boldsymbol{A}_0^T\boldsymbol{A}_0
> =\boldsymbol{R}^T\boldsymbol{Q}^T\boldsymbol{Q}\boldsymbol{R}
> =\boldsymbol{R}^T\boldsymbol{R}.
> $$
>
> **2. Use the two Cholesky steps.** Group the middle factors to expose $\boldsymbol{A}_1$:
> $$
> \begin{aligned}
> \boldsymbol{A}_0^2
> &=\boldsymbol{G}_0^T(\boldsymbol{G}_0\boldsymbol{G}_0^T)\boldsymbol{G}_0\\
> &=\boldsymbol{G}_0^T\boldsymbol{A}_1\boldsymbol{G}_0\\
> &=\boldsymbol{G}_0^T\boldsymbol{G}_1^T\boldsymbol{G}_1\boldsymbol{G}_0\\
> &=(\boldsymbol{G}_1\boldsymbol{G}_0)^T(\boldsymbol{G}_1\boldsymbol{G}_0).
> \end{aligned}
> $$
>
> **3. Apply uniqueness.** Both $\boldsymbol{R}$ and $\boldsymbol{G}_1\boldsymbol{G}_0$ are upper triangular with positive diagonals. Uniqueness of the Cholesky factor gives $\boldsymbol{R}=\boldsymbol{G}_1\boldsymbol{G}_0$.
>
> *Note.* The sign convention matters. Without it, the two upper factors of the same Gram matrix can differ by row signs.

### (b) [10 bonus pts]

Show that the QR step and the two Cholesky steps give the same iterate:
$$
\boldsymbol{A}'=\boldsymbol{A}_2.
\tag{16}
$$

#### Solution to 4(b)

> **1. Recover the orthogonal factor.** By part (a),
> $$
> \begin{aligned}
> \boldsymbol{Q}
> &=\boldsymbol{A}_0\boldsymbol{R}^{-1}
> =\boldsymbol{G}_0^T\boldsymbol{G}_0(\boldsymbol{G}_1\boldsymbol{G}_0)^{-1}\\
> &=\boldsymbol{G}_0^T\boldsymbol{G}_0\boldsymbol{G}_0^{-1}\boldsymbol{G}_1^{-1}
> =\boldsymbol{G}_0^T\boldsymbol{G}_1^{-1}.
> \end{aligned}
> $$
>
> **2. Reverse the QR factors** as in [Lecture 13, §13.6](<../13. QR without Shifts.md#algorithm-basic-qr-without-shifts>):
> $$
> \begin{aligned}
> \boldsymbol{A}'
> &=\boldsymbol{R}\boldsymbol{Q}
> =\boldsymbol{G}_1(\boldsymbol{G}_0\boldsymbol{G}_0^T)\boldsymbol{G}_1^{-1}\\
> &=\boldsymbol{G}_1\boldsymbol{A}_1\boldsymbol{G}_1^{-1}\\
> &=\boldsymbol{G}_1(\boldsymbol{G}_1^T\boldsymbol{G}_1)\boldsymbol{G}_1^{-1}\\
> &=\boldsymbol{G}_1\boldsymbol{G}_1^T=\boldsymbol{A}_2.
> \end{aligned}
> $$

## 5 Sensitivity of Eigenvalues [20 bonus pts]

Suppose $\boldsymbol{A}\in\mathbb{C}^{m\times m}$ is diagonalizable, with $\boldsymbol{A}=\boldsymbol{V}\boldsymbol{\Lambda}\boldsymbol{V}^{-1}$. For the induced $p$-norm, let $\kappa_p(\boldsymbol{V})=\|\boldsymbol{V}\|_p\|\boldsymbol{V}^{-1}\|_p$. Prove that every eigenvalue $\mu$ of $\boldsymbol{A}+\boldsymbol{E}$ satisfies the Bauer–Fike bound
$$
\min_{\lambda\in\lambda(\boldsymbol{A})}|\mu-\lambda|
\le \kappa_p(\boldsymbol{V})\|\boldsymbol{E}\|_p.
\tag{17}
$$

### Solution to 5

> **1. Work in the eigenbasis.** If $\mu\in\lambda(\boldsymbol{A})$, the left side is zero. Otherwise $\boldsymbol{D}=\boldsymbol{\Lambda}-\mu\boldsymbol{I}$ is invertible. Using the diagonalization in [Lecture 13, §13.2](<../13. QR without Shifts.md#schur-and-eigenvalue-decompositions>), set $\boldsymbol{F}=\boldsymbol{D}^{-1}\boldsymbol{V}^{-1}\boldsymbol{E}\boldsymbol{V}$. Then
> $$
> \begin{aligned}
> \boldsymbol{A}+\boldsymbol{E}-\mu\boldsymbol{I}
> &=\boldsymbol{V}(\boldsymbol{D}+\boldsymbol{V}^{-1}\boldsymbol{E}\boldsymbol{V})\boldsymbol{V}^{-1}\\
> &=\boldsymbol{V}\boldsymbol{D}(\boldsymbol{I}+\boldsymbol{F})\boldsymbol{V}^{-1}.
> \end{aligned}
> $$
>
> **2. Use singularity.** The left side is singular because $\mu$ is a perturbed eigenvalue. The outer factors are invertible, so $(\boldsymbol{I}+\boldsymbol{F})\boldsymbol{x}=\boldsymbol{0}$ for some $\boldsymbol{x}\ne\boldsymbol{0}$. Thus
> $$
> \boldsymbol{F}\boldsymbol{x}=-\boldsymbol{x}
> \quad\Longrightarrow\quad
> 1=\frac{\|\boldsymbol{F}\boldsymbol{x}\|_p}{\|\boldsymbol{x}\|_p}
> \le \|\boldsymbol{F}\|_p.
> $$
>
> **3. Evaluate the diagonal norm.** Write $d=\min_i|\mu-\lambda_i|>0$. Each component of $\boldsymbol{D}^{-1}\boldsymbol{x}$ has magnitude at most $|x_i|/d$, and a coordinate vector at a minimizing index attains the bound. Hence for $1\le p\le\infty$,
> $$
> \|\boldsymbol{D}^{-1}\|_p
> =\max_i\frac{1}{|\lambda_i-\mu|}
> =\frac{1}{d}.
> $$
>
> **4. Bound the product.** Submultiplicativity gives
> $$
> \begin{aligned}
> 1&\le \|\boldsymbol{F}\|_p\\
> &\le \|\boldsymbol{D}^{-1}\|_p\|\boldsymbol{V}^{-1}\|_p
> \|\boldsymbol{E}\|_p\|\boldsymbol{V}\|_p\\
> &=\frac{\kappa_p(\boldsymbol{V})\|\boldsymbol{E}\|_p}{d}.
> \end{aligned}
> $$
> Multiplying by $d$ proves (17). For a normal matrix we can choose $\boldsymbol{V}$ unitary, so $\kappa_2(\boldsymbol{V})=1$ and the bound simplifies to $d\le\|\boldsymbol{E}\|_2$.
