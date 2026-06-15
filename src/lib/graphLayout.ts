import type { TransactionData } from '../types'

/** Conta origem do esquema — remetente rico / golpista. */
export function getRootId(data: TransactionData): string {
  const marked = data.accounts.find((account) => account.isRoot)
  if (marked) return marked.id

  const criminals = data.accounts.filter((account) => account.type === 'criminal')
  if (criminals.length === 0) return data.accounts[0]?.id ?? 'C1'

  const outCount = new Map<string, number>()
  for (const transfer of data.transfers) {
    if (transfer.minutes > 60) continue
    outCount.set(transfer.from, (outCount.get(transfer.from) ?? 0) + 1)
  }

  const ranked = [...criminals].sort(
    (a, b) => (outCount.get(b.id) ?? 0) - (outCount.get(a.id) ?? 0),
  )

  return ranked[0]?.id ?? criminals[0].id
}

export function getRecipientId(data: TransactionData): string | null {
  const criminals = data.accounts.filter((account) => account.type === 'criminal')
  const rootId = getRootId(data)
  return criminals.find((account) => account.id !== rootId)?.id ?? null
}

function hashId(id: string): number {
  let hash = 0
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  }
  return hash / 4294967296
}

export interface LayoutHints {
  rootId: string | null
  suspectedIds: Set<string>
  clearedIds: Set<string>
  separate: boolean
}

export function buildLayoutHints(
  data: TransactionData,
  options: {
    suspectedIds?: Set<string>
    clearedIds?: Set<string>
    separate?: boolean
  },
): LayoutHints {
  return {
    rootId: getRootId(data),
    suspectedIds: options.suspectedIds ?? new Set(),
    clearedIds: options.clearedIds ?? new Set(),
    separate: options.separate ?? false,
  }
}

export function computeLayout(data: TransactionData, hints: LayoutHints): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  const allIds = [
    ...data.accounts.map((account) => account.id),
    ...(hints.separate ? [] : []),
  ]

  if (!hints.separate) {
    allIds.forEach((id, index) => {
      const angle = (index / Math.max(allIds.length, 1)) * Math.PI * 2 + hashId(id) * 2.5
      const radius = 90 + hashId(`${id}-r`) * 180
      positions.set(id, {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      })
    })

    positions.set(data.testAccount.id, {
      x: 120 + hashId(data.testAccount.id) * 80,
      y: -100 + hashId(`${data.testAccount.id}-y`) * 60,
    })

    return positions
  }

  const rootId = hints.rootId
  const suspectList = [...hints.suspectedIds].filter((id) => id !== rootId)
  const clearedList = [...hints.clearedIds]
  const classified = new Set([rootId, ...suspectList, ...clearedList, data.testAccount.id])
  const mixedList = data.accounts
    .map((account) => account.id)
    .filter((id) => !classified.has(id))

  if (rootId) {
    positions.set(rootId, { x: -220, y: -80 })
  }

  suspectList.forEach((id, index) => {
    const cols = Math.ceil(Math.sqrt(suspectList.length))
    const col = index % cols
    const row = Math.floor(index / cols)
    positions.set(id, {
      x: 120 + col * 90,
      y: -60 + row * 80,
    })
  })

  clearedList.forEach((id, index) => {
    const cols = Math.ceil(Math.sqrt(Math.max(clearedList.length, 1)))
    const col = index % cols
    const row = Math.floor(index / cols)
    positions.set(id, {
      x: -120 + col * 85,
      y: 140 + row * 75,
    })
  })

  mixedList.forEach((id, index) => {
    const angle = (index / Math.max(mixedList.length, 1)) * Math.PI * 2 + hashId(id)
    const radius = 60 + hashId(`${id}-m`) * 120
    positions.set(id, {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    })
  })

  if (hints.suspectedIds.has(data.testAccount.id)) {
    positions.set(data.testAccount.id, { x: 130, y: -90 })
  } else if (hints.clearedIds.has(data.testAccount.id)) {
    positions.set(data.testAccount.id, { x: 130, y: 90 })
  } else {
    positions.set(data.testAccount.id, { x: 0, y: -70 })
  }

  return positions
}

export function getNodePosition(
  id: string,
  layout: Map<string, { x: number; y: number }>,
): { x: number; y: number } {
  return layout.get(id) ?? { x: 0, y: 0 }
}

export function getLouvainSuspects(
  data: TransactionData,
  communities: Map<string, number>,
  revealedCommunities: Set<number>,
): { suspectedIds: Set<string>; clearedIds: Set<string> } {
  const rootId = getRootId(data)
  const rootCommunity = communities.get(rootId)
  const suspectedIds = new Set<string>()
  const clearedIds = new Set<string>()

  if (rootCommunity === undefined || !revealedCommunities.has(rootCommunity)) {
    return { suspectedIds, clearedIds }
  }

  for (const account of data.accounts) {
    const community = communities.get(account.id)
    if (community === undefined || !revealedCommunities.has(community)) continue

    if (community === rootCommunity && account.type !== 'normal') {
      suspectedIds.add(account.id)
    } else if (account.type === 'normal') {
      clearedIds.add(account.id)
    }
  }

  return { suspectedIds, clearedIds }
}

export function getSearchClearedIds(
  data: TransactionData,
  suspectedIds: Set<string>,
  rootId: string,
): Set<string> {
  const cleared = new Set<string>()

  for (const account of data.accounts) {
    if (account.id === rootId) continue
    if (suspectedIds.has(account.id)) continue
    if (account.type === 'normal') cleared.add(account.id)
  }

  return cleared
}
