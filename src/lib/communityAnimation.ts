import { COMMUNITY_COLORS } from '../constants/theme'
import type { TestAccount, TransactionData } from '../types'
import type { KnnAnimState, KnnCompareItem, LouvainAnimState } from '../types/animation'
import { classifyKnn, extractFeatures } from './graphAnalysis'

export function initLouvainAnimation(communities: Map<string, number>): LouvainAnimState {
  const unique = [...new Set(communities.values())].sort((a, b) => a - b)

  return {
    done: false,
    step: 0,
    totalSteps: unique.length,
    revealedCommunities: new Set(),
    currentCommunity: null,
    message: 'Louvain calculado — clique em ▶ para revelar as comunidades uma a uma.',
    communities,
  }
}

export function stepLouvainAnimation(state: LouvainAnimState): void {
  if (state.done) return

  const unique = [...new Set(state.communities.values())].sort((a, b) => a - b)
  const nextCommunity = unique[state.step]

  if (nextCommunity === undefined) {
    state.done = true
    state.message = 'Todas as comunidades foram reveladas — compare os agrupamentos suspeitos.'
    return
  }

  state.revealedCommunities.add(nextCommunity)
  state.currentCommunity = nextCommunity
  state.step += 1
  state.message = `Revelando comunidade ${nextCommunity} — contas que movimentam dinheiro entre si.`

  if (state.step >= unique.length) {
    state.done = true
    state.message = 'Louvain concluído — quadrilha e contas normais formam grupos distintos.'
  }
}

export function getCommunityColor(community: number): string {
  return COMMUNITY_COLORS[community % COMMUNITY_COLORS.length]
}

function euclideanDistance(
  a: Pick<TestAccount, 'inCount' | 'outCount' | 'avgMinutes'>,
  b: Pick<TestAccount, 'inCount' | 'outCount' | 'avgMinutes'>,
): number {
  return Math.sqrt(
    (a.inCount - b.inCount) ** 2 +
      (a.outCount - b.outCount) ** 2 +
      (a.avgMinutes - b.avgMinutes) ** 2,
  )
}

function buildRanked(features: ReturnType<typeof extractFeatures>, testAccount: TestAccount) {
  return features
    .filter((feature) => feature.type)
    .map((feature) => ({
      id: feature.id,
      label: feature.label,
      distance: euclideanDistance(testAccount, feature),
      knownClass: (feature.type === 'normal' ? 'Normal' : 'Money Mule') as KnnCompareItem['knownClass'],
    }))
    .sort((a, b) => a.distance - b.distance)
}

export function initKnnAnimation(data: TransactionData): KnnAnimState {
  const features = extractFeatures(data)
  const testAccount = data.testAccount
  const previewCount = Math.min(6, buildRanked(features, testAccount).length)

  return {
    done: false,
    step: 0,
    totalSteps: previewCount + 3,
    compared: [],
    topNeighbors: [],
    highlightedIds: new Set([testAccount.id]),
    showTestAccount: false,
    result: null,
    message: 'k-NN pronto — a conta nova será comparada com contas rotuladas do dataset.',
  }
}

export function stepKnnAnimation(state: KnnAnimState, data: TransactionData): void {
  if (state.done) return

  const features = extractFeatures(data)
  const testAccount = data.testAccount
  const ranked = buildRanked(features, testAccount)
  const previewCount = Math.min(6, ranked.length)

  if (state.step === 0) {
    state.showTestAccount = true
    state.highlightedIds = new Set([testAccount.id])
    state.message = `Conta nova "${testAccount.label}" entrou no grafo (${testAccount.inCount} entradas, ${testAccount.outCount} saídas).`
    state.step += 1
    return
  }

  if (state.step <= previewCount) {
    const item = ranked[state.step - 1]
    state.compared = [...state.compared, item]
    state.highlightedIds = new Set([testAccount.id, item.id])
    state.message = `Comparando com ${item.label} — distância ${item.distance.toFixed(1)} (${item.knownClass}).`
    state.step += 1
    return
  }

  if (state.step === previewCount + 1) {
    state.topNeighbors = ranked.slice(0, 3)
    state.highlightedIds = new Set([testAccount.id, ...state.topNeighbors.map((n) => n.id)])
    state.message = 'Selecionados os 3 vizinhos mais próximos (k = 3).'
    state.step += 1
    return
  }

  state.result = classifyKnn(features, testAccount)
  state.highlightedIds = new Set([
    testAccount.id,
    ...state.result.neighbors.map((neighbor) => neighbor.id),
  ])
  state.done = true
  state.message = `Votação concluída — classificação: ${state.result.label} (${state.result.confidence.toFixed(0)}% confiança).`
  state.step += 1
}

export function cloneLouvainState(state: LouvainAnimState): LouvainAnimState {
  return {
    ...state,
    revealedCommunities: new Set(state.revealedCommunities),
    communities: new Map(state.communities),
  }
}

export function cloneKnnState(state: KnnAnimState): KnnAnimState {
  return {
    ...state,
    compared: [...state.compared],
    topNeighbors: [...state.topNeighbors],
    highlightedIds: new Set(state.highlightedIds),
  }
}
