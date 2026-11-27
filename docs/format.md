# Video sources and production

A video directory contains six stage folders, `session.md` and `reviews.json`. The [baseline](../baseline/) shows valid inputs for a complete four-scene cut. The repository follows the same files regardless of which agent works on the video. For agents that use another context filename, direct them to the root [AGENTS.md](../AGENTS.md) in the first message.

## Creative concept and timing

Write the message, audience, viewing context, creative routes, intended channels and format, evidence for factual claims, and open questions in `01-creative-concept/brief.md`. Keep decisions about characters, assets, and continuity in the earliest relevant stage.

`02-beat-sheet/beats.json` is the timing source of truth. Set the output `width`, `height`, integer `fps`, `durationFrames`, and an optional `bpm` reference (`null` for no grid reference). Scene IDs look like `S01`. Scenes cover `[0, durationFrames)` once, in order. The `end` frame is exclusive. Frame 66 at 30 fps is 2.2 seconds. For each scene, describe `label`, `intent`, `action`, `camera`, `transition`, and `sound`. Put display copy in `copy`, which can be empty or contain newlines. Longer narrative beats can cover several scenes.

## Storyboard and motion

`03-wireframe-storyboard/scenes.json` is keyed by scene ID. Each scene has a `continuity` note and ordered `layers`. A layer has an `id`, `kind` (`rect`, `ellipse`, or `text`), normalized `x` and `y`, and a color role. Later layers appear in front.

- Shapes use normalized `w` and `h` measured against frame width and height. A rectangle can set `radius` as a fraction of frame width.
- Text uses a baseline position, a `size` as a fraction of frame width and an `align` of `start`, `middle`, or `end`. Set `text` to `$copy` to use the beat sheet copy.
- An optional `entry` pose defines what the storyboard shows before motion starts. It has normalized `x` and `y` offsets, `scale` around the layer's center, and `opacity`. The base layer geometry is the storyboard end pose. Use the grayscale contact sheet to inspect framing and cut continuity.
- Store optional `.excalidraw` files and sketch exports in the storyboard folder. These are review references and tracked in the stage revision. The generated contact sheet reads the JSON layout.

`04-animated-wireframes/motion.json` maps scene IDs to `moves` and `cues`. Each move references its `layer` and uses local, inclusive endpoint frames `start` and `end`, plus `ease` (`linear`, `ease-out`, or `ease-in-out`). A layer gets one tween in the baseline renderer. The default endpoints are the storyboard's entry pose and base geometry. Optional `from` and `to` override those endpoints. A layer without a move holds its base geometry. Cues are local frames for scratch clicks. The browser player updates its poses directly from the frame number, including after backwards seeks.

Use shared shapes and matched positions to prototype match cuts. Preview treats scene boundaries as cuts. A cross-scene overlap, masks, or multi-step keyframes can be authored in a custom production composition when the approved direction calls for them.

## Style frames

`05-style-frames/style.json` assigns six-digit hex values to `surface`, `ink`, `muted`, `accent`, and `accentInk`. Set a `font` of `sans`, `serif`, or `mono`, describe the direction in `direction`, and list representative `frames` as scene IDs with a local frame and note. The preview samples the same poses used by the animatic. Additional authored stills or motion tests can live in this stage folder and be referenced during review.

## HyperFrames production

The built-in adapter creates a timed SVG clip for each scene. It converts frame counts to seconds, keeps scene IDs, and maps tweens to seekable CSS animations. Use `npm run video -- build <slug>` to locate the composition directory. `render` builds, lints and renders the current revision. Verify the resulting MP4 using the [final review checklist](../baseline/06-production/qa.md).

Register each production asset in `06-production/production.json` with `source` and `rights`, and save a local file under `06-production/assets/`. Optional `media` entries add image, video and audio clips:

```json
{
  "assets": {
    "sound/planting.wav": { "source": "Recorded for this project", "rights": "Original recording" }
  },
  "media": [
    { "kind": "audio", "file": "sound/planting.wav", "start": 12, "end": 36, "volume": 0.65 }
  ]
}
```

Media ranges use absolute, end-exclusive frames. Images and videos also take normalized `x`, `y`, `w`, and `h` and render in listed order above the scene. Videos take `volume` and play from their start. Trim or prepare assets locally to match the approved cut. Use a custom composition for more control.

To use custom HyperFrames HTML, copy the built composition's HTML into `06-production/composition/index.html` and edit it there. Put reusable HTML, CSS and JavaScript beside it. Keep media referenced under `assets/` and registered in `production.json`. The builder stages those files automatically. The custom composition takes over clip timing and placement, so implement any `media` placements in the HTML as well. Preserve approved scene IDs, dimensions, FPS and frame ranges. Verify timing at scene boundaries and the final frame. HyperFrames is Apache-2.0. [HyperFrames source and CLI](https://github.com/heygen-com/hyperframes), [seekable CSS animation](https://hyperframes.heygen.com/tools/html-to-video).

A team already using Remotion can reuse the same sources in its own React composition. Set the composition's dimensions, FPS and duration from the beat sheet, create one sequence per scene using its `start` and `end - start`, and evaluate scene-local cues and motion against the current frame. The starter's build and render commands run HyperFrames. Remotion is source-available under its own license. [Remotion sequences](https://www.remotion.dev/docs/sequence), [Remotion license](https://www.remotion.dev/docs/license).

## Review records

A stage's SHA-256 revision includes the bytes and paths of its source files plus the preceding stage's revision. Ordinary files added to a stage folder are included. Hidden files, `node_modules`, and `.tmp` files are ignored. Generated previews and render outputs are derived and gitignored.

The CLI checks the exact revision and upstream approvals before it records a decision or builds a later stage. The reviewer name and note are recorded in a plain JSON audit trail. Use Git and your normal repository permissions to control who can change a shared review log.
