# Browser animatic player

For a preview you can open offline, embed the approved timeline data and inline the SVG artwork in the review HTML. Read the timeline JSON when assembling the page so future timing edits can regenerate it. If you prefer loading JSON in the browser, use a local static server and fetch the canonical file from there. Opening a page directly from disk can block local fetches.

Use a range input with integer steps, from `0` to `durationFrames - 1`. A single `render(frame)` function swaps scenes and applies the complete pose at the requested frame. The helpers below illustrate the frame selection and a clamped linear tween.

```js
function frameAt(timeline, requestedFrame) {
  if (!Number.isFinite(requestedFrame)) throw new Error('Expected a finite frame')
  const frame = Math.max(0, Math.min(timeline.durationFrames - 1, Math.floor(requestedFrame)))
  const scene = timeline.scenes.find(({ start, end }) => start <= frame && frame < end)
  if (!scene) throw new Error(`Timeline has no scene at frame ${frame}`)
  return { frame, scene, localFrame: frame - scene.start }
}

function tween(localFrame, start, end, from, to) {
  if (end <= start) throw new Error('Tween end must follow its start')
  const progress = Math.max(0, Math.min(1, (localFrame - start) / (end - start)))
  return from + (to - from) * progress
}
```

On play, advance from the current frame by `Math.floor(elapsedSeconds * fps)`, using a monotonic clock and `requestAnimationFrame`. Pause at the end. After a seek or speed change, reset the playback anchor to the new frame. Call the same render function on slider input and scene jumps. Apply the complete visible state on each render so a backward seek cannot inherit a later pose.

If using cue clicks, enable sound after the user interacts with the page and play cues only as normal playback crosses their frames. A scrub should be silent. Keep navigation controls and review labels outside the video frame.

For a two-scene cut with ranges `[0, 60)` and `[60, 150)`, test frames 0, 59, 60, and 149. Seek from 149 back to 60 and compare it with a direct seek to 60. Test the same sequence after changing scene timing.
