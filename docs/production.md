# Production and final review

Start production after the human approves the style frames. Read the approved timeline, animatic, and style decisions. Build in the video's `06-production/`. Keep the original scene IDs and match the approved dimensions, FPS, frame ranges, and final hold. Record any requested change to timing or style in its owning stage before updating the production cut.

## Renderer

Use HyperFrames for HTML and SVG compositions, or Remotion when the project's production is React-based and its license fits. Choose at this stage and keep the chosen renderer version with the video. The starter's package manifest has no renderer dependencies.

**HyperFrames.** In the production folder, create an `index.html` composition and stage media locally. Convert start frames and lengths to seconds only when setting HyperFrames attributes. Use seekable animation. After installing Node.js 22 or later and FFmpeg, run the following from that folder, using the pinned version selected for the project. These commands use a verified example version.

```sh
npx --yes hyperframes@0.9.102 lint
npx --yes hyperframes@0.9.102 render --output video.mp4
```

Set `data-fps` to the approved FPS on the composition root or pass the approved rate with `--fps`. The first render may need network access to fetch the renderer and its browser. [HyperFrames compositions](https://hyperframes.heygen.com/concepts/compositions), [HyperFrames CLI](https://github.com/heygen-com/hyperframes).

**Remotion.** Use the approved width, height, FPS, and duration in frames when defining the composition. Use `start` for each sequence's `from`, and `end - start` for `durationInFrames`. Derive animation from the current frame. Record the chosen version and the exact preview and render commands in the production folder. [Remotion sequences](https://www.remotion.dev/docs/sequence), [Remotion license](https://www.remotion.dev/docs/license).

## Assets and QA

- Record the source and use rights for final footage, images, fonts, sound, and music in `assets.md`. Distinguish temporary media from deliverable assets.
- Preview and render. Watch the export through, including with sound muted. Inspect both sides of cuts, the final hold, copy, contrast, cropping, and captions when applicable. Check the audio mix for unintended silence or clipping.
- Use `ffprobe` or an equivalent tool to compare dimensions, FPS, duration, and frame count with the approved timeline. Put the command, output location, checks, and any intentional differences in `qa.md`. Present the actual export for final approval.
