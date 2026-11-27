import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { loadManifest } from './manifest.mjs'
import { buildProduction, outputFor, renderProduction } from './production.mjs'
import { makeReview, writeDemo } from './review.mjs'
import {
  baseline, createVideo, ensure, fileExists, inspect, recordDecision,
  requireUnlocked, root, slugPath, stageIds, stageIndex, stages, writeAtomic,
} from './workflow.mjs'

const help = `Agent Video Starter

  npm run video -- demo
  npm run video -- new <slug>
  npm run video -- status <slug> [--json]
  npm run video -- check <slug> [stage]
  npm run video -- preview <slug> [stage]
  npm run video -- approve <slug> <stage> --revision <sha256> --by <reviewer> --note <decision>
  npm run video -- request-changes <slug> <stage> --revision <sha256> --by <reviewer> --note <feedback>
  npm run video -- build <slug>
  npm run video -- render <slug>

Stages: ${stageIds.join(', ')}
Without a stage argument, check and preview use the earliest unapproved stage.`

async function main(args) {
  const [command, ...rest] = args
  if (!command || command === 'help' || command === '--help') {
    console.log(help)
    return
  }
  const options = {
    status: { json: { type: 'boolean' } },
    approve: { revision: { type: 'string' }, by: { type: 'string' }, note: { type: 'string' } },
    'request-changes': { revision: { type: 'string' }, by: { type: 'string' }, note: { type: 'string' } },
  }
  const { positionals, values } = parseArgs({ args: rest, options: options[command] ?? {}, allowPositionals: true })
  const [slug, stageName] = positionals
  if (command === 'demo') {
    ensure(positionals.length === 0, 'Demo takes no arguments.')
    const output = join(root, '.review', 'demo')
    await writeDemo(output, await loadManifest(baseline, 4), stages.slice(0, 5))
    console.log(join(output, 'index.html'))
    return
  }
  ensure(['new', 'status', 'check', 'preview', 'approve', 'request-changes', 'build', 'render'].includes(command),
    `Unknown command "${command}". Run the help command for usage.`)
  const stageOption = ['check', 'preview', 'approve', 'request-changes'].includes(command)
  ensure(positionals.length <= (stageOption ? 2 : 1), 'Too many arguments.')
  const directory = slugPath(slug)
  if (command === 'new') {
    await createVideo(directory)
    console.log(`Created ${directory}. Start with the creative brief and session.md.`)
    return
  }

  const state = await inspect(directory)
  const next = state.stages.find(stage => stage.status !== 'approved')
  if (command === 'status') {
    if (values.json) {
      console.log(JSON.stringify({ activeStage: next?.id ?? null, ...state }, null, 2))
    } else {
      for (const stage of state.stages) {
        console.log(`${stage.id.padEnd(11)} ${stage.status.padEnd(18)} ${stage.revision}`)
        if (stage.decision) console.log(`  Last decision from ${stage.decision.reviewer}: ${stage.decision.note}`)
      }
      console.log(next ? `Active stage: ${next.id}` : 'All stages approved.')
    }
    return
  }

  if (['approve', 'request-changes'].includes(command)) {
    ensure(stageName && values.revision && values.by && values.note, 'Provide a stage, --revision, --by, and --note.')
    const index = stageIndex(stageName)
    await recordDecision(directory, index, {
      action: command === 'approve' ? 'approve' : 'changes',
      revision: values.revision,
      reviewer: values.by,
      note: values.note,
    }, async () => {
      await loadManifest(directory, index)
      if (stageName === 'production') await requireRender(directory, values.revision)
    })
    console.log(`Recorded ${command} for ${stageName}.`)
    return
  }

  const index = ['build', 'render'].includes(command) ? stageIndex('production')
    : stageName ? stageIndex(stageName) : next?.index ?? stages.length - 1
  const stage = state.stages[index]
  if (command !== 'check') requireUnlocked(state, index)
  const manifest = await loadManifest(directory, index)
  if (command === 'check') {
    console.log(`Valid through ${stage.id}.`)
    return
  }
  const verifySource = async () => {
    const current = await inspect(directory)
    requireUnlocked(current, index)
    ensure(current.stages[index].revision === stage.revision, 'Inputs changed during generation. Run the command again for the new revision.')
  }
  if (command === 'build') {
    const composition = await buildProduction(directory, manifest, stage.revision)
    await verifySource()
    console.log(composition)
    return
  }
  if (command === 'render') {
    console.log(await renderProduction(directory, manifest, stage.revision, verifySource))
  }
  if (stage.id === 'production') await requireRender(directory, stage.revision)
  await verifySource()
  const output = join(directory, '.review', stage.id + '.html')
  await writeAtomic(output, makeReview(manifest, stage))
  console.log(output)
}

async function requireRender(directory, revision) {
  ensure(await fileExists(outputFor(directory, revision)), 'Render this production revision before final review.')
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
