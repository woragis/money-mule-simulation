/**
 * Gera cenários sintéticos grandes para o Money Mule Detector.
 *
 * Uso:
 *   npm run generate:scenario
 *   npm run generate:scenario -- --seed 42 --poor 70 --mules 20
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Account, TransactionData, Transfer } from '../src/types.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))

interface GeneratorOptions {
  seed: number
  poorCount: number
  muleCount: number
  backgroundTransfers: number
  outputPath: string
}

interface ParsedArgs {
  seed: number
  poorCount: number
  muleCount: number
  backgroundTransfers: number
  outputPath: string
}

const POOR_NAMES = [
  'Maria',
  'João',
  'Ana',
  'Pedro',
  'Lucia',
  'Carlos',
  'Fernanda',
  'Rafael',
  'Juliana',
  'Bruno',
  'Camila',
  'Diego',
  'Patricia',
  'Lucas',
  'Amanda',
  'Felipe',
  'Beatriz',
  'Gustavo',
  'Renata',
  'Tiago',
]

const RICH_NAMES = [
  'Holdings Atlas',
  'Invest Prime',
  'Capital Nexus',
  'Grupo Horizonte',
  'Vertex Assets',
]

function mulberry32(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), t | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min
}

function pickMany<T>(rng: () => number, items: T[], count: number): T[] {
  const copy = [...items]
  const picked: T[] = []

  for (let index = 0; index < count && copy.length > 0; index += 1) {
    const slot = randInt(rng, 0, copy.length - 1)
    picked.push(copy.splice(slot, 1)[0])
  }

  return picked
}

function shuffle<T>(rng: () => number, items: T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = randInt(rng, 0, index)
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function generateScenario(options: GeneratorOptions): TransactionData {
  const rng = mulberry32(options.seed)
  const transfers: Transfer[] = []

  const poorAccounts: Account[] = Array.from({ length: options.poorCount }, (_, index) => {
    const balance = randInt(rng, 120, 2800)
    const name = POOR_NAMES[index % POOR_NAMES.length]
    return {
      id: `P${String(index + 1).padStart(3, '0')}`,
      label: `${name} · ${formatMoney(balance)}`,
      type: 'normal',
      profile: 'poor',
      balance,
    }
  })

  const richPool = shuffle(rng, RICH_NAMES).slice(0, 2)
  const richAccounts: Account[] = richPool.map((name, index) => ({
    id: `R${index + 1}`,
    label: `${name} · ${formatMoney(randInt(rng, 120_000, 420_000))}`,
    type: 'criminal' as const,
    profile: 'rich' as const,
    balance: randInt(rng, 120_000, 420_000),
  }))

  const [sender, recipient] = shuffle(rng, richAccounts)
  sender.isRoot = true
  const muleCandidates = shuffle(rng, poorAccounts)
  const muleCount = Math.min(options.muleCount, muleCandidates.length - 5)
  const mules = muleCandidates.slice(0, muleCount).map((account) => ({
    ...account,
    type: 'mule' as const,
    label: `${account.label.split(' · ')[0]} (mula) · ${formatMoney(account.balance ?? 0)}`,
  }))

  const normals = muleCandidates.slice(muleCount).map((account) => ({ ...account }))
  const accounts: Account[] = [sender, recipient, ...mules, ...normals]

  const layers: string[][] = []
  const layerSize = Math.max(2, Math.ceil(mules.length / 4))

  for (let index = 0; index < mules.length; index += layerSize) {
    layers.push(mules.slice(index, index + layerSize).map((mule) => mule.id))
  }

  const firstLayer = layers[0] ?? []
  for (const muleId of firstLayer) {
    transfers.push({
      from: sender.id,
      to: muleId,
      amount: randInt(rng, 6000, 18000),
      minutes: randInt(rng, 3, 12),
    })
  }

  for (let layerIndex = 0; layerIndex < layers.length - 1; layerIndex += 1) {
    const current = layers[layerIndex]
    const next = layers[layerIndex + 1]

    for (const nextId of next) {
      const fromId = current[randInt(rng, 0, current.length - 1)]
      transfers.push({
        from: fromId,
        to: nextId,
        amount: randInt(rng, 4500, 14000),
        minutes: randInt(rng, 5, 18),
      })
    }

    if (current.length > 1 && rng() > 0.35) {
      transfers.push({
        from: current[0],
        to: current[randInt(rng, 1, current.length - 1)],
        amount: randInt(rng, 2000, 6000),
        minutes: randInt(rng, 6, 15),
      })
    }
  }

  const lastLayer = layers[layers.length - 1] ?? [mules[mules.length - 1]?.id].filter(Boolean)
  for (const muleId of lastLayer) {
    if (!muleId) continue
    transfers.push({
      from: muleId,
      to: recipient.id,
      amount: randInt(rng, 8000, 22000),
      minutes: randInt(rng, 8, 22),
    })
  }

  if (rng() > 0.4) {
    transfers.push({
      from: recipient.id,
      to: sender.id,
      amount: randInt(rng, 10000, 30000),
      minutes: randInt(rng, 15, 35),
    })
  }

  for (let index = 0; index < options.backgroundTransfers; index += 1) {
    const from = normals[randInt(rng, 0, normals.length - 1)]
    const to = normals[randInt(rng, 0, normals.length - 1)]
    if (!from || !to || from.id === to.id) continue

    transfers.push({
      from: from.id,
      to: to.id,
      amount: randInt(rng, 40, 900),
      minutes: randInt(rng, 1440, 12000),
    })
  }

  const avgMuleMinutes = Math.round(
    transfers
      .filter((transfer) => mules.some((mule) => mule.id === transfer.from || mule.id === transfer.to))
      .reduce((sum, transfer) => sum + transfer.minutes, 0) /
      Math.max(
        transfers.filter((transfer) => mules.some((mule) => mule.id === transfer.from || mule.id === transfer.to))
          .length,
        1,
      ),
  )

  return {
    accounts,
    transfers,
    testAccount: {
      id: 'NEW',
      label: 'Conta nova suspeita',
      inCount: randInt(rng, 70, 110),
      outCount: randInt(rng, 68, 108),
      avgMinutes: Math.max(5, avgMuleMinutes - randInt(rng, 0, 3)),
    },
  }
}

function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    seed: Date.now(),
    poorCount: 60,
    muleCount: 16,
    backgroundTransfers: 180,
    outputPath: resolve(__dirname, '../src/data/generated/large-network.json'),
  }

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = argv[index + 1]

    if (arg === '--seed' && next) {
      parsed.seed = Number(next)
      index += 1
    } else if (arg === '--poor' && next) {
      parsed.poorCount = Number(next)
      index += 1
    } else if (arg === '--mules' && next) {
      parsed.muleCount = Number(next)
      index += 1
    } else if (arg === '--background' && next) {
      parsed.backgroundTransfers = Number(next)
      index += 1
    } else if (arg === '--out' && next) {
      parsed.outputPath = resolve(process.cwd(), next)
      index += 1
    }
  }

  return parsed
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const data = generateScenario(args)

  mkdirSync(dirname(args.outputPath), { recursive: true })
  writeFileSync(args.outputPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')

  const muleCount = data.accounts.filter((account) => account.type === 'mule').length
  const richCount = data.accounts.filter((account) => account.profile === 'rich').length
  const poorCount = data.accounts.filter((account) => account.profile === 'poor').length

  console.log(`Cenário gerado em ${args.outputPath}`)
  console.log(`- seed: ${args.seed}`)
  console.log(`- contas: ${data.accounts.length} (${richCount} ricas, ${muleCount} mulas, ${poorCount} pobres)`)
  console.log(`- transferências: ${data.transfers.length}`)
  console.log(`- remetente rico: ${data.accounts[0]?.label}`)
  console.log(`- destinatário rico: ${data.accounts[1]?.label}`)
}

main()
