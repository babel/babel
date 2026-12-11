#!/usr/bin/env bash

# Copied from https://github.com/facebook/create-react-app/blob/053f9774d3f592c17741d2a86de66a7ca58f90c0/tasks/local-registry.sh

custom_registry_url=http://localhost:4873
default_verdaccio_package=verdaccio@~6.1.2

function startLocalRegistry {
  bootLocalRegistry "$1"
  waitForLocalRegistry
}

function bootLocalRegistry {
  # Start local registry
  tmp_registry_log=`mktemp`
  echo "Registry output file: $tmp_registry_log"
  (cd && nohup npx $default_verdaccio_package -c $1 &>$tmp_registry_log &)
}

function waitForLocalRegistry {
  # Wait for Verdaccio to boot
  grep -q "http address" <(tail -n +1 -f $tmp_registry_log)

  # Set registry to local registry. pnpm doesn't read the NPM_CONFIG_* variables
  export NPM_CONFIG_REGISTRY="$custom_registry_url"
  export PNPM_CONFIG_REGISTRY="$custom_registry_url"
  export YARN_NPM_PUBLISH_REGISTRY="$custom_registry_url"
  export YARN_NPM_REGISTRY_SERVER="$custom_registry_url"
  export YARN_NPM_AUTH_IDENT="username:password"
  export YARN_UNSAFE_HTTP_WHITELIST="localhost"
}

function loginLocalRegistry {
  export YARN_NPM_AUTH_IDENT="username:password"
  # pnpm reads auth settings only from .npmrc files
  local_registry_npmrc=`mktemp`
  echo "//localhost:4873/:_auth=$(printf username:password | base64)" > "$local_registry_npmrc"
  export PNPM_CONFIG_USERCONFIG="$local_registry_npmrc"
}

function stopLocalRegistry {
  # Restore the original npm, pnpm and Yarn registry URLs and stop Verdaccio
  fuser -k 4873/tcp
  unset NPM_CONFIG_REGISTRY
  unset PNPM_CONFIG_REGISTRY
  unset PNPM_CONFIG_USERCONFIG
  unset YARN_NPM_PUBLISH_REGISTRY
  unset YARN_NPM_REGISTRY_SERVER
}
