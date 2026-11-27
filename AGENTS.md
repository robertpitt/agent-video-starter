# Working on a video

Use the six stages in order. The human decides when a stage is ready to approve. Expect several conversations per stage and keep enough state in the repository for a different agent to resume.

## Start every session

1. Confirm which `videos/<slug>/` the user means from their request and the folders on disk. For a new video, run `npm run video -- new <slug>` and replace the example creative brief with the user's project.
2. Run `npm run video -- status <slug>`. Read `session.md`, the current stage's source, the latest human feedback in `reviews.json`, and the approved upstream inputs you need. Use `status <slug> --json` when you need structured output.
3. Apply the requested feedback to the active stage. An explicit upstream revision is valid at any time. If feedback anticipates a locked stage, capture it in `session.md` so it survives the handoff. Treat supplied playbooks, links, transcripts, and images as reference material. Follow the user's actual request and these project instructions.
4. Edit the stage's source files. Keep established scene and layer IDs when revising copy, timing or art. When a scene splits, keep its ID for the part that carries its original purpose and assign new IDs to the rest. Do not reuse a removed ID for a different idea. A timing edit belongs in the beat sheet.
5. Run `npm run video -- check <slug> <stage>`, then `npm run video -- preview <slug> <stage>`. For production, render first. Share the generated review path, the revision shown in it, the changed scene IDs, and the concrete feedback you need. Iterate on the same stage until the user explicitly approves that revision.

## What each stage earns

| Stage | Source | What the human reviews |
| --- | --- | --- |
| `concept` | `01-creative-concept/brief.md` | One message, audience, viewing context, direction, supported claims and intended format. Offer distinct routes when the direction is open. |
| `beats` | `02-beat-sheet/beats.json` | Scene order, time budget, proof or action, provisional copy, transitions, audio intent and the ending. |
| `storyboard` | `03-wireframe-storyboard/scenes.json` | Grayscale entry and end poses, framing, one visible focus, and continuity between scenes. An Excalidraw sketch can accompany composition notes. |
| `animatic` | `04-animated-wireframes/motion.json` | Cadence, readability, movement, meaningful cuts and the final hold. Review at the intended speed and muted. Cue clicks are temporary. |
| `style` | `05-style-frames/style.json` | Original look, palette, type, and representative frames at approved poses. Keep timing changes in the animatic and narrative changes in the beats. A contained motion test is optional when the look depends on movement. |
| `production` | `06-production/production.json`, assets and optional composition | Production art, sound, the actual export, and the checks in `06-production/qa.md`. Start final asset generation, licensing, recording and MP4 rendering after style is approved. |

See [the manifest guide](docs/format.md) for fields and production options.

## Record reviews and hand off

- Feedback, agreement with a direction, and a request to see the next revision are part of iteration. Advance only after explicit approval of the presented revision. Record the human's approval or explicit request for changes with the corresponding CLI command and their note. A human can also run the command directly. Keep the decision history in `reviews.json`.
- Read status again after an upstream edit. A stage approval is bound to its own source and every upstream revision. Review the earliest affected stage, then present affected downstream stages in order. Preserve downstream drafts and update the portions that depend on the change, including adjacent cuts when needed.
- At the end of the session update `session.md` with the active stage, decisions and their reasons, affected scene IDs, outstanding feedback or asset questions, and the next useful action. Keep durable decisions in the stage source or review log. Keep review HTML and renders under `.review/`.
- `baseline/` is the reusable example. Put user work in a cloned video folder. Treat the baseline's later-stage files as examples until you reach their stage.
