export type AccountType = 'mule' | 'normal' | 'criminal'
export type AccountProfile = 'poor' | 'rich'

export interface Account {
  id: string
  label: string
  type: AccountType
  balance?: number
  profile?: AccountProfile
  isRoot?: boolean
}

export interface Transfer {
  from: string
  to: string
  amount: number
  minutes: number
}

export interface TestAccount {
  id: string
  label: string
  inCount: number
  outCount: number
  avgMinutes: number
}

export interface TransactionData {
  accounts: Account[]
  transfers: Transfer[]
  testAccount: TestAccount
}

export interface AccountFeatures {
  id: string
  label: string
  inCount: number
  outCount: number
  avgMinutes: number
  totalVolume: number
  type?: AccountType
}

export type ClassificationLabel = 'Money Mule' | 'Normal'

export interface KnnResult {
  label: ClassificationLabel
  confidence: number
  neighbors: Array<{
    id: string
    label: string
    distance: number
    knownClass: ClassificationLabel
  }>
}

export interface ForceGraphNode {
  id: string
  label: string
  community: number
  color: string
  val: number
  inCount: number
  outCount: number
  avgMinutes: number
  accountType?: AccountType
  balance?: number
  profile?: AccountProfile
  classification?: ClassificationLabel
  isTestAccount?: boolean
  isSuspicious?: boolean
  isDetectedMule?: boolean
  isOnActivePath?: boolean
  isRoot?: boolean
  isCleared?: boolean
  fx?: number
  fy?: number
}

export interface ForceGraphLink {
  source: string
  target: string
  amount: number
  minutes: number
}

export interface ForceGraphData {
  nodes: ForceGraphNode[]
  links: ForceGraphLink[]
}
