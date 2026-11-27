import { fonts } from './manifest.mjs'

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const html = value => String(value).replace(/[&<>"']/g, character => entities[character])
export const scriptJson = value => JSON.stringify(value).replaceAll('<', '\\u003c')
export const basePose = { x: 0, y: 0, scale: 1, opacity: 1 }
export const grayscale = {
  palette: { surface: '#f3f2ef', ink: '#262626', muted: '#d6d5d1', accent: '#737370', accentInk: '#ffffff' },
  font: 'sans',
}
export const easing = {
  linear: 'linear',
  'ease-out': 'cubic-bezier(.333333,1,.666667,1)',
  'ease-in-out': 'cubic-bezier(.333333,0,.666667,1)',
}

export function canvas(beats) {
  return { width: 1000, height: 1000 * beats.height / beats.width }
}

export function poseAt(move, frame) {
  if (!move) return { x: 0, y: 0, scale: 1, opacity: 1 }
  const progress = Math.max(0, Math.min(1, (frame - move.start) / (move.end - move.start)))
  const amount = move.ease === 'ease-out' ? 1 - (1 - progress) ** 3
    : move.ease === 'ease-in-out' ? progress ** 2 * (3 - 2 * progress) : progress
  const mix = channel => move.from[channel] + amount * (move.to[channel] - move.from[channel])
  return { x: mix('x'), y: mix('y'), scale: mix('scale'), opacity: mix('opacity') }
}

export function transform(pose, box) {
  return `translate(${pose.x * box.width}px, ${pose.y * box.height}px) scale(${pose.scale})`
}

export function sceneSvg(manifest, scene, { style = grayscale, pose, idPrefix, exportMotion = false } = {}) {
  const box = canvas(manifest.beats)
  const layers = manifest.board[scene.id].layers.map(layer => {
    const x = layer.x * box.width
    const y = layer.y * box.height
    const w = layer.w * box.width
    const h = layer.h * box.height
    let graphic
    if (layer.kind === 'text') {
      const lines = (layer.text === '$copy' ? scene.copy : layer.text).split('\n')
      const size = layer.size * box.width
      const spans = lines.map((line, index) => `<tspan x="${x}" dy="${index ? size * 1.1 : 0}">${html(line)}</tspan>`)
      graphic = `<text x="${x}" y="${y}" text-anchor="${layer.align}" font-family="${fonts[style.font]}" font-size="${size}" font-weight="700">${spans.join('')}</text>`
    } else if (layer.kind === 'ellipse') {
      graphic = `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"/>`
    } else {
      graphic = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(layer.radius ?? 0) * box.width}"/>`
    }
    const move = manifest.motion?.[scene.id].moves.find(item => item.layer === layer.id)
    const layerPose = pose === 'entry' ? layer.entry ?? basePose
      : Number.isInteger(pose) ? poseAt(move, pose) : basePose
    const id = idPrefix ? ` id="${idPrefix}-${scene.id}-${layer.id}"` : ''
    const animation = exportMotion && move
      ? `;animation:${scene.id}-${layer.id} ${(move.end - move.start) / manifest.beats.fps}s ${easing[move.ease]} ${(scene.start + move.start) / manifest.beats.fps}s 1 both` : ''
    return `<g${id} data-art-layer="${layer.id}" fill="${style.palette[layer.color]}" style="transform-box:fill-box;transform-origin:center;transform:${transform(layerPose, box)};opacity:${layerPose.opacity}${animation}">${graphic}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box.width} ${box.height}" role="img" aria-label="${html(scene.label)}"><rect width="${box.width}" height="${box.height}" fill="${style.palette.surface}"/>${layers.join('')}</svg>`
}

export function timecode(frame, fps) {
  const minutes = Math.floor(frame / fps / 60)
  const seconds = Math.floor(frame / fps) % 60
  return [minutes, seconds, frame % fps].map(value => String(value).padStart(2, '0')).join(':')
}
