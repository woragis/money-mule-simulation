import Graph from 'graphology'
import louvain from 'graphology-communities-louvain'
import { computeLayout, getNodePosition, type LayoutHints } from './graphLayout'
import type {
  AccountFeatures,
  ClassificationLabel,
  ForceGraphData,
  ForceGraphLink,
  ForceGraphNode,
  KnnResult,
  TestAccount,
  TransactionData,
} from '../types'

export { COMMUNITY_COLORS } from '../constants/theme'
import { COMMUNITY_COLORS } from '../constants/theme'

export function aggregateTransfers(transfers: TransactionData['transfers']) {
  const aggregated = new Map<string, { source: string; target: string; amount: number; minutes: number }>()

  for (const transfer of transfers) {
    const key = `${transfer.from}|${transfer.to}`
    const existing = aggregated.get(key)

    if (!existing) {
      aggregated.set(key, {
        source: transfer.from,
        target: transfer.to,
        amount: transfer.amount,
        minutes: transfer.minutes,
      })
      continue
    }

    existing.amount += transfer.amount
    existing.minutes = Math.min(existing.minutes, transfer.minutes)
  }

  return [...aggregated.values()]
}

export function buildGraph(data: TransactionData): Graph {
  const graph = new Graph({ type: 'directed', multi: false })

  for (const account of data.accounts) {
    graph.addNode(account.id, {
      label: account.label,
      type: account.type,
    })
  }

  for (const edge of aggregateTransfers(data.transfers)) {
    graph.addEdge(edge.source, edge.target, {
      amount: edge.amount,
      minutes: edge.minutes,
    })
  }

  return graph
}

export function extractFeatures(data: TransactionData): AccountFeatures[] {
  const featureMap = new Map<string, AccountFeatures>()

  for (const account of data.accounts) {
    featureMap.set(account.id, {
      id: account.id,
      label: account.label,
      inCount: 0,
      outCount: 0,
      avgMinutes: 0,
      totalVolume: 0,
      type: account.type,
    })
  }

  const minuteBuckets = new Map<string, number[]>()

  for (const transfer of data.transfers) {
    const source = featureMap.get(transfer.from)
    const target = featureMap.get(transfer.to)

    if (source) {
      source.outCount += 1
      source.totalVolume += transfer.amount
    }

    if (target) {
      target.inCount += 1
      target.totalVolume += transfer.amount
    }

    for (const accountId of [transfer.from, transfer.to]) {
      const bucket = minuteBuckets.get(accountId) ?? []
      bucket.push(transfer.minutes)
      minuteBuckets.set(accountId, bucket)
    }
  }

  for (const [accountId, minutes] of minuteBuckets) {
    const feature = featureMap.get(accountId)
    if (!feature) continue
    feature.avgMinutes =
      minutes.reduce((sum, value) => sum + value, 0) / minutes.length
  }

  return [...featureMap.values()]
}

export function runLouvain(graph: Graph): Map<string, number> {
  const communities = louvain(graph)
  return new Map(Object.entries(communities).map(([id, community]) => [id, community]))
}

function toKnownClass(type: AccountFeatures['type']): ClassificationLabel | null {
  if (type === 'mule' || type === 'criminal') return 'Money Mule'
  if (type === 'normal') return 'Normal'
  return null
}

function euclideanDistance(
  a: Pick<AccountFeatures, 'inCount' | 'outCount' | 'avgMinutes'>,
  b: Pick<AccountFeatures, 'inCount' | 'outCount' | 'avgMinutes'>,
): number {
  return Math.sqrt(
    (a.inCount - b.inCount) ** 2 +
      (a.outCount - b.outCount) ** 2 +
      (a.avgMinutes - b.avgMinutes) ** 2,
  )
}

export function classifyKnn(
  features: AccountFeatures[],
  testAccount: TestAccount,
  k = 3,
): KnnResult {
  const training = features
    .map((feature) => ({
      feature,
      knownClass: toKnownClass(feature.type),
    }))
    .filter(
      (
        item,
      ): item is {
        feature: AccountFeatures
        knownClass: ClassificationLabel
      } => item.knownClass !== null,
    )

  const ranked = training
    .map(({ feature, knownClass }) => ({
      id: feature.id,
      label: feature.label,
      knownClass,
      distance: euclideanDistance(feature, testAccount),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, k)

  const votes = ranked.reduce<Record<ClassificationLabel, number>>(
    (acc, neighbor) => {
      acc[neighbor.knownClass] = (acc[neighbor.knownClass] ?? 0) + 1
      return acc
    },
    { 'Money Mule': 0, Normal: 0 },
  )

  const label: ClassificationLabel =
    votes['Money Mule'] >= votes.Normal ? 'Money Mule' : 'Normal'

  const confidence = (votes[label] / ranked.length) * 100

  return {
    label,
    confidence,
    neighbors: ranked.map(({ id, label: neighborLabel, distance, knownClass }) => ({
      id,
      label: neighborLabel,
      distance,
      knownClass,
    })),
  }
}

export function toForceGraph(
  data: TransactionData,
  communities: Map<string, number>,
  options?: {
    testAccount?: TestAccount
    classification?: KnnResult
    suspectedIds?: Set<string>
    activePath?: string[]
    communityColors?: Map<string, string>
    revealedCommunities?: Set<number> | null
    layoutHints?: LayoutHints
  },
): ForceGraphData {
  const {
    testAccount,
    classification,
    suspectedIds,
    activePath,
    communityColors,
    revealedCommunities,
    layoutHints,
  } = options ?? {}
  const activePathSet = new Set(activePath ?? [])
  const features = extractFeatures(data)
  const featureById = new Map(features.map((feature) => [feature.id, feature]))
  const maxVolume = Math.max(...features.map((feature) => feature.totalVolume), 1)
  const layout = computeLayout(
    data,
    layoutHints ?? {
      rootId: null,
      suspectedIds: new Set(),
      clearedIds: new Set(),
      separate: false,
    },
  )
  const rootId = layoutHints?.rootId ?? null
  const clearedIds = layoutHints?.clearedIds ?? new Set<string>()

  const nodes: ForceGraphNode[] = data.accounts.map((account) => {
    const feature = featureById.get(account.id)!
    const community = communities.get(account.id) ?? 0
    const isDetected = suspectedIds?.has(account.id) ?? false
    const isOnPath = activePathSet.has(account.id)
    const pos = getNodePosition(account.id, layout)

    let color = COMMUNITY_COLORS[community % COMMUNITY_COLORS.length]
    if (communityColors?.has(account.id)) {
      color = communityColors.get(account.id)!
    } else if (revealedCommunities && !revealedCommunities.has(community)) {
      color = '#334155'
    }

    return {
      id: account.id,
      label: account.label,
      community,
      color: isDetected ? '#fb923c' : color,
      val: 4 + (feature.totalVolume / maxVolume) * 12,
      inCount: feature.inCount,
      outCount: feature.outCount,
      avgMinutes: Math.round(feature.avgMinutes),
      accountType: account.type,
      balance: account.balance,
      profile: account.profile,
      isDetectedMule: isDetected,
      isOnActivePath: isOnPath,
      isRoot: account.id === rootId,
      isCleared: clearedIds.has(account.id),
      fx: pos.x,
      fy: pos.y,
    }
  })

  if (testAccount) {
    const pos = getNodePosition(testAccount.id, layout)
    nodes.push({
      id: testAccount.id,
      label: testAccount.label,
      community: -1,
      color: classification?.label === 'Money Mule' ? '#ff2d55' : '#64748b',
      val: 14,
      inCount: testAccount.inCount,
      outCount: testAccount.outCount,
      avgMinutes: testAccount.avgMinutes,
      isTestAccount: true,
      isSuspicious: classification?.label === 'Money Mule',
      classification: classification?.label,
      fx: pos.x,
      fy: pos.y,
    })
  }

  const links: ForceGraphLink[] = aggregateTransfers(data.transfers).map((edge) => ({
    source: edge.source,
    target: edge.target,
    amount: edge.amount,
    minutes: edge.minutes,
  }))

  return { nodes, links }
}
