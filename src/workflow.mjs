import { createHash, randomUUID } from 'node:crypto'
import { cp, lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const baseline = join(root, 'baseline')
export const stages = [
  { id: 'concept', directory: '01-creative-concept', source: 'brief.md', title: 'Creative concept' },
  { id: 'beats', directory: '02-beat-sheet', source: 'beats.json', title: 'Beat sheet' },
  { id: 'storyboard', directory: '03-wireframe-storyboard', source: 'scenes.json', title: 'Wireframe storyboard' },
  { id: 'animatic', directory: '04-animated-wireframes', source: 'motion.json', title: 'Animated wireframes' },
  { id: 'style', directory: '05-style-frames', source: 'style.json', title: 'Style frames' },
  { id: 'production', directory: '06-production', source: 'production.json', title: 'Production' },
]
export const stageIds = stages.map(stage => stage.id)

export function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

export function slugPath(slug) {
  ensure(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug ?? ''), 'Use a lowercase video slug such as pocket-garden.')
  return join(root, 'videos', slug)
}

export async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error })
  }
}

export async function fileExists(path) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

export async function writeAtomic(path, contents) {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, contents, { flag: 'wx' })
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true })
  }
}

const ignored = name => name.startsWith('.') || name.endsWith('.tmp') || name === 'node_modules'

export function copyStageSources(from, to) {
  return cp(from, to, {
    recursive: true,
    filter: path => relative(from, path).split(sep).every(part => !ignored(part)),
  })
}

export async function createVideo(directory) {
  await mkdir(dirname(directory), { recursive: true })
  await mkdir(directory)
  try {
    await copyStageSources(baseline, directory)
  } catch (error) {
    await rm(directory, { recursive: true, force: true })
    throw error
  }
}

export function stageIndex(id) {
  const index = stageIds.indexOf(id)
  ensure(index !== -1, `Unknown stage "${id}". Choose ${stageIds.join(', ')}.`)
  return index
}

export function stagePath(directory, index) {
  return join(directory, stages[index].directory, stages[index].source)
}

async function hashDirectory(hash, directory, relative = '') {
  const entries = await readdir(join(directory, relative), { withFileTypes: true })
  entries.sort((a, b) => a.name < b.name ? -1 : Number(a.name > b.name))
  for (const entry of entries) {
    if (ignored(entry.name)) continue
    const name = relative ? `${relative}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      await hashDirectory(hash, directory, name)
      continue
    }
    ensure(entry.isFile(), `Stage input must be a regular file: ${join(directory, name)}.`)
    const content = await readFile(join(directory, name))
    hash.update(JSON.stringify([name, content.length])).update('\n').update(content)
  }
}

export async function inspect(directory) {
  ensure(await fileExists(directory), `Video folder does not exist: ${directory}`)
  const decisions = await readJson(join(directory, 'reviews.json'))
  ensure(Array.isArray(decisions) && decisions.every(decision =>
    stageIds.includes(decision?.stage) && ['approve', 'changes'].includes(decision.action)
      && /^[a-f0-9]{64}$/.test(decision.revision) && typeof decision.reviewer === 'string'
      && typeof decision.note === 'string' && typeof decision.at === 'string'
  ), 'reviews.json must be an array of valid review decisions.')
  let previousRevision = ''
  let approvedUpstream = true
  const results = []
  for (const [index, stage] of stages.entries()) {
    const hash = createHash('sha256').update(`video-starter:1:${stage.id}:${previousRevision}\n`)
    await hashDirectory(hash, join(directory, stage.directory))
    const revision = hash.digest('hex')
    const decision = decisions.findLast(item => item.stage === stage.id)
    const status = !approvedUpstream ? 'locked'
      : !decision ? 'pending'
        : decision.revision !== revision ? 'stale'
          : decision.action === 'approve' ? 'approved' : 'changes requested'
    results.push({ ...stage, index, revision, status, decision })
    previousRevision = revision
    approvedUpstream = status === 'approved'
  }
  return { stages: results, decisions }
}

export function requireUnlocked(state, index) {
  const upstream = state.stages.slice(0, index).find(stage => stage.status !== 'approved')
  ensure(!upstream, upstream && `Stage ${stages[index].id} is locked. Review ${upstream.id} first (${upstream.status}).`)
}

export async function recordDecision(directory, index, decision, validate) {
  ensure(resolve(directory) !== resolve(baseline), 'Duplicate baseline before recording decisions.')
  const lock = join(directory, '.review-lock')
  await mkdir(lock).catch(error => {
    if (error.code === 'EEXIST') throw new Error('A review write is in progress. Retry when it finishes.')
    throw error
  })
  try {
    const state = await inspect(directory)
    requireUnlocked(state, index)
    const stage = state.stages[index]
    ensure(decision.revision === stage.revision, 'The supplied revision differs from the current inputs. Generate and review a fresh preview.')
    ensure(decision.reviewer.trim() && decision.note.trim(), 'Enter the reviewer and their decision note.')
    if (decision.action === 'approve') await validate()
    const current = await inspect(directory)
    ensure(current.stages[index].revision === stage.revision, 'Inputs changed during review validation. Generate a fresh preview.')
    const entry = { stage: stage.id, ...decision, at: new Date().toISOString() }
    await writeAtomic(join(directory, 'reviews.json'), JSON.stringify([...current.decisions, entry], null, 2) + '\n')
  } finally {
    await rm(lock, { recursive: true, force: true })
  }
}
