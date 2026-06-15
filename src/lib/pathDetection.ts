import type { AccountType, TransactionData, Transfer } from '../types'
import type {
  FastPath,
  SearchAlgorithm,
  SearchSolverState,
} from '../types/animation'

export type { FastPath, SearchAlgorithm, SearchSolverState }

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

function labelOf(data: TransactionData, id: string): string {
  return data.accounts.find((account) => account.id === id)?.label ?? id
}

function pathToLinkKeys(path: string[]): Set<string> {
  const keys = new Set<string>()
  for (let index = 0; index < path.length - 1; index += 1) {
    keys.add(`${path[index]}|${path[index + 1]}`)
  }
  return keys
}

function syncFrontier(state: SearchSolverState) {
  state.frontierSnapshot = state.queue.map((item) => ({ ...item }))
}

function finalizeSearch(state: SearchSolverState) {
  const sorted = [...state.paths].sort((a, b) => a.totalMinutes - b.totalMinutes)
  state.primaryPath = sorted[0] ?? null
  state.done = true
  state.currentNode = null
  state.currentLabel = null
  state.message = state.suspectedIds.size
    ? `Busca concluída — ${state.suspectedIds.size} conta(s) suspeita(s) no caminho rápido.`
    : 'Busca concluída — nenhuma conta suspeita dentro do limite de tempo.'
}

export function initSearchSolver(
  type: SearchAlgorithm,
  data: TransactionData,
  maxMinutes = 60,
): SearchSolverState {
  const sourceId = getSources(data)[0] ?? data.accounts[0]?.id ?? 'C1'
  const sourceLabel = labelOf(data, sourceId)

  const state: SearchSolverState = {
    type,
    maxMinutes,
    sourceId,
    sourceLabel,
    done: false,
    steps: 0,
    currentNode: null,
    currentLabel: null,
    elapsedMinutes: 0,
    visited: new Set([sourceId]),
    visitedOrder: [sourceId],
    frontierSnapshot: [],
    activePath: [sourceId],
    activeLinkKeys: new Set(),
    suspectedIds: new Set(),
    paths: [],
    primaryPath: null,
    message:
      type === 'bfs-temporal'
        ? `BFS iniciado em ${sourceLabel} — fila pronta para expandir.`
        : `Greedy iniciado em ${sourceLabel} — seguindo a aresta mais rápida.`,
    queue: [],
  }

  if (type === 'bfs-temporal') {
    state.queue = [{ id: sourceId, label: sourceLabel, time: 0, path: [sourceId] }]
    syncFrontier(state)
  } else {
    state.currentNode = sourceId
    state.currentLabel = sourceLabel
  }

  return state
}

function stepBfsTemporal(
  state: SearchSolverState,
  data: TransactionData,
  adjacency: Map<string, Transfer[]>,
): void {
  if (state.queue.length === 0) {
    finalizeSearch(state)
    return
  }

  const current = state.queue.shift()!
  state.currentNode = current.id
  state.currentLabel = current.label
  state.elapsedMinutes = current.time
  state.activePath = current.path
  state.activeLinkKeys = pathToLinkKeys(current.path)

  if (!state.visited.has(current.id)) {
    state.visited.add(current.id)
    state.visitedOrder.push(current.id)
  }

  const edges = adjacency.get(current.id) ?? []
  let expanded = 0

  for (const edge of edges) {
    const nextTime = current.time + edge.minutes
    if (nextTime > state.maxMinutes) continue
    if (current.path.includes(edge.to)) continue

    const nextPath = [...current.path, edge.to]
    state.queue.push({
      id: edge.to,
      label: labelOf(data, edge.to),
      time: nextTime,
      path: nextPath,
    })

    if (edge.to !== state.sourceId) {
      state.suspectedIds.add(edge.to)
      state.paths.push({ nodes: nextPath, totalMinutes: nextTime })
    }

    expanded += 1
  }

  syncFrontier(state)
  state.steps += 1
  state.message =
    expanded > 0
      ? `Expandindo ${current.label} (${current.time} min) — ${expanded} transferência(s) enfileirada(s).`
      : `Expandindo ${current.label} — sem novas transferências dentro do limite.`

  if (state.queue.length === 0) {
    finalizeSearch(state)
  }
}

function stepGreedyFastChain(
  state: SearchSolverState,
  data: TransactionData,
  adjacency: Map<string, Transfer[]>,
): void {
  const currentId = state.currentNode ?? state.sourceId
  const edges = (adjacency.get(currentId) ?? []).filter(
    (edge) => !state.visited.has(edge.to),
  )

  if (edges.length === 0) {
    finalizeSearch(state)
    return
  }

  const fastest = edges.reduce((best, edge) =>
    edge.minutes < best.minutes ? edge : best,
  )

  const nextTime = state.elapsedMinutes + fastest.minutes
  if (nextTime > state.maxMinutes) {
    finalizeSearch(state)
    return
  }

  const nextLabel = labelOf(data, fastest.to)
  state.elapsedMinutes = nextTime
  state.currentNode = fastest.to
  state.currentLabel = nextLabel
  state.activePath = [...state.activePath, fastest.to]
  state.activeLinkKeys = pathToLinkKeys(state.activePath)
  state.visited.add(fastest.to)
  state.visitedOrder.push(fastest.to)

  if (fastest.to !== state.sourceId) {
    state.suspectedIds.add(fastest.to)
    state.paths.push({
      nodes: [...state.activePath],
      totalMinutes: nextTime,
    })
  }

  state.steps += 1
  state.message = `Greedy segue ${nextLabel} (+${fastest.minutes} min → total ${nextTime} min).`

  const remaining = (adjacency.get(fastest.to) ?? []).filter(
    (edge) => !state.visited.has(edge.to),
  )
  if (remaining.length === 0) {
    finalizeSearch(state)
  }
}

export function stepSearchSolver(state: SearchSolverState, data: TransactionData): void {
  if (state.done) return

  const adjacency = buildAdjacency(data.transfers)

  if (state.type === 'bfs-temporal') {
    stepBfsTemporal(state, data, adjacency)
    return
  }

  stepGreedyFastChain(state, data, adjacency)
}

export function runSearchToCompletion(
  state: SearchSolverState,
  data: TransactionData,
): void {
  while (!state.done) {
    stepSearchSolver(state, data)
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

export function cloneSearchState(state: SearchSolverState): SearchSolverState {
  return {
    ...state,
    visited: new Set(state.visited),
    visitedOrder: [...state.visitedOrder],
    frontierSnapshot: state.frontierSnapshot.map((item) => ({ ...item })),
    activePath: [...state.activePath],
    activeLinkKeys: new Set(state.activeLinkKeys),
    suspectedIds: new Set(state.suspectedIds),
    paths: state.paths.map((path) => ({ nodes: [...path.nodes], totalMinutes: path.totalMinutes })),
    primaryPath: state.primaryPath
      ? { nodes: [...state.primaryPath.nodes], totalMinutes: state.primaryPath.totalMinutes }
      : null,
    queue: state.queue.map((item) => ({
      ...item,
      path: [...item.path],
    })),
  }
}
