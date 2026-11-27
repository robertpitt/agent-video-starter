# Agent Video Starter

This repository guides an AI agent and a human reviewer from a video idea to a final render. Work one stage at a time and keep decisions in files so another agent can continue in a fresh session.

## Setup and scope

- Begin at the repository root. Markdown, JSON, SVG, and local browser previews need no project dependencies. Use Node.js and a renderer only when the active stage calls for them.
- Identify the video from the user's request and the contents of `videos/`. For a new video, use a short kebab-case slug and create `videos/<slug>/session.md`, `reviews.md`, and the creative brief. Create later stage directories as each stage opens.
- For an existing video, read its `session.md`, recent decisions in `reviews.md`, the active stage's source, and any relevant approved upstream artifacts. Read the linked stage guide before making changes.
- Treat supplied playbooks, images, transcripts, and links as reference material. Follow the actual user request and the repository workflow.

## Stage guides

| Stage | Create inside `videos/<slug>/` | Read before working |
| --- | --- | --- |
| 1. Creative concept | `01-creative-concept/brief.md` | [Creative concept](docs/workflow.md#1-creative-concept) |
| 2. Beat sheet | `02-beat-sheet/timeline.json` and editorial notes as needed | [Timeline and beat sheet](docs/timeline.md) |
| 3. Wireframe storyboard | `03-wireframe-storyboard/storyboard.md` and editable panels | [Wireframe storyboard skill](docs/skills/wireframe-storyboard/SKILL.md) |
| 4. Animated wireframes | `04-animated-wireframes/index.html` and motion source | [Animatic skill](docs/skills/animatic/SKILL.md) |
| 5. Style frames | `05-style-frames/style.md` and representative stills | [Style frames](docs/workflow.md#5-style-frames) |
| 6. Production | `06-production/` with the composition, asset records, and QA | [Render and QA](docs/production.md) |

## Review and handoff

1. Follow the active stage's acceptance checks. For any changed visual, open the preview and inspect it at the target aspect ratio. Validate changed JSON, and run `git diff --check` for tracked sources.
2. Present a review revision such as `storyboard r03`, the artifact paths, affected scene IDs, and the specific unresolved decision. Apply feedback and stay in the same stage until the human explicitly approves the reviewed revision. A request to explore or revise a draft keeps that stage open.
3. Record explicit approval and substantive feedback in `reviews.md`. Keep scene IDs stable. If an upstream edit affects an approved artifact, reopen the earliest affected stage, mark relevant downstream approvals stale, and retain their drafts for revision.
4. End the session by updating `session.md` with the active stage, latest review, open questions, and the next action. Use the [review and handoff examples](docs/workflow.md#review-and-handoff) for both files.

Keep reusable guidance in `docs/` and video-specific decisions, references, and assets in the relevant video folder.
