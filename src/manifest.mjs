import { lstat, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ensure, readJson, stagePath } from './workflow.mjs'

const slug = /^[a-z][a-z0-9-]*$/
const sceneId = /^S[0-9]{2,}$/
const hex = /^#[0-9a-f]{6}$/i
const assetName = /^[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)*\.[a-z0-9]+$/i
const unit = value => Number.isFinite(value) && value >= 0 && value <= 1
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max
const nonempty = value => typeof value === 'string' && value.trim().length > 0
const object = value => value && typeof value === 'object' && !Array.isArray(value)

export const colors = ['surface', 'ink', 'muted', 'accent', 'accentInk']
export const fonts = {
  sans: 'system-ui, sans-serif',
  serif: 'Georgia, serif',
  mono: 'ui-monospace, monospace',
}

function validatePose(pose, label) {
  ensure(object(pose) && [pose.x, pose.y].every(value => Number.isFinite(value) && Math.abs(value) <= 2)
    && Number.isFinite(pose.scale) && pose.scale > 0 && pose.scale <= 4 && unit(pose.opacity),
  `${label} needs x/y offsets, scale and opacity.`)
}

function unique(values, label) {
  ensure(new Set(values).size === values.length, `${label} must be unique.`)
}

function validateBeats(beats) {
  ensure(object(beats) && nonempty(beats.title), 'Beat sheet needs a title.')
  ensure(integer(beats.fps, 1, 120), 'fps must be an integer from 1 to 120.')
  ensure([beats.width, beats.height].every(value => integer(value, 2, 7680) && value % 2 === 0),
    'width and height must be even integers from 2 to 7680.')
  ensure(integer(beats.durationFrames, 1, Number.MAX_SAFE_INTEGER), 'durationFrames must be a positive integer.')
  ensure(beats.bpm === null || integer(beats.bpm, 30, 300), 'bpm must be null or an integer from 30 to 300.')
  ensure(Array.isArray(beats.scenes) && beats.scenes.length > 0, 'Add at least one scene.')
  let cursor = 0
  for (const scene of beats.scenes) {
    ensure(object(scene) && sceneId.test(scene.id ?? ''), 'Every scene needs an ID like S01.')
    ensure(scene.start === cursor && integer(scene.end, cursor + 1, beats.durationFrames),
      `${scene.id} must start at frame ${cursor} and end within the duration.`)
    ensure([scene.label, scene.intent, scene.action, scene.camera, scene.transition, scene.sound].every(nonempty)
      && typeof scene.copy === 'string', `${scene.id} needs label, intent, action, camera, transition, sound and copy.`)
    cursor = scene.end
  }
  unique(beats.scenes.map(scene => scene.id), 'Scene IDs')
  ensure(cursor === beats.durationFrames, 'Last scene end must equal durationFrames.')
}

function checkSceneKeys(records, beats, label) {
  ensure(object(records), `${label} must be an object keyed by scene ID.`)
  const expected = new Set(beats.scenes.map(scene => scene.id))
  ensure(Object.keys(records).length === expected.size && Object.keys(records).every(id => expected.has(id)),
    `${label} must match the beat sheet scene IDs exactly.`)
}

function validateStoryboard(board, beats) {
  checkSceneKeys(board, beats, 'Storyboard')
  for (const [id, scene] of Object.entries(board)) {
    ensure(object(scene) && nonempty(scene.continuity) && Array.isArray(scene.layers) && scene.layers.length,
      `${id} needs continuity notes and at least one layer.`)
    for (const layer of scene.layers) {
      ensure(object(layer) && slug.test(layer.id ?? ''), `${id} has a layer without a lowercase ID.`)
      const label = `${id}/${layer.id}`
      ensure(['rect', 'ellipse', 'text'].includes(layer.kind), `${label} kind must be rect, ellipse or text.`)
      ensure([layer.x, layer.y].every(unit) && colors.includes(layer.color), `${label} needs normalized x/y and a color role.`)
      if (layer.entry !== undefined) validatePose(layer.entry, label)
      if (layer.kind === 'text') {
        ensure((nonempty(layer.text) || layer.text === '') && (layer.size > 0 && unit(layer.size))
          && ['start', 'middle', 'end'].includes(layer.align), `${label} needs text, size and alignment.`)
      } else {
        ensure([layer.w, layer.h].every(value => unit(value) && value > 0)
          && layer.x + layer.w <= 1.000001 && layer.y + layer.h <= 1.000001,
        `${label} geometry must fit inside the frame.`)
        ensure(layer.radius === undefined || unit(layer.radius), `${label} radius must be normalized.`)
      }
    }
    unique(scene.layers.map(layer => layer.id), `${id} layer IDs`)
  }
}

function validateMotion(motion, board, beats) {
  checkSceneKeys(motion, beats, 'Motion')
  for (const scene of beats.scenes) {
    const item = motion[scene.id]
    const length = scene.end - scene.start
    ensure(object(item) && Array.isArray(item.moves) && Array.isArray(item.cues), `${scene.id} needs moves and cues arrays.`)
    ensure(item.cues.every(frame => integer(frame, 0, length - 1)), `${scene.id} cue frames must be inside the scene.`)
    unique(item.cues, `${scene.id} cue frames`)
    for (const move of item.moves) {
      ensure(object(move) && board[scene.id].layers.some(layer => layer.id === move.layer), `${scene.id} move targets an unknown layer.`)
      const label = `${scene.id}/${move.layer}`
      ensure(integer(move.start, 0, length - 2) && integer(move.end, move.start + 1, length - 1)
        && ['linear', 'ease-out', 'ease-in-out'].includes(move.ease), `${label} move has invalid frames or easing.`)
      if (move.from !== undefined) validatePose(move.from, label)
      if (move.to !== undefined) validatePose(move.to, label)
    }
    unique(item.moves.map(move => move.layer), `${scene.id} move targets`)
  }
}

function validateStyle(style, beats) {
  ensure(object(style) && object(style.palette) && colors.every(role => hex.test(style.palette[role] ?? '')),
    'Style needs a six-digit hex value for each color role.')
  ensure(Object.hasOwn(fonts, style.font) && nonempty(style.direction), 'Style needs a font family and visual direction.')
  ensure(Array.isArray(style.frames) && style.frames.length > 0, 'Choose at least one style frame.')
  for (const frame of style.frames) {
    const scene = beats.scenes.find(scene => scene.id === frame?.scene)
    ensure(scene && integer(frame.frame, 0, scene.end - scene.start - 1) && nonempty(frame.note),
      'Style frames need a known scene, an in-range local frame and a note.')
  }
  unique(style.frames.map(frame => `${frame.scene}/${frame.frame}`), 'Style frame selections')
}

async function validateProduction(directory, production, beats) {
  ensure(object(production) && object(production.assets) && Array.isArray(production.media),
    'Production needs an assets object and a media array.')
  const assets = join(directory, '06-production', 'assets')
  ensure((await lstat(assets)).isDirectory(), 'Production assets must be in a local directory.')
  const allowed = {
    audio: /\.(aac|m4a|mp3|ogg|wav)$/i,
    image: /\.(avif|jpe?g|png|svg|webp)$/i,
    video: /\.(mp4|webm)$/i,
  }
  const used = new Set()
  for (const clip of production.media) {
    ensure(object(clip) && Object.hasOwn(allowed, clip.kind) && typeof clip.file === 'string' && assetName.test(clip.file)
      && allowed[clip.kind].test(clip.file), 'Media needs an audio, image or video kind and a supported local asset file.')
    const label = clip.file
    ensure(integer(clip.start, 0, beats.durationFrames - 1) && integer(clip.end, clip.start + 1, beats.durationFrames),
      `${label} has an invalid frame range.`)
    if (clip.kind !== 'audio') {
      ensure([clip.x, clip.y].every(unit) && [clip.w, clip.h].every(value => unit(value) && value > 0)
        && clip.x + clip.w <= 1.000001 && clip.y + clip.h <= 1.000001, `${label} geometry must fit inside the frame.`)
    }
    if (clip.kind !== 'image') {
      ensure(unit(clip.volume), `${label} needs volume between 0 and 1.`)
    }
    used.add(label)
  }
  for (const file of used) ensure(Object.hasOwn(production.assets, file), `${file} needs source and rights notes.`)
  for (const file of Object.keys(production.assets)) {
    ensure(assetName.test(file), `Invalid asset path: ${file}.`)
    const asset = production.assets[file]
    ensure(object(asset) && nonempty(asset.source) && nonempty(asset.rights), `${file} needs source and rights notes.`)
    let path = assets
    const parts = file.split('/')
    for (const [index, part] of parts.entries()) {
      path = join(path, part)
      const stat = await lstat(path).catch(error => {
        if (error.code === 'ENOENT') throw new Error(`Missing production asset: ${file}.`)
        throw error
      })
      ensure(index < parts.length - 1 ? stat.isDirectory() : stat.isFile(), `${file} must be a regular local asset.`)
    }
  }
}

export async function loadManifest(directory, through) {
  const manifest = { brief: await readFile(stagePath(directory, 0), 'utf8') }
  ensure(nonempty(manifest.brief), 'Creative brief is empty.')
  const sources = [
    ['beats', validateBeats],
    ['board', data => validateStoryboard(data, manifest.beats)],
    ['motion', data => validateMotion(data, manifest.board, manifest.beats)],
    ['style', data => validateStyle(data, manifest.beats)],
    ['production', data => validateProduction(directory, data, manifest.beats)],
  ]
  for (const [index, [key, validate]] of sources.slice(0, through).entries()) {
    const data = await readJson(stagePath(directory, index + 1))
    await validate(data)
    manifest[key] = data
  }
  if (manifest.motion) {
    for (const [scene, item] of Object.entries(manifest.motion)) {
      for (const move of item.moves) {
        const layer = manifest.board[scene].layers.find(candidate => candidate.id === move.layer)
        move.from ??= layer.entry ?? { x: 0, y: 0, scale: 1, opacity: 1 }
        move.to ??= { x: 0, y: 0, scale: 1, opacity: 1 }
      }
    }
  }
  return manifest
}
