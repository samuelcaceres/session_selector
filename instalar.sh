#!/usr/bin/env bash
# Instala el Pasador en VS Code (Linux y macOS).
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v code >/dev/null; then
  echo "ERROR: no encuentro el comando 'code'. En VS Code: Ctrl+Shift+P > 'Shell Command: Install code command in PATH'." >&2
  exit 2
fi

vsix=$(ls -t dist/pasador-sesiones-*.vsix 2>/dev/null | head -1 || true)
if [ -z "$vsix" ]; then
  echo "ERROR: no hay ningun .vsix en dist/. Generalo con: npx @vscode/vsce package --out dist/" >&2
  exit 1
fi

code --install-extension "$vsix" --force
code --list-extensions --show-versions | grep -i 'local.pasador-sesiones' \
  || { echo "ERROR: la extension no aparece instalada." >&2; exit 1; }

echo
echo "LISTO. En cada ventana de VS Code: Ctrl+Shift+P > Developer: Reload Window"
