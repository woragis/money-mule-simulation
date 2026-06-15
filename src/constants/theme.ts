import type { DemoMode, SearchAlgorithm } from '../types/animation'

export const COLORS = {
  bg: '#0d0d0f',
  surface: '#13141a',
  surface2: '#1c1d26',
  border: '#2a2b38',
  text: '#e8e6e0',
  muted: '#6b6a72',
  bfs: '#3b9eff',
  bfsDim: '#1a3d5c',
  greedy: '#a78bfa',
  greedyDim: '#3d2a5c',
  louvain: '#2dd4a0',
  louvainDim: '#0f3d2e',
  knn: '#f472b6',
  knnDim: '#5c1a3d',
  criminal: '#e05b8a',
  mule: '#fb923c',
  normal: '#64748b',
  path: '#fbbf24',
  visited: '#334155',
  frontier: '#38bdf8',
  current: '#ffffff',
} as const

export const COMMUNITY_COLORS = [
  '#ef4444',
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#a855f7',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
]

export const MODE_META: Record<
  Exclude<DemoMode, 'idle'>,
  { title: string; subtitle: string; note: string; accent: string }
> = {
  'bfs-temporal': {
    title: 'BFS temporal',
    subtitle: 'Fila (FIFO) · limite de 60 min',
    note: 'Explora transferências em ondas a partir do golpista. Contas alcançadas com tempo acumulado ≤ 60 min entram na fronteira de suspeitas.',
    accent: COLORS.bfs,
  },
  'greedy-fast-chain': {
    title: 'Greedy',
    subtitle: 'Aresta mais rápida',
    note: 'Em cada passo escolhe a transferência com menor tempo. Traça um único caminho de lavagem — rápido de explicar, mas não garante explorar tudo.',
    accent: COLORS.greedy,
  },
  louvain: {
    title: 'Louvain',
    subtitle: 'Comunidades no grafo',
    note: 'Agrupa contas que transferem entre si com mais frequência. Quadrilhas tendem a formar comunidades densas e separadas das contas normais.',
    accent: COLORS.louvain,
  },
  knn: {
    title: 'k-NN',
    subtitle: 'Classificação por vizinhos',
    note: 'Compara entradas, saídas e tempo médio da conta nova com contas rotuladas. Os k vizinhos mais próximos votam se ela é Money Mule ou Normal.',
    accent: COLORS.knn,
  },
}

export const LESSON_HINTS: Record<SearchAlgorithm, { idle: string; running: string }> = {
  'bfs-temporal': {
    idle: 'BFS processa a fila em ordem FIFO — primeiro entrou, primeiro expande.',
    running: 'Observe a onda saindo do golpista: cada conta visitada pode revelar novas mulas na fronteira.',
  },
  'greedy-fast-chain': {
    idle: 'Greedy sempre segue a transferência mais rápida disponível.',
    running: 'Um único caminho é traçado — ideal para mostrar a rota preferida do criminoso.',
  },
}

export function getModeAccent(mode: DemoMode): string {
  if (mode === 'idle') return COLORS.muted
  return MODE_META[mode].accent
}
