#!/usr/bin/env bash
set -euo pipefail

REPO="https://github.com/ferhadsultan98/sultan-ai-skills.git"
DEST_DIR="$HOME/.claude/skills"
AGENT_DIR="$HOME/.claude/agents"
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

mkdir -p "$AGENT_DIR"
agent_count=0
for agent in "$TMP_DIR/sultan-ai-skills"/sultan-crew/agents/sultan-crew-*.md; do
  [ -f "$agent" ] || continue
  cp "$agent" "$AGENT_DIR/$(basename "$agent")"
  echo "  installed agent: $(basename "$agent" .md)"
  agent_count=$((agent_count + 1))
done

CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
HOOKS_DEST="$CONFIG_DIR/hooks"
mkdir -p "$HOOKS_DEST"
cp "$TMP_DIR/sultan-ai-skills/hooks/sultan-activation-tracker.js" "$HOOKS_DEST/sultan-activation-tracker.js"
cp "$TMP_DIR/sultan-ai-skills/hooks/sultan-statusline.sh" "$HOOKS_DEST/sultan-statusline.sh"
chmod +x "$HOOKS_DEST/sultan-statusline.sh"

SETTINGS_FILE="$CONFIG_DIR/settings.json"
node "$TMP_DIR/sultan-ai-skills/hooks/merge-settings.js" "$SETTINGS_FILE" "$HOOKS_DEST" || echo "  (skipped settings.json merge — see hooks/merge-settings.js to wire manually)"

echo ""
echo "Sultan Skills installed/updated ($count skills) -> $DEST_DIR"
echo "Sultan Crew agents installed/updated ($agent_count agents) -> $AGENT_DIR"
echo "Sultan activation hook + statusline installed -> $HOOKS_DEST"
echo "Re-run this same command anytime to update to the latest version."
echo "Restart Claude Code, then use e.g. /sultan-code-review"
