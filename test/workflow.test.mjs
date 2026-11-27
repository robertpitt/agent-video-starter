import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { loadManifest } from '../src/manifest.mjs'
import { buildProduction } from '../src/production.mjs'
import { makeReview } from '../src/review.mjs'
import { baseline, createVideo, inspect, recordDecision, requireUnlocked, root, stagePath } from '../src/workflow.mjs'

async function scratch(t) {
  const folder = await mkdtemp(join(tmpdir(), 'agent-video-starter-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  return folder
}

async function fixture(t) {
  const directory = join(await scratch(t), 'test-video')
  await createVideo(directory)
  return directory
}

async function review(directory, index, action = 'approve', revision) {
  const state = await inspect(directory)
  await recordDecision(directory, index, {
    action, revision: revision ?? state.stages[index].revision, reviewer: 'Fixture reviewer', note: 'Test decision',
  }, () => loadManifest(directory, index))
}

test('approval opens one stage and preserves draft revisions across changes', async t => {
  const directory = await fixture(t)
  let state = await inspect(directory)
  assert.deepEqual(state.stages.map(stage => stage.status), ['pending', ...Array(5).fill('locked')])
  assert.throws(() => requireUnlocked(state, 5), /Review concept first/)
  await assert.rejects(() => review(directory, 1), /locked/)
  await review(directory, 0, 'changes')
  assert.equal((await inspect(directory)).stages[0].status, 'changes requested')
  await review(directory, 0)
  await review(directory, 1)
  state = await inspect(directory)
  assert.equal(state.stages[2].status, 'pending')
  const oldConcept = state.stages[0].revision
  const oldBeats = state.stages[1].revision
  const beatsBefore = await readFile(stagePath(directory, 1), 'utf8')
  await writeFile(stagePath(directory, 0), '# Revised opening\n')
  await assert.rejects(() => review(directory, 0, 'approve', oldConcept), /differs/)
  state = await inspect(directory)
  assert.equal(state.stages[0].status, 'stale')
  assert.equal(state.stages[1].status, 'locked')
  assert.notEqual(state.stages[1].revision, oldBeats)
  assert.equal(await readFile(stagePath(directory, 1), 'utf8'), beatsBefore)
  await review(directory, 0)
  state = await inspect(directory)
  assert.equal(state.stages[1].status, 'stale')
  assert.equal(state.decisions.length, 4)
})

test('a style revision preserves animatic approval and locks production', async t => {
  const directory = await fixture(t)
  for (let index = 0; index <= 4; index++) await review(directory, index)
  const before = await inspect(directory)
  assert.doesNotThrow(() => requireUnlocked(before, 5))
  const path = stagePath(directory, 4)
  const style = JSON.parse(await readFile(path, 'utf8'))
  style.palette.accent = '#123456'
  await writeFile(path, JSON.stringify(style))
  const after = await inspect(directory)
  assert.equal(after.stages[3].status, 'approved')
  assert.equal(after.stages[3].revision, before.stages[3].revision)
  assert.equal(after.stages[4].status, 'stale')
  assert.equal(after.stages[5].status, 'locked')
})

test('concurrent review commands cannot overwrite one another', async t => {
  const directory = await fixture(t)
  const revision = (await inspect(directory)).stages[0].revision
  const decision = { action: 'approve', revision, reviewer: 'Fixture reviewer', note: 'Test decision' }
  let started
  let finish
  const validating = new Promise(resolve => { started = resolve })
  const release = new Promise(resolve => { finish = resolve })
  const first = recordDecision(directory, 0, decision, () => {
    started()
    return release
  })
  await validating
  try {
    await assert.rejects(() => recordDecision(directory, 0, decision, async () => {}), /in progress/)
  } finally {
    finish()
    await first
  }
  assert.equal((await inspect(directory)).decisions.length, 1)
})

test('timing and layer edits are checked at their owning stage', async t => {
  const directory = await fixture(t)
  const beatsFile = stagePath(directory, 1)
  const beatsSource = await readFile(beatsFile, 'utf8')
  const beats = JSON.parse(beatsSource)
  beats.scenes[1].start++
  await writeFile(beatsFile, JSON.stringify(beats))
  await assert.rejects(() => loadManifest(directory, 1), /must start at frame 66/)
  await writeFile(beatsFile, beatsSource)
  const motionFile = stagePath(directory, 3)
  const motion = JSON.parse(await readFile(motionFile, 'utf8'))
  motion.S02.moves[0].layer = 'missing-layer'
  await writeFile(motionFile, JSON.stringify(motion))
  await loadManifest(directory, 2)
  await assert.rejects(() => loadManifest(directory, 3), /unknown layer/)
})

test('review markup safely displays copy and derives motion from storyboard poses', async t => {
  const directory = await fixture(t)
  const beatsFile = stagePath(directory, 1)
  const beats = JSON.parse(await readFile(beatsFile, 'utf8'))
  beats.scenes[0].copy = '</script><img src=x onerror=alert(1)>'
  await writeFile(beatsFile, JSON.stringify(beats))
  const manifest = await loadManifest(directory, 3)
  assert.equal(manifest.motion.S01.moves[0].from.y, manifest.board.S01.layers.find(layer => layer.id === 'seed').entry.y)
  const { stages } = await inspect(directory)
  const page = makeReview(manifest, stages[3])
  assert.doesNotMatch(page, /<img src=x/)
  assert.match(page, /&lt;\/script&gt;/)
  assert.match(page, /\\u003c\/script>/)
  assert.match(page, new RegExp(stages[3].revision))
})

test('production stages local assets and derives exact clip boundaries', async t => {
  const directory = await fixture(t)
  const production = {
    assets: { 'original/icon.svg': { source: 'Test SVG', rights: 'Original work' } },
    media: [{ kind: 'image', file: 'original/icon.svg', start: 66, end: 144, x: .1, y: .1, w: .2, h: .2 }],
  }
  await writeFile(stagePath(directory, 5), JSON.stringify(production))
  await assert.rejects(() => loadManifest(directory, 5), /Missing production asset/)
  const asset = '06-production/assets/original'
  await mkdir(join(directory, asset))
  await writeFile(join(directory, asset, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
  const manifest = await loadManifest(directory, 5)
  const state = await inspect(directory)
  const generated = await buildProduction(directory, manifest, state.stages[5].revision)
  const source = await readFile(join(generated, 'index.html'), 'utf8')
  assert.match(source, /data-duration="12" data-fps="30"/)
  assert.match(source, /id="S02" class="clip scene" data-start="2.2"\s+data-duration="2.6"/)
  assert.match(source, /id="asset-1" class="clip" data-start="2.2" data-duration="2.6"/)
  assert.match(await readFile(join(generated, 'assets/original/icon.svg'), 'utf8'), /<svg/)
})

test('the CLI supports a clean checkout and a fresh agent session', async t => {
  const checkout = await scratch(t)
  await cp(baseline, join(checkout, 'baseline'), { recursive: true })
  await cp(join(root, 'src'), join(checkout, 'src'), { recursive: true })
  const run = (...args) => execFileSync(process.execPath, [join(checkout, 'src', 'cli.mjs'), ...args],
    { cwd: checkout, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  assert.match(run('demo'), /index.html$/)
  run('new', 'fresh-video')
  assert.throws(() => run('new', 'fresh-video'), /EEXIST/)
  assert.throws(() => run('build', 'fresh-video'), /production is locked/)
  assert.match(run('preview', 'fresh-video'), /concept.html$/)
  const first = JSON.parse(run('status', 'fresh-video', '--json'))
  assert.equal(first.activeStage, 'concept')
  run('approve', 'fresh-video', 'concept', '--revision', first.stages[0].revision,
    '--by', 'Fixture reviewer', '--note', 'Test decision')
  const resumed = JSON.parse(run('status', 'fresh-video', '--json'))
  assert.equal(resumed.activeStage, 'beats')
  assert.match(run('preview', 'fresh-video'), /beats.html$/)
})
