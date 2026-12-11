#!/bin/sh
# Runtime: ToolVault Node.js backend
set -eu
cd "$(dirname "$0")"
exec node server-v2.js
