# Agent Video Starter

An open-source foundation for making videos with an AI agent over multiple sessions. Each video carries its creative decisions, frame-based timeline, source files and review history in Git. A fresh agent can pick up from the current stage using [AGENTS.md](AGENTS.md) and the video's `session.md`.

## Try the example

Requires Node.js 22 or later and a browser. Pre-production runs offline with zero dependencies to install.

```sh
git clone https://github.com/robertpitt/agent-video-starter.git
cd agent-video-starter
npm run video -- demo
```

Open the HTML path printed by the command. Pocket Garden is an original 12-second example with a grayscale storyboard, scrubbable animatic and four style frames. Use the scene buttons or drag the playhead to inspect transitions and holds.

## Start a video

```sh
npm run video -- new my-video
npm run video -- status my-video
```

This duplicates [baseline/](baseline/) into `videos/my-video/`. The brief and later drafts show what each stage looks like, with a fresh review log. Have your agent replace the sample content as you work through each stage.

> Read AGENTS.md and start the creative concept for `my-video`. The audience is first-time buyers, and the video should demonstrate how setup works in 20 seconds. Show me two concept directions we can refine together.

To resume in a fresh agent session, open the same checkout and say:

> Read AGENTS.md and resume `my-video` from the session handoff and latest review. Stay on the active stage.

## Six stages

| Stage | Editable source | Review |
| --- | --- | --- |
| 1. Creative concept | Markdown brief | Message, audience, creative direction |
| 2. Beat sheet | JSON frame intervals | Narrative, sequence, timing |
| 3. Wireframe storyboard | JSON shapes and notes | Grayscale entry and end poses with continuity notes |
| 4. Animated wireframes | JSON motion and cue frames | Browser player with scrub, scene jumps, speed and cue clicks |
| 5. Style frames | JSON palette, type and frame selections | Styled stills sampled from the animatic |
| 6. Production | Assets and HyperFrames HTML | An MP4 and final QA |

The built-in workflow uses Markdown, JSON, SVG and browser playback. [Excalidraw](https://github.com/excalidraw/excalidraw) works as an optional sketching tool. Keep its editable files beside the storyboard and reflect decisions in the storyboard source so the animatic can reuse the layout.

## Review and revise

`preview` prints the path to a local review page and shows the exact revision to review.

```sh
npm run video -- preview my-video
npm run video -- approve my-video concept --revision "$REVIEW_REVISION" --by "Your name" --note "The message and direction are approved."
```

Set `REVIEW_REVISION` to the SHA-256 value shown on the review page. Use `request-changes` with the same arguments to record explicit revision feedback. Use `check my-video <stage>` to validate a draft and `status my-video --json` for structured stage status. An upstream change makes affected approvals stale. Their drafts and review history stay in place so you can revise them and review again in order. Commit the video's inputs, reviews and handoff when you want to resume from another checkout. Generated HTML and MP4 files live under `.review/`.

## Render

After the first five stages are approved, install FFmpeg and run:

```sh
npm run video -- render my-video
```

The render command runs the pinned [HyperFrames](https://github.com/heygen-com/hyperframes) CLI, writes a local MP4, and generates its review page. The first render may need network access to install the CLI and its browser. `build my-video` prepares the composition without rendering. You can add licensed local media or provide a custom HyperFrames composition for production work.

See [the manifest and production guide](docs/format.md) for the handoff format, an optional Remotion route, and how verification works. Run `npm test` to check the workflow. Source and original sample content are available under the [MIT license](LICENSE).
