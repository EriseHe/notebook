#!/bin/sh
set -eu
export PATH=/bin HOME=/work LC_ALL=C PLTCOLLECTS=/racket/collects:
racket=/racket/bin/racket
bb=/bin/busybox
plai=/racket/collects/plai-typed

$bb mount -t proc -o nosuid,nodev,noexec proc /proc
$bb mount -t tmpfs -o size=8m,nosuid,nodev,noexec,mode=1777 tmpfs /work
cd /work

if [ ! -f /compiler-ready ] && [ -f "$plai/main.rkt" ]; then
  if ! "$racket" -e '(require compiler/cm) (managed-compile-zo "/racket/collects/plai-typed/main.rkt") (managed-compile-zo "/racket/collects/plai-typed/untyped.rkt")' 2>/output/compiler-error; then
    printf 'NOTEBOOK_COMPILER_ERROR\n'
    $bb base64 -w 0 /output/compiler-error
    printf '\n'
    exec $bb sleep 3600
  fi
  for file in "$plai"/compiled/*.zo "$plai"/private/compiled/*.zo; do
    [ -f "$file" ] || continue
    printf 'NOTEBOOK_CACHE=%s\n' "${file#"$plai"/}"
    $bb base64 -w 0 "$file"
    printf '\n'
  done
fi

printf 'NOTEBOOK_READY\n'
status=0
(
  ulimit -f 130
  ulimit -n 64
  ulimit -u 32
  exec $bb su -p -s /bin/sh -c 'exec /racket/bin/racket /program.rkt' nobody
) </dev/null >/output/stdout 2>/output/stderr || status=$?
printf 'NOTEBOOK_EXIT=%s\n' "$status"
$bb base64 -w 0 /output/stdout
printf '\n'
$bb base64 -w 0 /output/stderr
printf '\nNOTEBOOK_END\n'
exec $bb sleep 3600
