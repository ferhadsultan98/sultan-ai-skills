#!/usr/bin/env bash
# Reads the activation flag file and prints a statusline badge.
# Prints nothing (empty line) when no sultan-* skill is active this turn.

CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
FLAG_PATH="$CONFIG_DIR/.sultan-active"

if [ -f "$FLAG_PATH" ]; then
  SKILL_NAME="$(cat "$FLAG_PATH" 2>/dev/null)"
  if [ -n "$SKILL_NAME" ]; then
    printf '\033[33m[SULTAN: %s active]\033[0m' "$SKILL_NAME"
  fi
fi
