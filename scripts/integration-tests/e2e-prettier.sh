#!/usr/bin/env bash

#==============================================================================#
#                                  SETUP                                       #
#==============================================================================#

# Start in scripts/integration-tests/ even if run from root directory
cd "$(dirname "$0")" || exit
root="$PWD"

source utils/local-registry.sh
source utils/cleanup.sh

# Echo every command being executed
set -x

# Clone prettier
git clone --depth=1 https://github.com/prettier/prettier /tmp/prettier
cd /tmp/prettier || exit

# Update @babel/* dependencies
node "$root/utils/bump-babel-dependencies.js"

#==============================================================================#
#                                 ENVIRONMENT                                  #
#==============================================================================#
node -v
yarn --version

#==============================================================================#
#                                   TEST                                       #
#==============================================================================#

startLocalRegistry "$root"/verdaccio-config.yml
yarn install --no-immutable
yarn info

# Test typings for @babel/parser
yarn lint:typecheck

# https://github.com/babel/babel/pull/14892#issuecomment-1233180626
echo "export default () => () => {}" > src/main/create-print-pre-check-function.js

# https://github.com/babel/babel/pull/18989
# Temporarily ignore InferNotAllowed until Prettier adds it to allowedReasonCodesArray
perl -0pi -e 's/const allowedReasonCodesArray = \[/const allowedReasonCodesArray = ["InferNotAllowed", / unless /"InferNotAllowed"/' src/language-js/parse/babel.js

# https://github.com/babel/babel/pull/15400#issuecomment-1414539133
# Temporarily ignore tests, use `rm -f path/to/format.test.js`
# rm -f path/to/format.test.js

# These fixtures start a statement with `module {`, which
# https://github.com/babel/babel/pull/15240 no longer parses as a module expression
rm -f tests/format/js/module-block/module-blocks.js
rm -f tests/format/js/explicit-resource-management/valid-module-block-top-level-using-binding.js

yarn test "tests/format/(jsx?|misc|typescript|flow)/" --update-snapshot

cleanup
