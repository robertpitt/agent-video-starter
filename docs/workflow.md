# Workflow and handoff

## 1. Creative concept

Start `01-creative-concept/brief.md` with the viewer, viewing context, intended takeaway, aspect ratio, duration, and any must-have or off-limits material. Describe one central promise or story question. When the direction is open, give the human two or three genuinely different approaches, each with an opening moment, the evidence or turning point, and an ending.

Mark assumptions and the claims that need evidence or approval. Record the chosen approach and why it fits. The review passes when the audience, message, direction, and intended format are agreed. Draft treatments can remain in the brief as iteration history.

## 5. Style frames

Use `05-style-frames/style.md` to record color roles, typography, image treatment, lighting or materials, and any rules for characters or recurring objects. Select stills from the approved animatic using a scene ID and local frame number. A hook, a proof moment, and the ending are useful starting choices. Show the key stills at the target aspect ratio and call out what each one tests.

Original sketches, vector art, and approved asset references can support a style proposal. Keep editable sources and their exports together. If a proposed look depends on motion, show a short test at an approved moment. If the look requires a timing or composition change, reopen the stage that owns it.

The review passes when the stills describe a coherent look and critical copy is readable at the intended size. Record the selected direction, selected frames, and any issues production must carry forward.

## Review and handoff

`session.md` is a short snapshot. Create it alongside the brief and update it after each work session.

```markdown
# First Light

Active stage: storyboard
Latest review: storyboard r03
Approved upstream: concept r02, beats r04
Work reviewed: S01 opening composition, S03 end card
Open feedback: S03 title needs more space above the footer
Next action: Adjust the end card and present storyboard r04
```

`reviews.md` is the decision history. Start it with a heading and append a new entry for each substantive feedback or approval. Use the review identifier with the stage name. A new revision is needed whenever the reviewed artifact changes.

```markdown
| Date | Review | Decision | Evidence and notes |
| --- | --- | --- | --- |
| YYYY-MM-DD | storyboard r03 | Changes requested | S03 title overlaps the footer at phone size. |
| YYYY-MM-DD | storyboard r04 | Approved | User accepted the preview with the corrected end card. |
```

Identify the exact artifact reviewed with a Git commit, a saved revision, or a content fingerprint. A link to a file that is overwritten should also carry the reviewed version. When a revision supersedes an approval, append an entry naming the changed upstream decision and the affected stages. Preserve the earlier review entries. Changes to concept can affect the whole cut. A timing change usually affects the storyboard, animatic, sampled style frames, and production. A palette-only change usually starts at style frames.
