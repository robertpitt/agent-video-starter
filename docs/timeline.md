# Beat sheet and timeline

Read the approved creative brief. Give each beat an editorial job, a visible action or story event, and a duration. Start with the opening and ending, then budget time for the evidence, action, or turning point in between. Identify any required reading time and sound or transition intent. Record scratch copy separately from notes about what viewers see.

## Timing source

Create `02-beat-sheet/timeline.json` after concept approval. Use integer frames, one fixed FPS, and half-open ranges. `start` is included and `end` is the first frame of the next scene. Derive seconds for display as `frame / fps`. Keep scene IDs stable across edits, including retiming or reordering. A scene can have several shots. If individual shots need IDs for review, use suffixes such as `S02-A` and keep their timings inside the scene interval. A musical beat is a pacing reference.

This small example illustrates the format.

```json
{
  "fps": 30,
  "width": 1080,
  "height": 1920,
  "durationFrames": 150,
  "scenes": [
    {
      "id": "S01",
      "start": 0,
      "end": 60,
      "intent": "Introduce the problem",
      "action": "Show a dim windowsill with an empty planter",
      "copy": "",
      "transition": "Cut on the planter outline",
      "sound": "Quiet room tone"
    },
    {
      "id": "S02",
      "start": 60,
      "end": 150,
      "intent": "Reveal the change and hold",
      "action": "Return to the same silhouette with a sprout",
      "copy": "Make room to grow",
      "transition": "Hold through the end",
      "sound": "One quiet cue at the reveal"
    }
  ]
}
```

## Review checks

- Scene IDs are unique. The first scene starts at frame 0, each scene has a positive length, adjacent boundaries match, and the final end equals `durationFrames`.
- Every scene earns its place. A claim has visible proof or an identified evidence gap. Scratch text has reading time and the ending has an intentional hold.
- Present a readable scene list with each ID, start and end, action, provisional copy, and audio intent. Show frame-derived timecodes. If you maintain separate editorial notes, derive or update their displayed ranges from the timeline.
- Make changes to cut boundaries here. Use the same scene IDs and frame intervals for the storyboard, animatic, style frames, and production.
