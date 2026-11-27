---
name: wireframe-storyboard
description: Draw or revise grayscale wireframe panels and assemble a reviewable video storyboard from an approved beat sheet. Use for composition, shot planning, screen direction, continuity, and storyboard contact sheets before animation.
---

# Wireframe storyboard

Read the approved brief and [timeline](../../timeline.md). Work in the video's `03-wireframe-storyboard/`. Keep approved scene and shot IDs and the target aspect ratio visible in the review.

1. For each shot, decide what the eye should land on, what must be readable, and what value or action the frame must show. Draw those relationships with grayscale shapes, silhouettes, and temporary copy. Preserve useful negative space and represent a recurring character or object consistently.
2. Draw the entry pose. Add an end pose if framing, focal position, action, or text changes within the shot. Use a single drawing for a static hold. Mark motion or a camera cue with an arrow on a separate annotation layer or in a note.
3. Use native SVG when editing through files and Git. Keep one editable SVG per pose, with the video aspect ratio in its `viewBox`. Use reusable group IDs for elements the animatic will move. If collaborators edit visually, use Excalidraw and keep the `.excalidraw` source with its SVG exports. Crop exports consistently to the video rectangle. [Excalidraw project](https://github.com/excalidraw/excalidraw).
4. Create `storyboard.md` as a contact sheet. Order the panels by the timeline and put the notes beside the drawings. Include the scene ID, frame range, action, framing or camera, copy, audio intent, and transition into the next shot. A title and relative image links are enough for a reviewable storybook.

## Contact sheet example

```markdown
### S02 · Reveal · Frames 60–149

| Entry | End hold |
| --- | --- |
| ![Planter silhouette at the cut](panels/S02-entry.svg) | ![Sprout and headline framed together](panels/S02-end.svg) |

- Action — A sprout breaks the planter outline. The headline arrives after the reveal.
- Framing — Keep the planter centered on the same vertical axis as S01.
- Copy — Make room to grow.
- Audio — Scratch click at the reveal.
- Transition — Hold on the final image.
```

The timeline stores an exclusive end of 150 for this example. This caption names the last visible frame. For the review, use either inclusive display ranges or explicitly labeled exclusive boundaries throughout.

## Acceptance checks

- All approved shots appear in order. Show their expected cut and actions without requiring a verbal explanation.
- Open the exported panels at thumbnail size and at the target aspect ratio. Check focal hierarchy, title space, visual continuity, and entry and exit direction between adjacent panels.
- If a revision changes shot structure or timing, reconcile the beat sheet first. Preserve unaffected panels and inspect the cuts on both sides of an edited panel.
- Present the contact sheet, changed IDs, and the composition or continuity decision for the human to review.
