import type { TransactionData } from '../types'
import generatedLargeNetwork from './generated/large-network.json'

export interface Scenario {
  id: string
  name: string
  description: string
  tag: string
  data: TransactionData
}

const quadrilhaClassica: TransactionData = {
  accounts: [
    { id: 'C1', label: 'Golpista', type: 'criminal', isRoot: true },
    { id: 'M1', label: 'Mula 1', type: 'mule' },
    { id: 'M2', label: 'Mula 2', type: 'mule' },
    { id: 'M3', label: 'Mula 3', type: 'mule' },
    { id: 'M4', label: 'Mula 4', type: 'mule' },
    { id: 'M5', label: 'Mula 5', type: 'mule' },
    { id: 'M6', label: 'Mula 6', type: 'mule' },
    { id: 'X1', label: 'Exchange 1', type: 'mule' },
    { id: 'X2', label: 'Exchange 2', type: 'mule' },
    { id: 'N1', label: 'Normal 1', type: 'normal' },
    { id: 'N2', label: 'Normal 2', type: 'normal' },
    { id: 'N3', label: 'Normal 3', type: 'normal' },
  ],
  transfers: [
    { from: 'C1', to: 'M1', amount: 5000, minutes: 3 },
    { from: 'C1', to: 'M2', amount: 4800, minutes: 5 },
    { from: 'C1', to: 'M3', amount: 5200, minutes: 4 },
    { from: 'M1', to: 'M4', amount: 2400, minutes: 8 },
    { from: 'M2', to: 'M5', amount: 2500, minutes: 6 },
    { from: 'M3', to: 'M6', amount: 2600, minutes: 9 },
    { from: 'M4', to: 'X1', amount: 4500, minutes: 12 },
    { from: 'M5', to: 'X1', amount: 4800, minutes: 11 },
    { from: 'M6', to: 'X2', amount: 4700, minutes: 8 },
    { from: 'X1', to: 'X2', amount: 3000, minutes: 15 },
    { from: 'X2', to: 'C1', amount: 7000, minutes: 20 },
    { from: 'N1', to: 'N2', amount: 200, minutes: 1440 },
    { from: 'N2', to: 'N3', amount: 150, minutes: 2880 },
  ],
  testAccount: {
    id: 'NEW',
    label: 'Conta Nova',
    inCount: 92,
    outCount: 90,
    avgMinutes: 9,
  },
}

const duasCelulas: TransactionData = {
  accounts: [
    { id: 'C1', label: 'Golpista A', type: 'criminal', isRoot: true },
    { id: 'C2', label: 'Golpista B', type: 'criminal' },
    { id: 'M1', label: 'Mula A1', type: 'mule' },
    { id: 'M2', label: 'Mula A2', type: 'mule' },
    { id: 'M3', label: 'Mula B1', type: 'mule' },
    { id: 'M4', label: 'Mula B2', type: 'mule' },
    { id: 'X1', label: 'Exchange', type: 'mule' },
    { id: 'N1', label: 'Normal 1', type: 'normal' },
    { id: 'N2', label: 'Normal 2', type: 'normal' },
    { id: 'N3', label: 'Normal 3', type: 'normal' },
  ],
  transfers: [
    { from: 'C1', to: 'M1', amount: 4000, minutes: 4 },
    { from: 'M1', to: 'M2', amount: 3800, minutes: 7 },
    { from: 'M2', to: 'X1', amount: 3500, minutes: 10 },
    { from: 'C2', to: 'M3', amount: 4200, minutes: 5 },
    { from: 'M3', to: 'M4', amount: 3900, minutes: 8 },
    { from: 'M4', to: 'X1', amount: 3600, minutes: 11 },
    { from: 'X1', to: 'C1', amount: 5000, minutes: 18 },
    { from: 'N1', to: 'N2', amount: 300, minutes: 4320 },
    { from: 'N2', to: 'N3', amount: 250, minutes: 5760 },
  ],
  testAccount: {
    id: 'NEW',
    label: 'Conta Nova',
    inCount: 88,
    outCount: 86,
    avgMinutes: 11,
  },
}

const golpeRomantico: TransactionData = {
  accounts: [
    { id: 'C1', label: 'Golpista', type: 'criminal', isRoot: true },
    { id: 'M1', label: 'Vítima-mula', type: 'mule' },
    { id: 'M2', label: 'Intermediária', type: 'mule' },
    { id: 'M3', label: 'Cash-out', type: 'mule' },
    { id: 'N1', label: 'Salário', type: 'normal' },
    { id: 'N2', label: 'Aluguel', type: 'normal' },
    { id: 'N3', label: 'Mercado', type: 'normal' },
    { id: 'N4', label: 'Poupança', type: 'normal' },
  ],
  transfers: [
    { from: 'C1', to: 'M1', amount: 8000, minutes: 6 },
    { from: 'M1', to: 'M2', amount: 7500, minutes: 9 },
    { from: 'M2', to: 'M3', amount: 7200, minutes: 12 },
    { from: 'M3', to: 'C1', amount: 7000, minutes: 25 },
    { from: 'N1', to: 'N2', amount: 1800, minutes: 2880 },
    { from: 'N2', to: 'N3', amount: 400, minutes: 1440 },
    { from: 'N4', to: 'N1', amount: 500, minutes: 10080 },
  ],
  testAccount: {
    id: 'NEW',
    label: 'Conta enganada',
    inCount: 45,
    outCount: 44,
    avgMinutes: 14,
  },
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'classic',
    name: 'Quadrilha clássica',
    description: 'Rede densa com exchanges e contas normais isoladas por tempo.',
    tag: '14 contas',
    data: quadrilhaClassica,
  },
  {
    id: 'cells',
    name: 'Duas células',
    description: 'Dois golpistas convergem na mesma exchange — Louvain separa grupos.',
    tag: '10 contas',
    data: duasCelulas,
  },
  {
    id: 'romance',
    name: 'Golpe romântico',
    description: 'Cadeia curta de 3 mulas; conta nova imita o padrão da vítima.',
    tag: '8 contas',
    data: golpeRomantico,
  },
  {
    id: 'large',
    name: 'Rede gerada (grande)',
    description:
      'Remetente rico → mulas pobres aleatórias → destinatário rico, com centenas de transações decoy.',
    tag: `${generatedLargeNetwork.accounts.length} contas · ${generatedLargeNetwork.transfers.length} tx`,
    data: generatedLargeNetwork as TransactionData,
  },
]

export function getScenario(id: string): Scenario {
  return SCENARIOS.find((scenario) => scenario.id === id) ?? SCENARIOS[0]
}
