#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST_DIR="$HOME/.claude/skills"

mkdir -p "$DEST_DIR"

count=0
for skill in "$SRC_DIR"/sultan-*/; do
  name="$(basename "$skill")"
  cp -r "$skill" "$DEST_DIR/$name"
  echo "  installed: $name"
  count=$((count + 1))
done

echo ""
echo "Sultan Skills installed ($count skills) -> $DEST_DIR"
echo "Restart Claude Code, then use e.g. /sultan-code-review"
