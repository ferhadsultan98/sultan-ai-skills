#!/usr/bin/env bash
set -euo pipefail

REPO="https://github.com/ferhadsultan98/sultan-ai-skills.git"
DEST_DIR="$HOME/.claude/skills"
TMP_DIR="$(mktemp -d)"

trap 'rm -rf "$TMP_DIR"' EXIT

git clone --depth 1 "$REPO" "$TMP_DIR/sultan-ai-skills" >/dev/null 2>&1

mkdir -p "$DEST_DIR"

count=0
for skill in "$TMP_DIR/sultan-ai-skills"/sultan-*/; do
  name="$(basename "$skill")"
  rm -rf "$DEST_DIR/$name"
  cp -r "$skill" "$DEST_DIR/$name"
  echo "  installed: $name"
  count=$((count + 1))
done

echo ""
echo "Sultan Skills installed/updated ($count skills) -> $DEST_DIR"
echo "Re-run this same command anytime to update to the latest version."
echo "Restart Claude Code, then use e.g. /sultan-code-review"
