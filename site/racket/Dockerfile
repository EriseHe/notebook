FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends racket ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN raco pkg install --auto --batch --installation --skip-installed plai-typed \
    && printf '#lang plai-typed\n(test (+ 2 3) 5)\n' >/tmp/smoke.rkt \
    && racket /tmp/smoke.rkt \
    && rm /tmp/smoke.rkt

ENV HOME=/tmp
WORKDIR /tmp
USER 65534:65534
