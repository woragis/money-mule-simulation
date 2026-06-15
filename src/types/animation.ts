import type { ClassificationLabel, KnnResult } from '../types'

export type DemoMode = 'idle' | 'bfs-temporal' | 'greedy-fast-chain' | 'louvain' | 'knn'

export type SearchAlgorithm = 'bfs-temporal' | 'greedy-fast-chain'

export interface FastPath {
  nodes: string[]
  totalMinutes: number
}

export interface QueueItem {
  id: string
  label: string
  time: number
  path: string[]
}

export interface SearchSolverState {
  type: SearchAlgorithm
  maxMinutes: number
  sourceId: string
  sourceLabel: string
  done: boolean
  steps: number
  currentNode: string | null
  currentLabel: string | null
  elapsedMinutes: number
  visited: Set<string>
  visitedOrder: string[]
  frontierSnapshot: QueueItem[]
  activePath: string[]
  activeLinkKeys: Set<string>
  suspectedIds: Set<string>
  paths: FastPath[]
  primaryPath: FastPath | null
  message: string
  queue: QueueItem[]
}

export interface LouvainAnimState {
  done: boolean
  step: number
  totalSteps: number
  revealedCommunities: Set<number>
  currentCommunity: number | null
  message: string
  communities: Map<string, number>
}

export interface KnnCompareItem {
  id: string
  label: string
  distance: number
  knownClass: ClassificationLabel
}

export interface KnnAnimState {
  done: boolean
  step: number
  totalSteps: number
  compared: KnnCompareItem[]
  topNeighbors: KnnCompareItem[]
  highlightedIds: Set<string>
  showTestAccount: boolean
  result: KnnResult | null
  message: string
}

export interface GraphVisualState {
  mode: DemoMode
  visitedIds: Set<string>
  frontierIds: Set<string>
  currentNodeId: string | null
  highlightLinkKeys: Set<string>
  suspectedIds: Set<string>
  clearedIds: Set<string>
  rootId: string | null
  separateLayout: boolean
  revealedCommunities: Set<number> | null
  knnHighlightedIds: Set<string>
  showTestAccount: boolean
  communityColors: Map<string, string>
}

export const SPEED_OPTIONS = [
  { value: 45, label: 'Lento' },
  { value: 25, label: 'Normal' },
  { value: 12, label: 'Rápido' },
  { value: 5, label: 'Turbo' },
] as const
