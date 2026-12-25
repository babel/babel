# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# The `jsc` shell of an old Safari release, built from the WebKit source.
#
#   docker build test/engines/images/jsc -t jsc:safari-10.1 \
#     --build-arg WEBKIT_TAG=Safari-603.1.30 \
#     --build-arg WEBKIT_COMMIT=b48d655b6c1bf68494b895560d037e6ea8c8e824
#   docker run --rm -v "${PWD}:/w:ro" jsc:safari-10.1 /w/file.js
#
# BUILD_BASE must be old enough to compile the release: newer compilers reject
# the old WebKit sources. See build.sh for the per-release source fixes.

ARG BUILD_BASE=ubuntu-16.04

FROM ubuntu:16.04@sha256:1f1a2d56de1d604801a9671f301190704c25d604a416f59e03c04f5c6ffee0d6 AS ubuntu-16.04
FROM ubuntu:18.04@sha256:152dc042452c496007f07ca9127571cb9c29697f42acbfad72324b2bb2e43c98 AS ubuntu-18.04

# Fetch the sources with a recent git (sparse checkout, partial clone), since
# the git of old base images can't do either.
FROM alpine:3.22@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f AS source
RUN apk add --no-cache git
ARG WEBKIT_TAG
ARG WEBKIT_COMMIT
RUN : "${WEBKIT_COMMIT:?WEBKIT_COMMIT is required}" \
 && git clone --quiet --depth 1 --branch "${WEBKIT_TAG}" --filter=blob:none \
      --sparse https://github.com/WebKit/WebKit.git /webkit \
 && commit="$(git -C /webkit rev-parse HEAD)" \
 && if [ "${commit}" != "${WEBKIT_COMMIT}" ]; then \
      echo "${WEBKIT_TAG} is ${commit}, expected ${WEBKIT_COMMIT}" >&2; exit 1; \
    fi \
 && git -C /webkit sparse-checkout set \
      Source/JavaScriptCore Source/WTF Source/bmalloc Source/cmake \
      Source/ThirdParty/gtest Tools/Scripts \
 && rm -rf /webkit/.git

FROM ${BUILD_BASE} AS build
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      bison cmake flex g++ gperf libicu-dev ninja-build perl python ruby \
 && rm -rf /var/lib/apt/lists/*
COPY --from=source /webkit /webkit
COPY build.sh /build.sh
ARG WEBKIT_TAG
RUN sh /build.sh

# Same base image as the other engines.
FROM debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e
ARG WEBKIT_TAG
LABEL org.opencontainers.image.source="https://github.com/babel/babel" \
      org.opencontainers.image.description="JavaScriptCore shell (jsc) built from WebKit ${WEBKIT_TAG}, used to test Babel's bugfix plugins" \
      org.opencontainers.image.licenses="LGPL-2.1-only AND BSD-2-Clause" \
      org.opencontainers.image.version="${WEBKIT_TAG}"
COPY --from=build /out/ /usr/local/
RUN ldconfig
USER 65534:65534
RUN jsc -e 'print("ok")'
ENTRYPOINT ["jsc"]
