const model = JSON.parse(document.querySelector('#player-data').textContent)
const { fps, durationFrames, scenes, motion, box } = model
const slider = document.querySelector('#playhead')
const output = document.querySelector('#timecode')
const description = document.querySelector('#scene-description')
const play = document.querySelector('#play')
const speed = document.querySelector('#speed')
const sound = document.querySelector('#sound')
const items = [...document.querySelectorAll('[data-jump]')]
const frames = [...document.querySelectorAll('[data-scene]')]
const layers = frames.map(svg => new Map([...svg.querySelectorAll('[data-art-layer]')].map(layer => [layer.dataset.artLayer, layer])))
const cues = scenes.flatMap(scene => motion[scene.id].cues.map(frame => frame + scene.start))
const Audio = window.AudioContext || window.webkitAudioContext
let audio
let playing = false
let frame = 0
let sceneIndex = -1
let anchorTime = performance.now()
let anchorFrame = 0
let animationId
sound.disabled = !Audio || cues.length === 0

function tick() {
  if (!sound.checked || !audio || audio.state !== 'running') return
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  const now = audio.currentTime
  oscillator.frequency.value = 760
  gain.gain.setValueAtTime(0.08, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(now)
  oscillator.stop(now + 0.05)
}

function seek(next, withSound = false) {
  next = Math.max(0, Math.min(durationFrames - 1, next))
  if (withSound && cues.some(cue => cue > frame && cue <= next)) tick()
  frame = next
  const index = scenes.findIndex(scene => frame < scene.end)
  const scene = scenes[index]
  if (index !== sceneIndex) {
    frames.forEach((element, i) => { element.toggleAttribute('hidden', i !== index) })
    items.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'true' : 'false'))
    description.textContent = `${scene.id} · ${scene.label} — ${scene.action}`
    sceneIndex = index
  }
  for (const move of motion[scene.id].moves) {
    const element = layers[index].get(move.layer)
    const pose = poseAt(move, frame - scene.start)
    element.style.transform = transform(pose, box)
    element.style.opacity = pose.opacity
  }
  slider.value = frame
  slider.setAttribute('aria-valuetext', `Frame ${frame}, ${scene.label}`)
  output.textContent = timecode(frame, fps)
}

function reanchor() {
  anchorTime = performance.now()
  anchorFrame = frame
}

function pause() {
  playing = false
  cancelAnimationFrame(animationId)
  play.textContent = 'Play'
}

function advance(now) {
  if (!playing) return
  const next = anchorFrame + Math.max(0, Math.floor((now - anchorTime) * fps * Number(speed.value) / 1000))
  seek(next, true)
  if (next >= durationFrames - 1) pause()
  else animationId = requestAnimationFrame(advance)
}

play.addEventListener('click', () => {
  if (playing) {
    pause()
    return
  }
  if (frame === durationFrames - 1) seek(0)
  if (cues.includes(frame)) tick()
  reanchor()
  playing = true
  play.textContent = 'Pause'
  animationId = requestAnimationFrame(advance)
})
slider.addEventListener('input', () => {
  seek(Number(slider.value))
  reanchor()
})
items.forEach(button => button.addEventListener('click', () => {
  seek(Number(button.dataset.jump))
  reanchor()
}))
speed.addEventListener('change', reanchor)
sound.addEventListener('change', async () => {
  if (!sound.checked) return
  try {
    audio ??= new Audio()
    await audio.resume()
  } catch {
    sound.checked = false
    sound.disabled = true
  }
})
seek(0)
