#!/usr/bin/env bash
set -euo pipefail

# genlayer-test 0.29.2 matches the v0.2.17 Studionet runner used by this
# contract, but its downloader still points at the archived genvm repository.
# Seed its cache from the current genvm-manager bundle so direct tests are
# reproducible in CI and on a clean machine.

VERSION="v0.6.0-rc20"
RUNNER_HASH="1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6"
STD_HASH="11rhn002yfajawsz7fai6mykznbxkxs6l91iskj5cm82c92qhy3v"
CACHE_DIR="${HOME}/.cache/gltest-direct"
BUNDLE="${CACHE_DIR}/genvm-universal-${VERSION}.tar.xz"
RUNNER_DIR="${CACHE_DIR}/extracted/${VERSION}/py-genlayer/${RUNNER_HASH}"
STD_DIR="${CACHE_DIR}/extracted/${VERSION}/py-lib-genlayer-std/${STD_HASH}"

mkdir -p "${CACHE_DIR}" "${RUNNER_DIR}" "${STD_DIR}"

if [ ! -f "${BUNDLE}" ]; then
  curl -L --fail \
    "https://github.com/genlayerlabs/genvm-manager/releases/download/${VERSION}/genvm-universal.tar.xz" \
    -o "${BUNDLE}"
fi

if [ ! -f "${RUNNER_DIR}/runner.json" ]; then
  tar -xJf "${BUNDLE}" -O \
    "executor/v0.2.17/legacy-runners/py-genlayer/1j/b45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6.tar" \
    | tar -xf - -C "${RUNNER_DIR}"
fi

if [ ! -d "${STD_DIR}/genlayer" ]; then
  tar -xJf "${BUNDLE}" -O \
    "executor/v0.2.17/legacy-runners/py-lib-genlayer-std/11/rhn002yfajawsz7fai6mykznbxkxs6l91iskj5cm82c92qhy3v.tar" \
    | tar -xf - -C "${STD_DIR}"
fi

echo "Direct test cache ready for ${VERSION}"
