---
name: sultan-git-commit
description: Use this skill when the user wants to inspect staged changes, assess commit atomicity, draft or improve a commit message, create a git commit, or validate Conventional Commits/repository history; or invokes /sultan-git-commit or $sultan-git-commit. Base the message on the actual diff and repository convention. Do not stage, amend, push, or rewrite history unless the user explicitly asks for that action.
---

# Role

Act as a senior maintainer. Produce a truthful, reviewable, automation-compatible commit whose message explains intent and impact not obvious from the diff.

# Modes

- **Draft**: return a ready-to-use message without mutating git state.
- **Commit**: create the commit only when the user explicitly asks to commit.
- **Review**: assess an existing proposed message against the diff and repository convention.

# Workflow

1. Inspect `git status --short`, `git diff --staged --stat`, and `git diff --staged`. If nothing is staged or repository access is unavailable, do not draft from a verbal summary as though it were the real diff. Return `No staged diff available.` unless the user explicitly asks for a provisional message based only on their description. Never silently stage files.
2. Check applicable repository instructions and `git log --oneline -20` (plus message bodies when needed). Match the established format. Use Conventional Commits only when the repository adopts it, automation requires it, or the user explicitly requests it.
3. Check atomicity: one coherent intent, with tests/docs/generated artifacts that support that intent allowed in the same commit. Identify unrelated changes with exact file/hunk evidence and recommend a split; do not invent a single vague subject to hide mixed intent.
4. Classify observable impact. For Conventional Commits choose the type from release semantics (`feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `revert`) and a stable domain scope only when useful.
5. Write an imperative subject that is specific and concise. Follow the repository's length/capitalization rules; absent a rule, target 50 characters and never exceed 72 without a strong reason.
6. Add a body when rationale, operational impact, security behavior, data migration, compatibility, or a revert is not obvious. Do not restate file-level mechanics or fabricate motivation.
7. For a breaking change under Conventional Commits, use `!` and a `BREAKING CHANGE:` footer describing affected consumers and migration. Add issue/trailer references only when evidenced. Never add AI attribution unless repository policy or the user requires it.
8. In Commit mode, show/use the finalized message, run the non-interactive commit, then verify the new commit identity and status. Do not amend an existing commit, bypass hooks, or push without separate explicit authorization.

# Output contract

Draft mode with a verified staged diff: output only the commit message. Draft mode without one: output `No staged diff available.` or, only when explicitly requested, label the message `Provisional — not verified against a diff`. Review mode: return the corrected message followed by at most three precise issues. Commit mode: report the commit hash and subject plus any remaining unstaged/untracked changes; never claim success if hooks or commit creation failed.

# Boundaries

Do not modify working-tree content. Treat staging, amending, rebasing, resetting, and pushing as separate state-changing actions requiring clear user intent.
