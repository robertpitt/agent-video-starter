import { execFile, spawn } from 'node:child_process'
import { copyFile, mkdir, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { canvas, sceneSvg, transform } from './visuals.mjs'
import { copyStageSources, ensure, fileExists, writeAtomic } from './workflow.mjs'

export const hyperframesVersion = '0.9.102'

function renderClip(clip, track, fps) {
  const timing = `id="asset-${track}" class="clip" data-start="${clip.start / fps}" data-duration="${(clip.end - clip.start) / fps}" data-track-index="${track}" src="assets/${clip.file}"`
  if (clip.kind === 'audio') return `<audio ${timing} data-volume="${clip.volume}"></audio>`
  const geometry = `style="position:absolute;left:${clip.x * 100}%;top:${clip.y * 100}%;width:${clip.w * 100}%;height:${clip.h * 100}%;object-fit:contain"`
  return clip.kind === 'image' ? `<img ${timing} ${geometry} alt="">`
    : `<video ${timing} ${geometry} data-volume="${clip.volume}" playsinline></video>`
}

export function hyperframesHtml(manifest) {
  const { beats, motion, style, production } = manifest
  const { fps, width, height, durationFrames, scenes } = beats
  const box = canvas(beats)
  const keyframes = scenes.flatMap(scene => motion[scene.id].moves.map(move => {
    const rule = pose => `transform:${transform(pose, box)};opacity:${pose.opacity}`
    return `@keyframes ${scene.id}-${move.layer} { from {${rule(move.from)}} to {${rule(move.to)}} }`
  })).join('\n')
  const visuals = scenes.map(scene => sceneSvg(manifest, scene, {
    style, pose: 0, idPrefix: 'layer', exportMotion: true,
  }).replace('<svg ', `<svg id="${scene.id}" class="clip scene" data-start="${scene.start / fps}"
    data-duration="${(scene.end - scene.start) / fps}" data-track-index="0" `)).join('\n')
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Video composition</title>
<style>
html, body, #root { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
#root { position: relative; background: ${style.palette.surface}; }
.scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
${keyframes}
</style></head>
<body>
<div id="root" data-composition-id="main" data-no-timeline data-start="0"
  data-duration="${durationFrames / fps}" data-fps="${fps}" data-width="${width}" data-height="${height}">
${visuals}
${production.media.map((clip, index) => renderClip(clip, index + 1, fps)).join('\n')}
</div>
</body></html>
`
}

export function outputFor(directory, revision) {
  return join(directory, '.review', 'production', revision, 'video.mp4')
}

export async function buildProduction(directory, manifest, revision) {
  const source = join(directory, '06-production')
  const target = join(dirname(outputFor(directory, revision)), 'composition')
  const custom = join(source, 'composition')
  await mkdir(target, { recursive: true })
  if (await fileExists(custom)) {
    ensure(await fileExists(join(custom, 'index.html')), 'Custom composition requires 06-production/composition/index.html.')
    await copyStageSources(custom, target)
  } else {
    await writeAtomic(join(target, 'index.html'), hyperframesHtml(manifest))
  }
  for (const file of Object.keys(manifest.production.assets)) {
    const asset = join(target, 'assets', file)
    await mkdir(dirname(asset), { recursive: true })
    await copyFile(join(source, 'assets', file), asset)
  }
  return target
}

function runHyperframes(args, cwd) {
  const cli = process.env.HYPERFRAMES_CLI
  const npm = process.env.npm_execpath
  const npmArgs = ['exec', '--yes', '--package', `hyperframes@${hyperframesVersion}`, '--', 'hyperframes', ...args]
  const command = cli || npm ? process.execPath : 'npx'
  const parameters = cli ? [resolve(cli), ...args] : npm ? [npm, ...npmArgs] : ['--yes', `hyperframes@${hyperframesVersion}`, ...args]
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, parameters, {
      cwd,
      stdio: 'inherit',
      env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
    })
    child.on('error', reject)
    child.on('exit', (code, signal) => {
      if (code === 0) resolveRun()
      else reject(new Error(`HyperFrames ${args[0]} failed (${signal ?? code}).`))
    })
  })
}

async function verifyVideo(path, beats) {
  const { stdout } = await promisify(execFile)('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height,avg_frame_rate,nb_frames', '-of', 'json', path,
  ])
  const [video] = JSON.parse(stdout).streams
  const [numerator, denominator] = video?.avg_frame_rate?.split('/').map(Number) ?? []
  ensure(video?.width === beats.width && video.height === beats.height
    && numerator === beats.fps * denominator && Number(video.nb_frames) === beats.durationFrames,
  `Rendered MP4 must match the approved ${beats.width}×${beats.height}, ${beats.fps} fps and ${beats.durationFrames} frames.`)
}

export async function renderProduction(directory, manifest, revision, verifySource = async () => {}) {
  const target = await buildProduction(directory, manifest, revision)
  await verifySource()
  const output = outputFor(directory, revision)
  const temporary = join(dirname(output), `render-${randomUUID()}.mp4`)
  try {
    await runHyperframes(['lint'], target)
    await runHyperframes(['render', '--fps', String(manifest.beats.fps), '--output', temporary], target)
    ensure(await fileExists(temporary), 'HyperFrames exited without producing an MP4.')
    await verifyVideo(temporary, manifest.beats)
    await verifySource()
    await rename(temporary, output)
  } finally {
    await rm(temporary, { force: true })
  }
  return output
}
