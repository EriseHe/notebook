# Numerical Methods I, Homework 6

Schäfer, Fall 2026

Deadline: Dec. 07 Monday, 4:55 pm

## 1 Convergence of Lanczos iteration [60 pts]

Let $\boldsymbol{A}=\boldsymbol{A}^T\in\mathbb{R}^{m\times m}$ have eigenvalues $\lambda_1\geq\lambda_2\geq\cdots\geq\lambda_m$. Start Lanczos with a unit vector $\boldsymbol{q}_1$. In exact arithmetic, whenever the first $k$ Lanczos vectors exist, the columns of $\boldsymbol{Q}_k$ form an orthonormal basis of
$$
\mathcal K_k=\operatorname{span}\{\boldsymbol{q}_1,\boldsymbol{A}\boldsymbol{q}_1,\ldots,\boldsymbol{A}^{k-1}\boldsymbol{q}_1\}.
$$
The symmetric tridiagonal matrix is
$$
\boldsymbol{T}_k=\boldsymbol{Q}_k^T\boldsymbol{A}\boldsymbol{Q}_k.
\tag{1}
$$
Its largest eigenvalue, the largest Ritz value at step $k$, is
$$
\mu_k=\max_{\boldsymbol{y}\ne\boldsymbol{0}}
\frac{\boldsymbol{y}^T\boldsymbol{T}_k\boldsymbol{y}}{\boldsymbol{y}^T\boldsymbol{y}}.
\tag{2}
$$
By the Rayleigh quotient characterization in Problem 3,
$$
\mu_k\leq\lambda_1.
\tag{3}
$$

Use $T_j(x)$ for the Chebyshev **polynomial** of the first kind, reserving $\boldsymbol{T}_k$ for the Lanczos **matrix**. The identities we need are
$$
T_j(\cos\theta)=\cos(j\theta),
\tag{4}
$$
$$
T_j(\cosh s)=\cosh(js).
\tag{5}
$$
For $\lambda_2>\lambda_m$, define
$$
h(x)=-1+2\frac{x-\lambda_m}{\lambda_2-\lambda_m},
\qquad p_k(x)=T_{k-1}\bigl(h(x)\bigr).
\tag{6}
$$
The idea is to keep $|p_k|$ small on $[\lambda_m,\lambda_2]$ while amplifying the $\lambda_1$ component when $\lambda_1>\lambda_2$.

### (a) [10 pts]

For a real polynomial $p$ of degree at most $k-1$ with $p(\boldsymbol{A})\boldsymbol{q}_1\ne\boldsymbol{0}$, show that
$$
\mu_k\geq
\frac{\boldsymbol{q}_1^T p(\boldsymbol{A})\boldsymbol{A} p(\boldsymbol{A})\boldsymbol{q}_1}
{\boldsymbol{q}_1^T p(\boldsymbol{A})^2\boldsymbol{q}_1}.
\tag{7}
$$

#### Solution to 1(a)

> **1. Restrict the Rayleigh quotient to the Krylov subspace.** Set $\boldsymbol{x}=\boldsymbol{Q}_k\boldsymbol{y}$. Since $\boldsymbol{Q}_k^T\boldsymbol{Q}_k=\boldsymbol{I}_k$, this preserves the norm. By [Lecture 19 §19.5.1](<../19. Arnoldi Optimality, Lanczos Iteration, and the Rayleigh-Ritz Method.md#courantfischer-characterization-of-the-largest-ritz-value>),
> $$
> \mu_k=\max_{\boldsymbol{x}\in\mathcal K_k\setminus\{\boldsymbol{0}\}}
> R_{\boldsymbol{A}}(\boldsymbol{x}),
> \qquad R_{\boldsymbol{A}}(\boldsymbol{x})=
> \frac{\boldsymbol{x}^T\boldsymbol{A}\boldsymbol{x}}{\boldsymbol{x}^T\boldsymbol{x}}.
> $$
>
> **2. Choose a test vector.** For $p(x)=\sum_{j=0}^{k-1}a_jx^j$,
> $$
> \boldsymbol{v}=p(\boldsymbol{A})\boldsymbol{q}_1
> =\sum_{j=0}^{k-1}a_j\boldsymbol{A}^j\boldsymbol{q}_1\in\mathcal K_k.
> $$
> Thus $\mu_k\geq R_{\boldsymbol{A}}(\boldsymbol{v})$. Substituting $\boldsymbol{v}$ gives (7) because $p(\boldsymbol{A})^T=p(\boldsymbol{A})$.

### (b) [10 pts]

Let $\boldsymbol{A}\boldsymbol{z}_i=\lambda_i\boldsymbol{z}_i$ with $\boldsymbol{z}_i^T\boldsymbol{z}_j=\delta_{ij}$. Write
$$
\boldsymbol{q}_1=\sum_{i=1}^m y_i\boldsymbol{z}_i,\qquad y_i=\boldsymbol{z}_i^T\boldsymbol{q}_1.
\tag{8}
$$
Show that the quotient in (7) is a weighted average of the eigenvalues:
$$
R_{\boldsymbol{A}}\bigl(p(\boldsymbol{A})\boldsymbol{q}_1\bigr)
=\frac{\sum_{i=1}^m y_i^2p(\lambda_i)^2\lambda_i}
{\sum_{i=1}^m y_i^2p(\lambda_i)^2}.
\tag{9}
$$

#### Solution to 1(b)

> **1. Apply the polynomial in the eigenbasis.** Since $\boldsymbol{A}^j\boldsymbol{z}_i=\lambda_i^j\boldsymbol{z}_i$,
> $$
> p(\boldsymbol{A})\boldsymbol{z}_i=p(\lambda_i)\boldsymbol{z}_i,
> \qquad
> \boldsymbol{v}=p(\boldsymbol{A})\boldsymbol{q}_1=\sum_{i=1}^m y_ip(\lambda_i)\boldsymbol{z}_i.
> $$
>
> **2. Cancel the cross terms.** Orthonormality gives
> $$
> \begin{aligned}
> \boldsymbol{v}^T\boldsymbol{A}\boldsymbol{v}
> &=\sum_{i,j=1}^m y_i y_j p(\lambda_i)p(\lambda_j)\lambda_j\delta_{ij}
> =\sum_{i=1}^m y_i^2p(\lambda_i)^2\lambda_i,\\
> \boldsymbol{v}^T\boldsymbol{v}
> &=\sum_{i=1}^m y_i^2p(\lambda_i)^2>0.
> \end{aligned}
> $$
> Divide the two identities to obtain (9).

### (c) [10 pts]

Prove that $|p_k(\lambda_i)|\leq 1$ for every $i=2,\ldots,m$.

#### Solution to 1(c)

> **1. Map the interval.** The affine function $h$ is increasing, with $h(\lambda_m)=-1$ and $h(\lambda_2)=1$. Hence $h(\lambda_i)\in[-1,1]$ for $i\geq 2$.
>
> **2. Use the cosine identity.** Choose $\theta_i\in[0,\pi]$ such that $h(\lambda_i)=\cos\theta_i$. By (4),
> $$
> |p_k(\lambda_i)|=|T_{k-1}(\cos\theta_i)|
> =|\cos((k-1)\theta_i)|\leq 1.
> $$

### (d) [10 pts]

For the relative spectral gap $\rho=(\lambda_1-\lambda_2)/(\lambda_2-\lambda_m)$, establish the growth bound
$$
p_k(\lambda_1)\in O\!\left(\bigl[2(1+2\rho)\bigr]^{k-1}\right)
\qquad\text{as }\rho\to\infty.
\tag{10}
$$

#### Solution to 1(d)

> **1. Evaluate the mapped argument.** Here $t=h(\lambda_1)=1+2\rho\geq 1$. Write $t=\cosh s$ with $s\geq0$. Solving $e^{2s}-2te^s+1=0$ gives
> $$
> z=e^s=t+\sqrt{t^2-1},\qquad z^{-1}=t-\sqrt{t^2-1}.
> $$
>
> **2. Bound the larger root.** By (5),
> $$
> p_k(\lambda_1)=\cosh((k-1)s)=\frac{z^{k-1}+z^{-(k-1)}}{2}.
> $$
> Since $1\leq z\leq 2t$, we get $1\leq p_k(\lambda_1)\leq z^{k-1}\leq [2(1+2\rho)]^{k-1}$, proving (10).

### (e) [10 pts]

Assume $y_1=\boldsymbol{q}_1^T\boldsymbol{z}_1=\cos\phi_1\ne0$. Derive the Kaniel–Paige bound
$$
\lambda_1-(\lambda_1-\lambda_m)\frac{\tan^2\phi_1}{p_k(\lambda_1)^2}
\leq\mu_k\leq\lambda_1.
\tag{11}
$$

#### Solution to 1(e)

> **1. Subtract the weighted average from $\lambda_1$.** Set $w_i=y_i^2p_k(\lambda_i)^2$. By (d), $w_1>0$. Applying (7) and (9) with $p=p_k$ gives
> $$
> \begin{aligned}
> 0\leq\lambda_1-\mu_k
> &\leq\lambda_1-\frac{\sum_{i=1}^m w_i\lambda_i}{\sum_{i=1}^m w_i}\\
> &=\frac{\sum_{i=2}^m w_i(\lambda_1-\lambda_i)}{\sum_{i=1}^m w_i}.
> \end{aligned}
> $$
> The $i=1$ term vanishes in the numerator.
>
> **2. Bound the numerator above and the denominator below.** For $i\geq2$, part (c) gives $w_i\leq y_i^2$, and $\lambda_1-\lambda_i\leq\lambda_1-\lambda_m$. Keep just $w_1$ in the denominator:
> $$
> \lambda_1-\mu_k\leq
> (\lambda_1-\lambda_m)\frac{\sum_{i=2}^m y_i^2}{y_1^2p_k(\lambda_1)^2}.
> $$
>
> **3. Recover the angle.** Since $\sum_i y_i^2=\|\boldsymbol{q}_1\|_2^2=1$,
> $$
> \frac{\sum_{i=2}^m y_i^2}{y_1^2}
> =\frac{1-\cos^2\phi_1}{\cos^2\phi_1}=\tan^2\phi_1.
> $$
> This proves (11). See [Lecture 19 §19.5.2](<../19. Arnoldi Optimality, Lanczos Iteration, and the Rayleigh-Ritz Method.md#the-kanielpaige-convergence-bound-via-chebyshev-polynomials>).

### (f) [10 pts]

Suppose $\lambda_1-\lambda_2=(\lambda_2-\lambda_m)/2$. Find the base $z$ in
$$
p_k(\lambda_1)\approx\frac{z^{k-1}}{2}
\tag{12}
$$
and use (11) to estimate the number of Lanczos steps for machine accuracy $u$.

#### Solution to 1(f)

> **1. Use the exact formula from (d).** Now $\rho=1/2$ and $t=2$, so $z=2+\sqrt 3$ and $z^{-1}=2-\sqrt 3$. Thus
> $$
> p_k(\lambda_1)=\frac{z^{k-1}}{2}\bigl(1+z^{-2(k-1)}\bigr)
> \sim\frac{(2+\sqrt 3)^{k-1}}2.
> $$
>
> **2. Bound the error.** The denominator in (11) calls for a **lower** bound on $p_k(\lambda_1)$, which the big-$O$ bound in (10) alone cannot provide. Since $p_k(\lambda_1)\geq z^{k-1}/2$,
> $$
> 0\leq\lambda_1-\mu_k\leq C z^{-2(k-1)},
> \qquad C=4(\lambda_1-\lambda_m)\tan^2\phi_1.
> $$
>
> **3. Solve for $k$.** For an absolute tolerance $\tau>0$, it suffices that $z^{2(k-1)}\geq C/\tau$. A sufficient step count is
> $$
> k_{\mathrm{suff}}=1+
> \left\lceil\frac{\log\!\bigl(\max\{1,C/\tau\}\bigr)}
> {2\log(2+\sqrt 3)}\right\rceil.
> $$
> Use $\tau=u$ for absolute accuracy or $\tau=u|\lambda_1|$ for relative accuracy when $\lambda_1\ne0$. For example, if $(\lambda_1-\lambda_m)\tan^2\phi_1=1$ and $\tau=2^{-53}$, this gives $k_{\mathrm{suff}}=16$.
>
> *Note.* This is an exact-arithmetic estimate, not a guaranteed floating-point stopping time. The gap ratio alone does not determine the step count.

## 3 Nested Approximation [20 bonus pts]

Let $\boldsymbol{A}$ be real symmetric and $\boldsymbol{Q}\in\mathbb R^{m\times m}$ orthogonal. Take $\boldsymbol{Q}_k$ to be the first $k$ columns of $\boldsymbol{Q}$ and set
$$
\overline{\mu}_k=\lambda_{\max}(\boldsymbol{Q}_k^T\boldsymbol{A}\boldsymbol{Q}_k),
\tag{13}
$$
$$
\underline{\mu}_k=\lambda_{\min}(\boldsymbol{Q}_k^T\boldsymbol{A}\boldsymbol{Q}_k).
\tag{14}
$$
Show that the two extremal Ritz values approach the ends of the spectrum monotonically:
$$
\overline{\mu}_1\leq\overline{\mu}_2\leq\cdots\leq\overline{\mu}_m=\lambda_{\max}(\boldsymbol{A}),
\tag{15}
$$
$$
\underline{\mu}_1\geq\underline{\mu}_2\geq\cdots\geq\underline{\mu}_m=\lambda_{\min}(\boldsymbol{A}).
\tag{16}
$$

### Solution to 3

> **1. Express both extrema on the same subspace.** Write $S_k=\operatorname{range}(\boldsymbol{Q}_k)$. As in 1(a), $\boldsymbol{x}=\boldsymbol{Q}_k\boldsymbol{y}$ preserves norms, so Courant–Fischer gives
> $$
> \overline{\mu}_k=\max_{\boldsymbol{x}\in S_k\setminus\{\boldsymbol{0}\}}R_{\boldsymbol{A}}(\boldsymbol{x}),
> \qquad
> \underline{\mu}_k=\min_{\boldsymbol{x}\in S_k\setminus\{\boldsymbol{0}\}}R_{\boldsymbol{A}}(\boldsymbol{x}).
> $$
>
> **2. Enlarge the feasible set.** Since $S_k\subseteq S_{k+1}$, every vector tested at step $k$ is still available at step $k+1$. The maximum cannot decrease, and the minimum cannot increase.
>
> **3. Take $k=m$.** Orthogonality of $\boldsymbol{Q}$ gives $S_m=\mathbb R^m$. The unrestricted extrema of $R_{\boldsymbol{A}}$ are $\lambda_{\max}(\boldsymbol{A})$ and $\lambda_{\min}(\boldsymbol{A})$, proving (15)–(16).

## 4 Early Termination [20 bonus pts]

For real symmetric $\boldsymbol{A}$ and a unit starting vector $\boldsymbol{q}_1$, let $K=\dim\mathcal K_m$, where
$$
\mathcal K_m=\operatorname{span}\{\boldsymbol{q}_1,\boldsymbol{A}\boldsymbol{q}_1,\ldots,\boldsymbol{A}^{m-1}\boldsymbol{q}_1\}.
\tag{17}
$$
Show that, in exact arithmetic, the first zero Lanczos coefficient $\beta_k$ with $k\geq1$ occurs no later than step $K$.

### Solution to 4

> **1. Show that $\mathcal K_m$ is invariant under $\boldsymbol{A}$.** Multiplying the generators in (17) by $\boldsymbol{A}$ leaves only $\boldsymbol{A}^m\boldsymbol{q}_1$ to check. For $\chi_{\boldsymbol{A}}(x)=x^m+\sum_{i=0}^{m-1}c_i x^i$, Cayley–Hamilton gives
> $$
> \boldsymbol{A}^m\boldsymbol{q}_1=-\sum_{i=0}^{m-1}c_i\boldsymbol{A}^i\boldsymbol{q}_1\in\mathcal K_m.
> $$
> Thus $\boldsymbol{A}\mathcal K_m\subseteq\mathcal K_m$ by [Lecture 18 §18.3](<../18. Krylov QR Factorization, Matrix Polynomials, and Arnoldi Optimality.md#matrix-polynomials-and-the-cayleyhamilton-theorem>).
>
> **2. Assume $\beta_1,\ldots,\beta_K$ are all nonzero.** With $\boldsymbol{q}_0=\boldsymbol{0}$ and $\beta_0=0$, the three-term recurrence is
> $$
> \begin{aligned}
> \alpha_j&=\boldsymbol{q}_j^T\boldsymbol{A}\boldsymbol{q}_j,\\
> \boldsymbol{r}_j&=\boldsymbol{A}\boldsymbol{q}_j-\alpha_j\boldsymbol{q}_j-\beta_{j-1}\boldsymbol{q}_{j-1},\\
> \beta_j&=\|\boldsymbol{r}_j\|_2,\qquad
> \boldsymbol{q}_{j+1}=\boldsymbol{r}_j/\beta_j.
> \end{aligned}
> $$
> Invariance implies by induction that all $\boldsymbol{q}_1,\ldots,\boldsymbol{q}_{K+1}$ lie in $\mathcal K_m$.
>
> **3. Check orthogonality.** Assume $\boldsymbol{q}_1,\ldots,\boldsymbol{q}_j$ are orthonormal. For $i\leq j-2$, symmetry and the earlier recurrence give
> $$
> \boldsymbol{q}_i^T\boldsymbol{A}\boldsymbol{q}_j
> =(\boldsymbol{A}\boldsymbol{q}_i)^T\boldsymbol{q}_j=0,
> $$
> since $\boldsymbol{A}\boldsymbol{q}_i$ lies in the span of the first $i+1$ vectors. The remaining projections are $\boldsymbol{q}_j^T\boldsymbol{A}\boldsymbol{q}_j=\alpha_j$ and, for $j\geq2$, $\boldsymbol{q}_{j-1}^T\boldsymbol{A}\boldsymbol{q}_j=\beta_{j-1}$. Subtracting them makes $\boldsymbol{r}_j$ orthogonal to every preceding vector, so normalization extends the orthonormal set. See [Lecture 19 §19.4.1](<../19. Arnoldi Optimality, Lanczos Iteration, and the Rayleigh-Ritz Method.md#symmetry-simplifies-arnoldi-to-a-three-term-recurrence>).
>
> **4. Count dimensions.** We have obtained $K+1$ orthonormal vectors in a $K$-dimensional space:
> $$
> K+1=\operatorname{rank}(\boldsymbol{Q}_{K+1})\leq\dim\mathcal K_m=K.
> $$
> This contradiction forces $\beta_k=0$ for some $1\leq k\leq K$.
