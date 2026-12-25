# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# The SpiderMonkey shell (`js`) of an old Firefox release, from the official
# Firefox builds.
#
#   docker build test/engines/images/jsshell -t jsshell:firefox-124 \
#     --build-arg FIREFOX_VERSION=124.0.2 --build-arg SHA256_AMD64=<sha256>
#   docker run --rm -v "${PWD}:/w:ro" jsshell:firefox-124 /w/file.js
#
# SHA256_AMD64 is the checksum of jsshell/jsshell-linux-x86_64.zip in the
# SHA256SUMS file of the release. Mozilla publishes jsshell for linux-x86_64
# only.

FROM alpine:3.22@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f AS download
ARG TARGETARCH
ARG FIREFOX_VERSION
ARG SHA256_AMD64
RUN [ "${TARGETARCH}" = amd64 ] || { echo "jsshell is only built for linux/amd64" >&2; exit 1; }
RUN apk add --no-cache curl unzip
RUN [ -n "${SHA256_AMD64}" ] \
 && curl -fsSLo /jsshell.zip "https://archive.mozilla.org/pub/firefox/releases/${FIREFOX_VERSION}/jsshell/jsshell-linux-x86_64.zip" \
 && echo "${SHA256_AMD64}  /jsshell.zip" | sha256sum -c - \
 && unzip -q /jsshell.zip -d /jsshell

FROM debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e
ARG FIREFOX_VERSION
LABEL org.opencontainers.image.source="https://github.com/babel/babel" \
      org.opencontainers.image.description="SpiderMonkey shell (js) of Firefox ${FIREFOX_VERSION}, used to test Babel's bugfix plugins" \
      org.opencontainers.image.licenses="MPL-2.0" \
      org.opencontainers.image.version="${FIREFOX_VERSION}"
COPY --from=download /jsshell /opt/jsshell
# js loads the NSPR libraries next to it, but has no rpath to find them.
ENV LD_LIBRARY_PATH=/opt/jsshell
USER 65534:65534
RUN /opt/jsshell/js -e 'print("ok")'
ENTRYPOINT ["/opt/jsshell/js"]
