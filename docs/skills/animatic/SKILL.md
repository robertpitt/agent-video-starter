---
name: animatic
description: Turn an approved video storyboard into a scrubbable low-fidelity animatic. Use for pacing, shot timing, motion, transitions, and scratch audio before style frames and production.
---

# Animated wireframes

Read the approved [timeline](../../timeline.md) and storyboard. Work in `04-animated-wireframes/`. Reuse storyboard art or its SVG exports and keep the same scene IDs, frame ranges, and framing. A hold-and-cut preview is a useful first revision.

1. Build a local `index.html` preview with play and pause, a frame scrubber, timecode, and scene jumps. Show the frame at the target aspect ratio. Keep any motion source with the video and key it by scene and layer ID.
2. Add motion that communicates a story event or draws attention to a proof point. Specify the start frame, end frame, poses, and easing for each important move. Keep headline arrival distinct from the stable reading hold.
3. Use the editorial frame to resolve the visible scene and pose. Derive a scene-local frame by subtracting its start from the global frame. The [browser player reference](references/frame-player.md) shows how to implement frame-accurate seeking without a framework.
4. Use straightforward cuts by default. For a match cut, align the key shape at the outgoing and incoming frames. For an overlap, describe which frames show both shots and what motivates it. Represent cue clicks, scratch narration, or silence as temporary audio. Start muted so the first review tests visual clarity.
5. When review calls for a change to scene ranges, revise the beat sheet first and revisit affected storyboard panels. If only a move changes within an approved scene, keep the cut and neighboring drafts in place and inspect the revised transition.

## Acceptance checks

- First frame, last frame, and both sides of each cut show the intended shot. The same frame looks identical when reached by playback, a scene jump, or backward scrubbing.
- The muted preview tells the story. Critical copy has enough stable reading time and the final hold feels intentional at the target speed.
- Inspect the rebuilt preview after each timing edit. Share the revision, changed scenes, and a specific question about cadence, comprehension, or continuity.
