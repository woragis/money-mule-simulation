import type { TransactionData } from '../types'

const X_GAP = 95
const Y_GAP = 58
const ORIGIN_X = -210
const ORIGIN_Y = -20
const NORMAL_X = 120
const NORMAL_Y = 150

export function computeLayout(data: TransactionData): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  const adjacency = new Map<string, string[]>()

  for (const transfer of data.transfers) {
    const next = adjacency.get(transfer.from) ?? []
    next.push(transfer.to)
    adjacency.set(transfer.from, next)
  }

  const criminals = data.accounts.filter((account) => account.type === 'criminal')
  const normals = data.accounts.filter((account) => account.type === 'normal')
  const layer = new Map<string, number>()
  const queue: string[] = []

  for (const criminal of criminals) {
    layer.set(criminal.id, 0)
    queue.push(criminal.id)
  }

  while (queue.length > 0) {
    const current = queue.shift()!
    const currentLayer = layer.get(current) ?? 0

    for (const target of adjacency.get(current) ?? []) {
      const account = data.accounts.find((item) => item.id === target)
      if (!account || account.type === 'normal' || layer.has(target)) continue
      layer.set(target, currentLayer + 1)
      queue.push(target)
    }
  }

  const layerBuckets = new Map<number, string[]>()
  for (const account of data.accounts) {
    if (account.type === 'normal') continue
    const bucket = layer.get(account.id) ?? (account.type === 'criminal' ? 0 : 1)
    const list = layerBuckets.get(bucket) ?? []
    list.push(account.id)
    layerBuckets.set(bucket, list)
  }

  for (const [depth, ids] of layerBuckets) {
    const spread = (ids.length - 1) * Y_GAP
    ids.forEach((id, index) => {
      positions.set(id, {
        x: ORIGIN_X + depth * X_GAP,
        y: ORIGIN_Y + index * Y_GAP - spread / 2,
      })
    })
  }

  const cols = Math.max(3, Math.ceil(Math.sqrt(normals.length)))
  normals.forEach((account, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    positions.set(account.id, {
      x: NORMAL_X + col * 52,
      y: NORMAL_Y + row * 38,
    })
  })

  const maxLayer = Math.max(...layerBuckets.keys(), 0)
  positions.set(data.testAccount.id, {
    x: ORIGIN_X + (maxLayer + 1) * X_GAP,
    y: ORIGIN_Y - 90,
  })

  return positions
}

export function getNodePosition(
  id: string,
  layout: Map<string, { x: number; y: number }>,
): { x: number; y: number } {
  return layout.get(id) ?? { x: 0, y: 0 }
}
