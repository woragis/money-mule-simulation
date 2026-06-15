import type { AccountType, TransactionData, Transfer } from '../types'

export type DetectionAlgorithm = 'bfs-temporal' | 'greedy-fast-chain'

export interface FastPath {
  nodes: string[]
  totalMinutes: number
}

export interface DetectionResult {
  algorithm: DetectionAlgorithm
  maxMinutes: number
  suspectedIds: string[]
  paths: FastPath[]
  primaryPath: FastPath | null
}

function buildAdjacency(transfers: Transfer[]): Map<string, Transfer[]> {
  const adjacency = new Map<string, Transfer[]>()

  for (const transfer of transfers) {
    const edges = adjacency.get(transfer.from) ?? []
    edges.push(transfer)
    adjacency.set(transfer.from, edges)
  }

  return adjacency
}

function getSources(data: TransactionData): string[] {
  return data.accounts
    .filter((account) => account.type === 'criminal')
    .map((account) => account.id)
}


/** BFS com orçamento de tempo: explora caminhos cujo tempo acumulado ≤ maxMinutes. */
export function detectMulesBfsTemporal(
  data: TransactionData,
  maxMinutes = 60,
): DetectionResult {
  const adjacency = buildAdjacency(data.transfers)
  const sources = getSources(data)
  const suspected = new Set<string>()
  const paths: FastPath[] = []

  for (const source of sources) {
    const queue: Array<{ id: string; time: number; path: string[] }> = [
      { id: source, time: 0, path: [source] },
    ]

    while (queue.length > 0) {
      const current = queue.shift()!
      const edges = adjacency.get(current.id) ?? []

      for (const edge of edges) {
        const nextTime = current.time + edge.minutes
        if (nextTime > maxMinutes) continue
        if (current.path.includes(edge.to)) continue

        const nextPath = [...current.path, edge.to]
        queue.push({ id: edge.to, time: nextTime, path: nextPath })

        if (edge.to !== source) {
          suspected.add(edge.to)
          paths.push({ nodes: nextPath, totalMinutes: nextTime })
        }
      }
    }
  }

  const sortedPaths = [...paths].sort((a, b) => a.totalMinutes - b.totalMinutes)

  return {
    algorithm: 'bfs-temporal',
    maxMinutes,
    suspectedIds: [...suspected],
    paths: sortedPaths.slice(0, 8),
    primaryPath: sortedPaths[0] ?? null,
  }
}

/** Greedy: a partir do golpista, sempre segue a aresta mais rápida (menor minutes). */
export function detectMulesGreedy(
  data: TransactionData,
  maxMinutes = 60,
): DetectionResult {
  const adjacency = buildAdjacency(data.transfers)
  const sources = getSources(data)
  const suspected = new Set<string>()
  const paths: FastPath[] = []

  for (const source of sources) {
    let current = source
    let elapsed = 0
    const path = [source]
    const visited = new Set([source])

    while (elapsed < maxMinutes) {
      const edges = (adjacency.get(current) ?? []).filter(
        (edge) => !visited.has(edge.to),
      )
      if (edges.length === 0) break

      const fastest = edges.reduce((best, edge) =>
        edge.minutes < best.minutes ? edge : best,
      )

      elapsed += fastest.minutes
      if (elapsed > maxMinutes) break

      current = fastest.to
      path.push(current)
      visited.add(current)

      if (current !== source) {
        suspected.add(current)
      }
    }

    if (path.length > 1) {
      paths.push({ nodes: path, totalMinutes: elapsed })
    }
  }

  return {
    algorithm: 'greedy-fast-chain',
    maxMinutes,
    suspectedIds: [...suspected],
    paths,
    primaryPath: paths[0] ?? null,
  }
}

export function formatPath(path: FastPath, labels: Map<string, string>): string {
  return path.nodes.map((id) => labels.get(id) ?? id).join(' → ')
}

export function accountTypeLabel(type: AccountType | undefined): string {
  if (type === 'criminal') return 'Golpista'
  if (type === 'mule') return 'Money Mule'
  if (type === 'normal') return 'Normal'
  return 'Desconhecido'
}
