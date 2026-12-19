#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
cp -R "$here/files/base/." .
git init -q -b main
git config user.name "Eval User"
git config user.email "eval@example.com"
git add -A
git commit -q -m "Add the library service with book endpoints"
cp -R "$here/files/changes/." .
