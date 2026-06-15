import { accountTypeLabel, formatPath, type DetectionResult } from '../lib/pathDetection'
import type { TransactionData } from '../types'

interface DetectionPanelProps {
  result: DetectionResult | null
  data: TransactionData
}

const ALGORITHM_LABELS = {
  'bfs-temporal': 'BFS temporal',
  'greedy-fast-chain': 'Greedy (aresta mais rápida)',
} as const

export function DetectionPanel({ result, data }: DetectionPanelProps) {
  if (!result) {
    return (
      <aside className="panel">
        <h2>Detecção por grafo</h2>
        <p className="muted">
          Rode BFS ou Greedy para encontrar contas no caminho rápido do dinheiro
          (≤ {60} min).
        </p>
      </aside>
    )
  }

  const labels = new Map(data.accounts.map((account) => [account.id, account.label]))
  const typeById = new Map(data.accounts.map((account) => [account.id, account.type]))

  return (
    <aside className="panel">
      <h2>{ALGORITHM_LABELS[result.algorithm]}</h2>
      <p className="muted">
        Limite de tempo: {result.maxMinutes} min · {result.suspectedIds.length}{' '}
        conta(s) suspeita(s)
      </p>

      {result.primaryPath && (
        <section className="knn-block">
          <h3>Caminho mais rápido</h3>
          <p className="path-line">{formatPath(result.primaryPath, labels)}</p>
          <p className="confidence">
            Tempo total: {result.primaryPath.totalMinutes} min
          </p>
        </section>
      )}

      <section className="knn-block">
        <h3>Contas suspeitas</h3>
        <ul className="suspect-list">
          {result.suspectedIds.map((id) => (
            <li key={id}>
              <strong>{labels.get(id) ?? id}</strong>
              <span>{accountTypeLabel(typeById.get(id))}</span>
            </li>
          ))}
        </ul>
      </section>

      {result.paths.length > 1 && (
        <section className="knn-block">
          <h3>Outros caminhos</h3>
          <ul>
            {result.paths.slice(1, 5).map((path, index) => (
              <li key={index}>
                {formatPath(path, labels)} ({path.totalMinutes} min)
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}
