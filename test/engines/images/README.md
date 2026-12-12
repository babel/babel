# Old JavaScript engine images

Docker images of old JavaScript engines, to test that the bugfix plugins of
`@babel/preset-env` work around the engine bugs they target.

The `Engine images` workflow (`.github/workflows/engine-images.yml`) builds the
images listed in [`images.json`](./images.json) and publishes them to
`ghcr.io/babel/engine-<engine>:<tag>`. It runs on pushes to `main` that change
the images or the workflow (changes to the READMEs don't count), and can be run
by hand. The summary of each "Publish" job prints the `image:tag@sha256:…`
reference to pin the image by digest. Pull requests only build the images.

The first publish of a new engine creates its package as private: make it
public in the package settings, so that CI and contributors can pull it.

Each entry of `images.json` gives the engine (the directory of its Dockerfile),
the image tag, the platforms to build (each one is built on a native runner),
and the Docker build arguments. When updating a base image, use the digest of
the multi-platform index so each runner can select its architecture.

| Image                        | Engine                        | Platforms    | Bug                                    |
| ---------------------------- | ----------------------------- | ------------ | -------------------------------------- |
| `engine-jsc:safari-10.0`     | JavaScriptCore, Safari 10.0   | amd64, arm64 | [WebKit 171041][webkit-171041]         |
| `engine-jsc:safari-10.1`     | JavaScriptCore, Safari 10.1   | amd64, arm64 | [WebKit 166879][webkit-166879], 171041 |
| `engine-jsc:safari-12.0`     | JavaScriptCore, Safari 12.0   | amd64, arm64 | [WebKit 190756][webkit-190756]         |
| `engine-d8:9.0`              | V8 9.0.259                    | amd64, arm64 | [crbug v8/11558][v8-11558]             |
| `engine-d8:9.7`              | V8 9.7.107                    | amd64        | [crbug v8/12421][v8-12421]             |
| `engine-jsshell:firefox-124` | SpiderMonkey, Firefox 124.0.2 | amd64        | [Bugzilla 1887677][bz-1887677]         |

[webkit-166879]: https://webkit.org/b/166879
[webkit-171041]: https://webkit.org/b/171041
[webkit-190756]: https://webkit.org/b/190756
[v8-11558]: https://crbug.com/v8/11558
[v8-12421]: https://crbug.com/v8/12421
[bz-1887677]: https://bugzilla.mozilla.org/show_bug.cgi?id=1887677

All images run as UID and GID 65534 and provide `print`. Pass the path to a
mounted script that this user can read.

```sh
docker run --rm -v "${PWD}:/w:ro" ghcr.io/babel/engine-jsc:safari-10.1 /w/file.js
```

Docker Desktop runs the amd64-only images on arm64 Macs through emulation; pass
`--platform linux/amd64` to `docker run` for them.

## `jsc`: JavaScriptCore

The `jsc` shell of old Safari releases, built from the WebKit source with the C
loop interpreter (no JIT). It also has `load`, `readFile` and
`drainMicrotasks()`; pass `-m` to run a file as a module.
Each `WEBKIT_TAG` is checked against its full `WEBKIT_COMMIT` in `images.json`.

The shell is compiled on an Ubuntu release old enough to compile it, and then
copied to the Debian base image of the other engines. `BUILD_BASE` selects the
Ubuntu release: it names a stage of `jsc/Dockerfile` (`ubuntu-16.04` by
default), where the base images are pinned. Releases may need source fixes for
the compiler of their build image: add them to `jsc/build.sh`.

## `d8`: V8

The `d8` shell from the official V8 builds. V8 publishes linux-arm64 builds only
up to 9.3. The `SHA256_AMD64`/`SHA256_ARM64` arguments are the checksums of
`v8-linux64-rel-<version>.zip` and `v8-linux-arm64-rel-<version>.zip` from
`https://storage.googleapis.com/chromium-v8/official/canary/`.

## `jsshell`: SpiderMonkey

The SpiderMonkey shell (`js`) from the official Firefox builds, which exist for
linux-x86_64 only. `SHA256_AMD64` is the checksum of
`jsshell/jsshell-linux-x86_64.zip` in the `SHA256SUMS` file of the release.

## Building an image locally

```sh
docker build test/engines/images/jsc -t jsc:safari-10.1 \
  --build-arg WEBKIT_TAG=Safari-603.1.30 \
  --build-arg WEBKIT_COMMIT=b48d655b6c1bf68494b895560d037e6ea8c8e824
```
