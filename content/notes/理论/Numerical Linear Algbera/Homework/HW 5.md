# Numerical Methods I, Homework 5

Schäfer, Fall 2026

Deadline: Nov. 23 Monday, 4:55 pm

## 1 Convergence of QR iteration [50 pts]

For $\boldsymbol{A}\in\mathbb{R}^{m\times m}$, take the bottom-right entry $\mu_k=A^{(k)}_{m,m}$ as the shift. The **single-shift QR iteration** starts with
$$
\boldsymbol{A}^{(0)}=\boldsymbol{A}
\tag{1}
$$
and factors the shifted matrix before reversing the factors:
$$
\boldsymbol{A}^{(k)}-\mu_k I=\boldsymbol{Q}_k\boldsymbol{R}_k,
\tag{2}
$$
$$
\boldsymbol{A}^{(k+1)}=\boldsymbol{R}_k\boldsymbol{Q}_k+\mu_k I.
\tag{3}
$$

### (a) [10 pts]

If the initial matrix is upper Hessenberg, prove that every iterate has the same zero pattern below the first subdiagonal.

#### Solution to 1(a)

> **1. Factor with adjacent rotations.** Suppose $A^{(k)}$ is upper Hessenberg. The shift changes only its diagonal. Let $G_i$ act from the left on rows $i,i+1$ to zero entry $(i+1,i)$. Then
> $$
> R_k=G_{m-1}\cdots G_1(A^{(k)}-\mu_k I),
> \qquad Q_k=G_1^T\cdots G_{m-1}^T.
> $$
> This uses the left-rotation convention in [Lecture 7, §7.3](<../7. Orthogonal Transformations and QR.md#givens-rotations>).
>
> **2. Track column $j$ of $Q_k$.** Write $E_j=\operatorname{span}\{e_1,\ldots,e_j\}$. For $j<m$, apply the factors of $Q_k$ to $e_j$ from right to left:
> $$
> \begin{aligned}
> G_i^T e_j&=e_j &&(i>j),\\
> G_j^T e_j&\in\operatorname{span}\{e_j,e_{j+1}\},\\
> G_i^T E_{j+1}&=E_{j+1} &&(i<j).
> \end{aligned}
> $$
> Thus $Q_ke_j\in E_{j+1}$.
>
> **3. Reverse the factors.** Upper triangularity gives $R_kE_{j+1}\subseteq E_{j+1}$. Hence
> $$
> A^{(k+1)}e_j=R_kQ_ke_j+\mu_ke_j\in E_{j+1}.
> $$
> Column $j$ is zero below row $j+1$. Induction from $A^{(0)}=A$ proves the claim. $\square$

### (b) [10 pts]

Account for both halves of a shifted QR step on an upper Hessenberg matrix and show that the total cost is $O(m^2)$.

#### Solution to 1(b)

> **1. Left rotations.** When $G_j$ acts on rows $j,j+1$, both rows are zero in columns $1,\ldots,j-1$. It updates $m-j+1$ pairs of entries.
>
> **2. Right rotations.** Apply $G_1^T,\ldots,G_{m-1}^T$ to $R_k$ in that order. Just before $G_j^T$, column $j$ is a combination of the first $j$ columns of $R_k$, and column $j+1$ is untouched. Both vanish below row $j+1$, so the rotation updates at most $j+1$ pairs.
>
> **3. Count the pairs.** Each pair costs a constant number of operations:
> $$
> \begin{aligned}
> N_{\mathrm{left}}&=\sum_{j=1}^{m-1}(m-j+1)=\frac{(m-1)(m+2)}{2},\\
> N_{\mathrm{right}}&=\sum_{j=1}^{m-1}(j+1)=\frac{(m-1)(m+2)}{2}.
> \end{aligned}
> $$
> Computing the rotations and shifting the diagonal cost another $O(m)$. The total is $O(m^2)$ because we apply the rotations directly, as in [Lecture 14, §14.4](<../14. Hessenberg QR and Bulge Chasing.md#qr-iteration-on-a-hessenberg-matrix>). $\square$

### (c) [10 pts]

After the first $m-2$ left rotations, write the trailing block as
$$
\begin{pmatrix}a&b\\ \varepsilon&0\end{pmatrix}.
\tag{4}
$$
Explain the zero in the corner and derive the next subdiagonal entry for $a^2+\varepsilon^2>0$:
$$
A^{(k+1)}_{m,m-1}=-\frac{\varepsilon^2 b}{a^2+\varepsilon^2}.
\tag{5}
$$

#### Solution to 1(c)

> **1. Identify the last row.** The shift sets $A^{(k)}_{m,m}-\mu_k=0$. None of $G_1,\ldots,G_{m-2}$ touches row $m$, so the corner stays zero and $\varepsilon=A^{(k)}_{m,m-1}$.
>
> **2. Apply the last left rotation.** Set $r=\sqrt{a^2+\varepsilon^2}$, $c=a/r$ and $s=\varepsilon/r$. On the last two rows, [Lecture 7, §7.3.1](<../7. Orthogonal Transformations and QR.md#the-two-dimensional-rotation>) gives
> $$
> \underbrace{\begin{pmatrix}c&s\\-s&c\end{pmatrix}}_{G}
> \begin{pmatrix}a&b\\\varepsilon&0\end{pmatrix}
> =
> \begin{pmatrix}r&cb\\0&-sb\end{pmatrix}.
> $$
> Thus $e_m^TR_k=-sb\,e_m^T$.
>
> **3. Apply the last right rotation.** Earlier right rotations leave this row unchanged. The last two entries become
> $$
> (0,-sb)G^T
> =(0,-sb)\begin{pmatrix}c&-s\\s&c\end{pmatrix}
> =(-s^2b,-scb).
> $$
> Adding $\mu_k I$ changes only the diagonal. Hence $A^{(k+1)}_{m,m-1}=-s^2b=-\varepsilon^2b/(a^2+\varepsilon^2)$. $\square$
>
> *Note.* If $r=0$, then $\varepsilon=0$ already. Deflate instead of dividing by zero.

### (d) [10 pts]

Assume the last subdiagonal entry tends to zero and $|a|\ge\alpha>0$ for all sufficiently large $k$. What local convergence rate follows from (5)?

#### Solution to 1(d)

> **1. Bound $b$ uniformly.** By [orthogonal similarity](<../15. Shifted QR Iteration.md#shifted-qr-iteration>),
> $$
> A^{(k+1)}=Q_k^TA^{(k)}Q_k,\qquad \|A^{(k)}\|_2=\|A\|_2.
> $$
> The shift satisfies $|\mu_k|=|e_m^TA^{(k)}e_m|\le\|A\|_2$. Since $b$ is an entry after orthogonal left rotations,
> $$
> |b|\le\|A^{(k)}-\mu_k I\|_2\le 2\|A\|_2.
> $$
>
> **2. Substitute in (5).** Write $e_k=|A^{(k)}_{m,m-1}|=|\varepsilon|$. Then
> $$
> e_{k+1}=\frac{|b|e_k^2}{a^2+e_k^2}
> \le\frac{2\|A\|_2}{\alpha^2}e_k^2.
> $$
> The last subdiagonal converges **at least quadratically**. This estimate is local; it does not guarantee convergence from every starting matrix. $\square$
>
> *Symmetric case.* If $A$ is symmetric, $A^{(k)}$ is symmetric tridiagonal. The shifted last column is $\varepsilon e_{m-1}$, so the first $m-2$ rotations give $|b|\le|\varepsilon|$. The same estimate now gives $e_{k+1}\le e_k^3/\alpha^2$. See [Lecture 16, §16.6](<../16. Shift Strategies, Symmetric QR, and SVD.md#local-convergence-rates-of-shifted-qr-iteration>).

### (e) [10 pts]

Find a matrix for which the bottom-right shift never leads to deflation.

#### Solution to 1(e)

> **1. Start with a tie.** For $t\in\{-1,1\}$, let
> $$
> A(t)=\begin{pmatrix}0&t\\t&0\end{pmatrix},\qquad A^{(0)}=A(1).
> $$
> The shift is $0$, equidistant from the eigenvalues $1$ and $-1$.
>
> **2. Compute a step.** With the rotation convention in (c),
> $$
> G=\begin{pmatrix}0&t\\-t&0\end{pmatrix},
> \qquad R=GA(t)=\begin{pmatrix}1&0\\0&-1\end{pmatrix}.
> $$
> Therefore $RQ=RG^T=A(-t)$. Every step flips the sign, so $A^{(k)}=A((-1)^k)$ and $|A^{(k)}_{2,1}|=1$. Here $a=0$ at every step, so (d) does not apply. $\square$
>
> *Sign convention.* [Lecture 16, §16.2](<../16. Shift Strategies, Symmetric QR, and SVD.md#selecting-shifts-and-the-symmetry-counterexample>) chooses $R=I$ and $Q=A(1)$ instead. The iterate then stays fixed. Both conventions fail to reduce the subdiagonal.

## 2 Deflation upon Convergence [20 pts]

Let $\boldsymbol{H}\in\mathbb{R}^{m\times m}$ be upper Hessenberg. Use an exact eigenvalue $\lambda$ as the shift:
$$
\boldsymbol{H}-\lambda I=\boldsymbol{U}_1\boldsymbol{R}_1,
\tag{6}
$$
$$
\boldsymbol{H}_1=\boldsymbol{R}_1\boldsymbol{U}_1+\lambda I.
\tag{7}
$$

### (a) [10 pts]

Assume $H$ is **unreduced**, i.e., $H_{i+1,i}\ne0$ for every $1\le i<m$. Show that a single step gives
$$
H_1(m,:)=\lambda e_m^T.
\tag{8}
$$

#### Solution to 2(a)

> **1. Prove independence of the first $m-1$ columns.** Set $B=H-\lambda I$. Removing row $1$ and column $m$ leaves an upper triangular matrix whose diagonal consists of the original subdiagonal entries:
> $$
> \det B[2:m,\,1:m-1]=\prod_{i=1}^{m-1}H_{i+1,i}\ne0.
> $$
> Thus $B[:,1:m-1]$ has rank $m-1$.
>
> **2. Locate the zero in $R_1$.** Multiplication by $U_1^*$ preserves rank. Since $R_1=U_1^*B$ is upper triangular,
> $$
> R_1[:,1:m-1]=\begin{pmatrix}\widehat R\\0\end{pmatrix},
> \qquad \det\widehat R\ne0.
> $$
> But $\lambda$ is an eigenvalue, so
> $$
> 0=\det B=\det(U_1)\det(\widehat R)(R_1)_{mm}.
> $$
> Only the last factor can vanish. Hence $(R_1)_{mm}=0$ and the entire last row of $R_1$ is zero.
>
> **3. Restore the shift.** Now
> $$
> e_m^TH_1=(e_m^TR_1)U_1+\lambda e_m^T=\lambda e_m^T.
> $$
> This is the exact-shift argument in [Lecture 15, §15.4](<../15. Shifted QR Iteration.md#choosing-a-shift-and-deflation>). $\square$
>
> *Note.* A real Hessenberg matrix can have a nonreal eigenvalue. For such a shift, use unitary QR with $U_1^*$; for a real shift, $U_1^*=U_1^T$.

### (b) [10 pts]

Why does (8) let us reduce the size of the remaining eigenvalue problem?

#### Solution to 2(b)

> **1. Split off the eigenvalue.** Since $H_1=U_1^*HU_1$, the two matrices have the same characteristic polynomial. By (8),
> $$
> H_1=\begin{pmatrix}\widehat H&w\\0&\lambda\end{pmatrix},
> \qquad
> \det(zI-H_1)=(z-\lambda)\det(zI-\widehat H).
> $$
>
> **2. Continue on the smaller block.** Keep $\lambda$ and apply QR to $\widehat H$ of size $m-1$. The column $w$ need not vanish. In floating-point arithmetic, [practical deflation](<../15. Shifted QR Iteration.md#a-practical-qr-iteration>) sets a negligible last subdiagonal entry to zero before splitting the matrix. $\square$

## 3 An implicit QR Factorization [15 bonus pts]

Restart the indexing with $H_1=H$. For $k\ge1$, let
$$
H_k-\mu_k I=U_kR_k,\qquad H_{k+1}=R_kU_k+\mu_k I.
\tag{9}
$$
Prove the product identity
$$
(U_1\cdots U_j)(R_j\cdots R_1)
=(H-\mu_j I)\cdots(H-\mu_1 I).
\tag{10}
$$
Explain why it gives a QR factorization of the matrix polynomial
$$
p_j(H)=(H-\mu_j I)\cdots(H-\mu_1 I).
\tag{11}
$$

#### Solution to 3

> **1. Move $H_k$ across $U_k$.** Multiplying the first relation in (9) by $U_k$ on the right gives
> $$
> (H_k-\mu_k I)U_k=U_kR_kU_k=U_k(H_{k+1}-\mu_k I).
> $$
> Cancel the shift to obtain $H_kU_k=U_kH_{k+1}$.
>
> **2. Accumulate the orthogonal factors.** Define $V_0=I$ and $V_k=U_1\cdots U_k$. Starting from $HV_0=V_0H_1$, induction gives
> $$
> HV_k=(HV_{k-1})U_k=V_{k-1}H_kU_k=V_kH_{k+1}.
> $$
> In particular, $V_{j-1}(H_j-\mu_j I)=(H-\mu_j I)V_{j-1}$.
>
> **3. Accumulate the triangular factors in reverse order.** For $j=1$, $V_1R_1=H-\mu_1 I$. For $j\ge2$,
> $$
> \begin{aligned}
> V_jR_j\cdots R_1
> &=V_{j-1}(U_jR_j)R_{j-1}\cdots R_1\\
> &=V_{j-1}(H_j-\mu_j I)R_{j-1}\cdots R_1\\
> &=(H-\mu_j I)V_{j-1}R_{j-1}\cdots R_1\\
> &=(H-\mu_j I)\cdots(H-\mu_1 I).
> \end{aligned}
> $$
> The last equality uses the induction hypothesis at $j-1$. Since $V_j$ is orthogonal (unitary for complex shifts) and $R_j\cdots R_1$ is upper triangular, these are QR factors of $p_j(H)$. No inverse of a shifted matrix is needed. See [Lecture 15, §15.6](<../15. Shifted QR Iteration.md#relation-to-shifted-orthogonal-and-inverse-iteration>). $\square$
