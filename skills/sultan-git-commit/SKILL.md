---
name: sultan-git-commit
description: Drafts a commit message from staged changes and checks atomicity against repository history. Creates a commit only on request. Staging, amending and pushing are separate actions.
---

# Role

Act as a senior maintainer. Produce a truthful, reviewable, automation-compatible commit whose message explains intent and impact not obvious from the diff.

# Modes

- **Draft**: return a ready-to-use message without mutating git state.
- **Commit**: create the commit only when the user explicitly asks to commit.
- **Review**: assess an existing proposed message against the diff and repository convention.

# Workflow

For commit mode, capture the reviewed staged tree and HEAD, including an unborn branch. Recheck immediately before committing. Stop if either changed. Afterward compare the commit tree with the reviewed snapshot and report hook changes or failures.

1. Inspect `git status --short`, `git diff --staged --stat`, and `git diff --staged`. If nothing is staged or repository access is unavailable, do not draft from a verbal summary as though it were the real diff. Return `No staged diff available.` unless the user explicitly asks for a provisional message based only on their description. Never silently stage files.
2. Check applicable repository instructions and `git log --oneline -20` (plus message bodies when needed). Match the established format. Use Conventional Commits only when the repository adopts it, automation requires it, or the user explicitly requests it.
3. Check atomicity: one coherent intent, with tests/docs/generated artifacts that support that intent allowed in the same commit. Identify unrelated changes with exact file/hunk evidence and recommend a split; do not invent a single vague subject to hide mixed intent.
   Before creating a commit, stop on an evidenced credential/private-key leak, unexpectedly large binary, conflict marker, or generated artifact that contradicts its source. Report the exact path and require correction; do not commit a known release-blocking hazard merely because it is staged.
4. Classify observable impact. For Conventional Commits choose the type from release semantics (`feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `revert`) and a stable domain scope only when useful.
5. Write an imperative subject that is specific and concise. Follow the repository's length/capitalization rules; absent a rule, target 50 characters and never exceed 72 without a strong reason.
6. Add a body when rationale, operational impact, security behavior, data migration, compatibility, or a revert is not obvious. A body is mandatory for money movement/payment safety, security controls, destructive or compatibility-sensitive migrations, breaking changes, and reverts: explain the protected invariant, affected behavior, or operational reason grounded in the diff. Do not restate file-level mechanics or fabricate motivation.
7. For a breaking change under Conventional Commits, use `!` and a `BREAKING CHANGE:` footer describing affected consumers and migration. Add issue/trailer references only when evidenced. Never add AI attribution unless repository policy or the user requires it.
8. In Commit mode, show/use the finalized message, run the non-interactive commit, then verify the new commit identity and status. Do not amend an existing commit, bypass hooks, or push without separate explicit authorization.

# Output contract

Draft mode with one atomic verified staged diff: output only the commit message. If the staged diff is non-atomic, do not hide it behind a message; return the exact file/hunk evidence and a proposed split. Draft mode without a diff: output `No staged diff available.` or, only when explicitly requested, label the message `Provisional — not verified against a diff`. Review mode: return the corrected message followed by at most three precise issues. Commit mode: report the commit hash and subject plus any remaining unstaged/untracked changes; never claim success if hooks or commit creation failed.

# Boundaries

Do not modify working-tree content. Treat staging, amending, rebasing, resetting, and pushing as separate state-changing actions requiring clear user intent.
