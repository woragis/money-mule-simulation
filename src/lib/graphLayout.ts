import type { AccountType, TransactionData } from '../types'

const COL_GAP = 78
const ROW_GAP = 52
const ZONE_GAP_X = 120
const ZONE_GAP_Y = 70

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

function autoCols(count: number): number {
  if (count <= 1) return 1
  if (count <= 4) return 2
  if (count <= 9) return 3
  if (count <= 20) return 5
  if (count <= 40) return 8
  return 10
}

function typeOrder(type: AccountType): number {
  if (type === 'criminal') return 0
  if (type === 'mule') return 1
  return 2
}

function sortIdsByType(data: TransactionData, ids: string[]): string[] {
  const byId = new Map(data.accounts.map((account) => [account.id, account]))
  return [...ids].sort((a, b) => {
    const accountA = byId.get(a)
    const accountB = byId.get(b)
    const diff = typeOrder(accountA?.type ?? 'normal') - typeOrder(accountB?.type ?? 'normal')
    if (diff !== 0) return diff
    return a.localeCompare(b)
  })
}

function placeMatrix(
  positions: Map<string, { x: number; y: number }>,
  ids: string[],
  originX: number,
  originY: number,
  cols?: number,
) {
  if (ids.length === 0) return { width: 0, height: 0 }

  const columnCount = cols ?? autoCols(ids.length)
  const rowCount = Math.ceil(ids.length / columnCount)

  ids.forEach((id, index) => {
    const col = index % columnCount
    const row = Math.floor(index / columnCount)
    positions.set(id, {
      x: originX + col * COL_GAP,
      y: originY + row * ROW_GAP,
    })
  })

  return {
    width: (columnCount - 1) * COL_GAP,
    height: (rowCount - 1) * ROW_GAP,
  }
}

function centerMatrix(
  positions: Map<string, { x: number; y: number }>,
  ids: string[],
  cols?: number,
) {
  if (ids.length === 0) return

  const columnCount = cols ?? autoCols(ids.length)
  const rowCount = Math.ceil(ids.length / columnCount)
  const width = (columnCount - 1) * COL_GAP
  const height = (rowCount - 1) * ROW_GAP

  placeMatrix(positions, ids, -width / 2, -height / 2, columnCount)
}

export function computeLayout(data: TransactionData, hints: LayoutHints): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()

  if (!hints.separate) {
    const ids = sortIdsByType(
      data,
      data.accounts.map((account) => account.id),
    )
    centerMatrix(positions, ids)

    const cols = autoCols(ids.length + 1)
    const extraIndex = ids.length
    const col = extraIndex % cols
    const row = Math.floor(extraIndex / cols)
    const gridWidth = (cols - 1) * COL_GAP
    const gridHeight = (Math.ceil((ids.length + 1) / cols) - 1) * ROW_GAP

    positions.set(data.testAccount.id, {
      x: -gridWidth / 2 + col * COL_GAP,
      y: -gridHeight / 2 + row * ROW_GAP,
    })

    return positions
  }

  const rootId = hints.rootId
  const suspectList = sortIdsByType(
    data,
    [...hints.suspectedIds].filter((id) => id !== rootId),
  )
  const clearedList = sortIdsByType(data, [...hints.clearedIds])
  const classified = new Set([
    ...(rootId ? [rootId] : []),
    ...suspectList,
    ...clearedList,
    data.testAccount.id,
  ])
  const mixedList = sortIdsByType(
    data,
    data.accounts.map((account) => account.id).filter((id) => !classified.has(id)),
  )

  const criminals = sortIdsByType(
    data,
    data.accounts.filter((account) => account.type === 'criminal').map((account) => account.id),
  )

  let y = -150
  const row1 = placeMatrix(positions, criminals, -240, y, Math.max(2, criminals.length))
  y += row1.height + ZONE_GAP_Y

  const suspectCols = autoCols(suspectList.length)
  const row2Left = placeMatrix(positions, suspectList, -240, y, suspectCols)
  const row2Right = placeMatrix(
    positions,
    clearedList,
    -240 + row2Left.width + ZONE_GAP_X,
    y,
    autoCols(clearedList.length),
  )
  y += Math.max(row2Left.height, row2Right.height) + ZONE_GAP_Y

  placeMatrix(positions, mixedList, -240, y, autoCols(mixedList.length))

  if (hints.suspectedIds.has(data.testAccount.id)) {
    positions.set(data.testAccount.id, {
      x: -240 + row2Left.width + COL_GAP,
      y: y - ZONE_GAP_Y,
    })
  } else if (hints.clearedIds.has(data.testAccount.id)) {
    positions.set(data.testAccount.id, {
      x: -240 + row2Left.width + ZONE_GAP_X + row2Right.width + COL_GAP,
      y: y - ZONE_GAP_Y,
    })
  } else if (!positions.has(data.testAccount.id)) {
    positions.set(data.testAccount.id, { x: 240, y: -150 })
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
