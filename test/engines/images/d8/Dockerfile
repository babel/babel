# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# The `d8` shell of an old V8 release, from the official V8 builds.
#
#   docker build test/engines/images/d8 -t d8:9.7 --build-arg V8_VERSION=9.7.107 \
#     --build-arg SHA256_AMD64=<sha256 of v8-linux64-rel-9.7.107.zip>
#   docker run --rm -v "${PWD}:/w:ro" d8:9.7 /w/file.js
#
# V8 publishes linux64 builds of every 9.x release, but linux-arm64 builds
# only up to 9.3. SHA256_ARM64 is only needed to build for linux/arm64.

FROM alpine:3.22@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f AS download
ARG TARGETARCH
ARG V8_VERSION
ARG SHA256_AMD64
ARG SHA256_ARM64
RUN apk add --no-cache curl unzip
RUN case "${TARGETARCH}" in \
      amd64) platform=linux64 sha256="${SHA256_AMD64}" ;; \
      arm64) platform=linux-arm64 sha256="${SHA256_ARM64}" ;; \
      *) echo "Unsupported architecture: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
 && [ -n "${sha256}" ] \
 && curl -fsSLo /v8.zip "https://storage.googleapis.com/chromium-v8/official/canary/v8-${platform}-rel-${V8_VERSION}.zip" \
 && echo "${sha256}  /v8.zip" | sha256sum -c - \
 && unzip -q /v8.zip -d /v8

FROM debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e
ARG V8_VERSION
LABEL org.opencontainers.image.source="https://github.com/babel/babel" \
      org.opencontainers.image.description="V8 shell (d8) ${V8_VERSION}, used to test Babel's bugfix plugins" \
      org.opencontainers.image.licenses="BSD-3-Clause" \
      org.opencontainers.image.version="${V8_VERSION}"
COPY --from=download /v8 /opt/v8
USER 65534:65534
RUN /opt/v8/d8 -e 'print("ok")'
ENTRYPOINT ["/opt/v8/d8"]
