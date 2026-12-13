---
name: critique
summary: Judge whether the design does its job, and rank what to change.
---
# Critique

## Use when

The user wants an opinion on a design: does it work, what is weak, what comes first. Critique is judgement with reasons. For measurable defects such as contrast or missing labels, use [audit](audit.md). Change nothing while you critique.

## Checklist

1. Look at the rendered page if you can, on a wide and on a narrow screen. If you only read the code, write that at the top.
2. Write down who the page is for and what they should do there. Ask if neither the code nor `DESIGN.md` says it.
3. Note the first thing you see, the second and the third. Compare this order with the goal.
4. Score the ten questions in [../reference/critique-rubric.md](../reference/critique-rubric.md) with 0, 1 or 2.
5. Give each problem a place, an effect on the person and a severity from P0 to P3.
6. Name one or two things that work and must survive the next change.
7. For each problem, name the move that fixes it, such as distill or typeset.
8. Stop at five problems. A list of twenty gets nothing done.

## Anti-patterns

- Taste without a reason: "I would prefer blue".
- Praise before each problem. It hides the problem.
- Proposing a full redesign when the goal is met and three details are wrong.

## Before and after

```text
before: The hero feels a bit off and could be more modern.

after:  P1  Hero, src/Hero.jsx:12
        The headline and the two buttons have the same weight, so it is not clear
        that "Start a return" is the main action.
        Move: bolder on the first button, quieter on the second.
```

## Done when

- The report starts with the goal of the page and what you looked at.
- It has at most five problems, sorted by severity, each with a place, an effect and a move.
- A developer could start on the first problem without a question.
- No file was changed.
