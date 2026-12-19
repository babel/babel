#!/usr/bin/env bash

#==============================================================================#
#                                  SETUP                                       #
#==============================================================================#

# Start in scripts/integration-tests/ even if run from root directory
cd "$(dirname "$0")" || exit

dir="$PWD"

source utils/local-registry.sh
source utils/cleanup.sh

# Echo every command being executed
set -x

#==============================================================================#
#                                   TEST                                       #
#==============================================================================#

startLocalRegistry "$PWD"/verdaccio-config.yml

# Create and build a new angular project
mkdir tmp && cd tmp
npx -p @angular/cli ng new --defaults ngx --package-manager yarn --skip-git --skip-install
cd ngx
node "$dir"/utils/bump-babel-dependencies.js resolutions
# Disable yarn minimal age gate because npx will fetch the latest version of Angular CLI
echo "npmMinimalAgeGate: 0" >> .yarnrc.yml
# The project is inside the Babel repository, so it would inherit its pnpm linker
echo "nodeLinker: node-modules" >> .yarnrc.yml
touch yarn.lock
yarn set version stable
export YARN_ENABLE_IMMUTABLE_INSTALLS=false
# Yarn only prunes unused packages from a cache inside the project, so move the
# CI-cached global cache into the project while the test runs.
globalCacheFolder="$(yarn config get cacheFolder)"
yarn config set enableGlobalCache false
yarn config set enableMirror false
mkdir -p .yarn
if [ -d "$globalCacheFolder" ]; then
  mv "$globalCacheFolder" .yarn/cache
fi
yarn install
# Install browser-playwright for ChromiumHeadless testing
yarn add playwright @vitest/browser-playwright --dev
yarn playwright install --with-deps
# Angular CLI uses oxc linker by default. This ensures that Babel is used for the build
export NG_BUILD_BABEL_LINKER=1
yarn run build
yarn run ng test --watch=false --browsers ChromiumHeadless

rm -rf "$globalCacheFolder"
mkdir -p "$(dirname "$globalCacheFolder")"
mv .yarn/cache "$globalCacheFolder"

cleanup
