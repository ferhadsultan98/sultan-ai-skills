# Critique Rubric: Scored, Evidence-Based Design Review

Use for Review mode when the user wants a design judged (screenshot, prototype, live page, or code) and for any request to score, audit, or rank a design. The rubric makes critique repeatable: every point lost is tied to observed evidence and a specific fix.

## Contents

- [Set the scope first](#set-the-scope-first)
- [Heuristic score](#heuristic-score)
- [Concept and craft score](#concept-and-craft-score)
- [Fast tests](#fast-tests)
- [Cognitive load check](#cognitive-load-check)
- [Persona walkthroughs](#persona-walkthroughs)
- [Severity](#severity)
- [Report format](#report-format)
- [Honesty rules](#honesty-rules)

## Set the scope first

Name the surface mode before judging, because the bar differs: **Persuade** (landing, pricing), **Operate** (app, dashboard), **Read** (docs, articles), or **Experience** (portfolio, gallery). Name the reviewed screens, states, and viewports. Anything not observed is listed as unverified, never scored.

## Heuristic score

Score Nielsen's ten heuristics 0–4 each (0 = absent/blocking, 1 = major problems, 2 = inconsistent, 3 = good with minor gaps, 4 = exemplary):

1. Visibility of system status
2. Match between system and the real world
3. User control and freedom (undo, cancel, back)
4. Consistency and standards
5. Error prevention
6. Recognition rather than recall
7. Flexibility and efficiency of use
8. Aesthetic and minimalist design
9. Help users recognize, diagnose, and recover from errors
10. Help and documentation

Bands out of 40: 36–40 excellent · 28–35 good · 20–27 acceptable · 12–19 poor · 0–11 critical. Most real interfaces land between 20 and 32; a first review that scores 36+ needs a second look. On Persuade surfaces mark heuristics that do not apply as n/a and normalize the total. For every heuristic below 4, name the finding that costs the point.

## Concept and craft score

Score 1–10 with anchored bands (9–10 exceptional, 7–8 strong, 5–6 functional but generic, 3–4 visibly flawed, 1–2 broken):

| Dimension | Question |
|---|---|
| Concept | Is there a clear idea that belongs to this product? (veto: Concept ≤5 caps the overall at 6) |
| Hierarchy | Is the single most important thing unmistakable on every screen? |
| Craft | Alignment, spacing scale, type rhythm, states, and polish |
| Function | Can the primary job be completed without confusion, in every state? |
| Specificity | Could a competitor use this design unchanged? |
| Restraint | Does every effect earn its place? |

Score the worst sustained band, not the best screen. If every dimension scores 7+ on a first pass, look again at the weakest state and viewport.

## Fast tests

- **Identity:** swap the client name and copy — if the design still works for a competitor, it is a template.
- **Squint:** blur the screen — the primary action and focal content still dominate.
- **Cover:** hide all text — the subject and structure still read.
- **Removal:** delete each decorative element mentally — if clarity improves, it should go.
- **Three seconds:** a first-time viewer can say what it is, who it is for, and what to do next.

## Cognitive load check

Fail one point for each: more than ~4 items to hold in memory across steps; more than 3–5 options at one decision; more than 5 top-level navigation items on mobile; unexplained jargon; competing primary actions; hidden required information; inconsistent terminology; mode or state changes without visible indication. 0–1 fails is good; 4+ is critical.

## Persona walkthroughs

Walk the primary flow as 2–4 relevant personas and record where each stalls:

- **Power user** — speed, keyboard, bulk actions, density.
- **First-timer** — orientation, labels, empty states, recovery.
- **Accessibility user** — keyboard only, screen reader, zoom 200%, reduced motion, contrast.
- **Stress tester** — worst-case data, slow network, errors, double submits.
- **Mobile user** — one hand, small viewport, interruptions, touch targets.

Add one persona derived from the product's real audience when known.

## Severity

| Level | Meaning |
|---|---|
| P0 | blocks the primary task, deceives the user (fake proof, false success), or excludes users (critical accessibility failure) |
| P1 | WCAG AA failure or a major comprehension/trust problem — if a user would contact support, it is at least P1 |
| P2 | repeated generic/slop patterns, inconsistency, avoidable friction |
| P3 | polish |

Report the 5–8 highest-impact findings, grouping repeats of one root cause into a single finding.

## Report format

```text
Scope: <surfaces, states, viewports reviewed> · Mode: <Persuade|Operate|Read|Experience>
Score: heuristics <n>/40 (<band>) · concept/craft: <dimension scores> · cognitive load: <fails>

F1 [P0] <element/step> — <principle>
Current: <observed behavior with evidence: screenshot region, token, measured value>
Problem: <user impact>
Fix: <specific change with exact values>

Keep: <2–3 things that work and must survive a redesign>
Quick wins: <3 changes under an hour each>
Biggest single improvement: <one sentence>
Unverified: <states, viewports, data the review could not observe>
```

## Honesty rules

- Distinguish observation from hypothesis; behavioral claims need evidence (analytics, usability sessions, support data) or are labeled as hypotheses.
- Never guess whether a design was AI-generated; judge the choices.
- Never soften a finding to protect a score, and never invent findings to fill a list. If nothing material is wrong, say so with the reviewed scope.
- The user's recorded preferences outrank rubric taste; flag a conflict instead of overriding it.
