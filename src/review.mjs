import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { html, scriptJson, sceneSvg, canvas, poseAt, transform, timecode } from './visuals.mjs'
import { writeAtomic } from './workflow.mjs'
import { colors } from './manifest.mjs'

const css = await readFile(new URL('./review.css', import.meta.url), 'utf8')
const player = await readFile(new URL('./player.js', import.meta.url), 'utf8')

function page({ title, subtitle, intro = '', link, body, script = '' }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${html(title)}</title>
<style>${css}</style></head><body><header>${link ? '<a href="index.html">← All example stages</a>' : ''}
<h1>${html(title)}</h1><p class="subtitle">${html(subtitle)}</p>${intro}</header>
<main>${body}</main><footer>Agent Video Starter</footer>${script}</body></html>\n`
}

function notes(entries) {
  return `<dl class="notes">${entries.map(([label, value]) => `<div><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`).join('')}</dl>`
}

function sceneHeading(beat, fps) {
  return `<div class="metadata"><span class="eyebrow">${beat.id}</span>
<span>${timecode(beat.start, fps)}–${timecode(beat.end, fps)}</span></div><h2>${html(beat.label)}</h2>`
}

function poses(manifest, beat) {
  return `<div class="poses"><figure>${sceneSvg(manifest, beat, { pose: 'entry' })}<figcaption>Entry pose</figcaption></figure>
<figure>${sceneSvg(manifest, beat)}<figcaption>End pose</figcaption></figure></div>`
}

function beatCards(manifest, storyboard) {
  const { beats, board } = manifest
  return `<div class="grid">${beats.scenes.map(beat => `<article class="card">${sceneHeading(beat, beats.fps)}
${storyboard ? poses(manifest, beat) : ''}
${notes([
    ['Intent', beat.intent], ['Copy', beat.copy || '—'], ['Action', beat.action], ['Camera', beat.camera],
    ['Transition', beat.transition], ['Sound', beat.sound], ...(storyboard ? [['Continuity', board[beat.id].continuity]] : []),
  ])}</article>`).join('')}</div>`
}

function animatic(manifest) {
  const { beats, motion } = manifest
  const { scenes, fps, durationFrames } = beats
  const body = `<div class="player-layout"><section aria-label="Animatic player">
<div id="screen">${scenes.map((scene, index) =>
    sceneSvg(manifest, scene, { pose: 0 }).replace('<svg ', `<svg data-scene="${scene.id}"${index ? ' hidden' : ''} `)).join('')}</div>
<div class="controls"><div class="control-row"><button id="play" type="button">Play</button>
<label>Speed <select id="speed"><option value="0.5">½×</option><option selected value="1">1×</option><option value="1.5">1½×</option><option value="2">2×</option></select></label>
<label><input id="sound" type="checkbox"> Cue clicks</label>
<output id="timecode" for="playhead">${timecode(0, fps)}</output><span class="metadata">/ ${timecode(durationFrames, fps)}</span></div>
<label for="playhead" class="metadata">Scrub by frame</label>
<input id="playhead" type="range" min="0" max="${durationFrames - 1}" step="1" value="0" list="cue-markers">
<datalist id="cue-markers">${scenes.flatMap(scene => [scene.start, ...motion[scene.id].cues.map(frame => scene.start + frame)]).map(frame => `<option value="${frame}"></option>`).join('')}</datalist>
<p id="scene-description" aria-live="polite"></p></div></section>
<nav aria-label="Jump to scene" class="player-list"><h2>Scenes</h2>${scenes.map(scene => `<button type="button" data-jump="${scene.start}"><span class="eyebrow">${scene.id}</span> ${html(scene.label)} <span class="metadata">${timecode(scene.start, fps)}</span></button>`).join('')}
<p class="metadata">${fps} fps${beats.bpm ? ` · ${beats.bpm} BPM reference` : ''}</p></nav></div>`
  const script = `<script id="player-data" type="application/json">${scriptJson({ scenes, fps, durationFrames, motion, box: canvas(beats) })}</script>
<script>${poseAt.toString()}\n${transform.toString()}\n${timecode.toString()}\n${player}</script>`
  return { body, script }
}

function styleCards(manifest) {
  const { beats, style } = manifest
  return `<p>${html(style.direction)}</p><ul class="palette">${colors.map(role =>
    `<li><span style="background:${style.palette[role]}"></span>${html(role)} ${style.palette[role]}</li>`).join('')}</ul>
<div class="grid">${style.frames.map(selection => {
    const scene = beats.scenes.find(beat => beat.id === selection.scene)
    return `<article class="card">${sceneHeading(scene, beats.fps)}
<figure>${sceneSvg(manifest, scene, { style, pose: selection.frame })}
<figcaption>${timecode(scene.start + selection.frame, beats.fps)} · ${html(selection.note)}</figcaption></figure></article>`
  }).join('')}</div>`
}

export function makeReview(manifest, stage, { demo = false } = {}) {
  const title = stage.title
  const subtitle = manifest.beats?.title ?? (demo ? 'Pocket Garden' : 'Creative brief')
  const intro = demo ? '<p class="notice">Example draft for exploration. All project approvals start empty.</p>'
    : `<p class="revision"><strong>Review revision</strong> <code>${stage.revision}</code> · ${stage.status}</p>`
  let result
  switch (stage.id) {
    case 'concept': result = { body: `<pre class="brief">${html(manifest.brief.trim())}</pre>` }; break
    case 'beats': result = { body: beatCards(manifest, false) }; break
    case 'storyboard': result = { body: beatCards(manifest, true) }; break
    case 'animatic': result = animatic(manifest); break
    case 'style': result = { body: styleCards(manifest) }; break
    case 'production': result = { body: `<figure><video controls preload="metadata" style="max-width:100%;max-height:70vh" src="production/${stage.revision}/video.mp4"></video>
<figcaption>${manifest.beats.width} × ${manifest.beats.height} · ${manifest.beats.fps} fps · ${timecode(manifest.beats.durationFrames, manifest.beats.fps)}</figcaption></figure>
<p><a href="production/${stage.revision}/video.mp4">Open MP4</a></p>` }; break
  }
  return page({ title, subtitle, intro, link: demo, ...result })
}

export async function writeDemo(directory, manifest, stages) {
  for (const stage of stages) {
    await writeAtomic(join(directory, stage.id + '.html'), makeReview(manifest, stage, { demo: true }))
  }
  const blocks = [
    'Message, audience and creative direction.',
    'Narrative order and frame ranges.',
    'Composition, entry and end poses, and continuity notes.',
    'A scrubbable grayscale cut with optional cue clicks.',
    'Key moments with a shared palette and typography.',
  ]
  const body = `<div class="grid">${stages.map((stage, index) => `<article class="card">
<h2><a href="${stage.id}.html">${stage.title}</a></h2><p>${blocks[index]}</p></article>`).join('')}</div>`
  await writeAtomic(join(directory, 'index.html'), page({
    title: 'Pocket Garden',
    subtitle: 'An example project from creative concept to style frames.',
    intro: '<p class="notice">Example draft for exploration. All project approvals start empty.</p>',
    body,
  }))
}
