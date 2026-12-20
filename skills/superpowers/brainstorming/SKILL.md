---
name: brainstorming
description: Use when the user asks to explore MySquashPlayer squash career, progression, UX options, or other unclear product requirements before implementation.
---

# Brainstorming

Explore a product decision with the user before implementation. This is an explicit design workflow, not a gate for routine changes.

## Use When

- The user asks for ideas, alternatives, trade-offs, or a design discussion.
- A game mechanic, progression rule, economy rule, mobile interaction, or persistence policy is unclear enough that coding would guess at product behavior.

## Do Not Use When

- The user has asked for a narrow, clear implementation or documentation edit.
- The answer is already established in `docs/WorkingDocs/` or current code.

## Workflow

1. Read repository instructions and the smallest relevant current design or rule context, if present.
2. State the decision being explored and confirmed constraints: native Android target, Expo/React Native stack, local-first state, and no assumed backend.
3. Ask only the questions that cannot be answered from the repository. Ask one at a time when a choice materially changes the outcome.
4. Present the smallest useful set of options with player impact, implementation impact, and a recommendation.
5. Record durable approved decisions in the current design authority when requested or appropriate; record mechanics, formulas, state transitions, and saves in their owning documents.
6. Do not implement, commit, create implementation plans, or use browser mockups unless the user asks for that work. Follow the project router's subagent and task-tracker requirements during non-trivial design work; delegation does not itself authorize implementation.

## Design Checks

- Do not invent career mechanics, progression, finances, monetization, or offline rules before the user approves them.
- Keep portrait-phone interaction, touch feedback, accessibility, and repeated-tap responsiveness in scope for UI decisions.
- Keep formulas deterministic and game rules independent from UI and persistence.
- State unresolved choices explicitly rather than filling them with assumptions from unrelated projects.

## Output

End with confirmed decisions, open questions, and the smallest next action. If the user approves a substantial implementation, use `../writing-plans/SKILL.md` only when a written multi-step plan is actually needed.
