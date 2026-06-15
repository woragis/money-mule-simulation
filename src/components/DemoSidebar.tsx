import { AccountPanel } from './AccountPanel'
import { DataStructureView } from './DataStructureView'
import { MODE_META } from '../constants/theme'
import type { GraphDemoController } from '../hooks/useGraphDemo'
import type { DemoMode } from '../types/animation'

interface DemoSidebarProps {
  demo: GraphDemoController
}

function labelPath(demo: GraphDemoController, nodeIds: string[]): string {
  const labels = new Map(demo.data.accounts.map((account) => [account.id, account.label]))
  labels.set(demo.data.testAccount.id, demo.data.testAccount.label)
  return nodeIds.map((id) => labels.get(id) ?? id).join(' → ')
}

const STATUS_LABEL = {
  idle: 'aguardando',
  ready: 'pronto',
  running: 'executando…',
  done: 'concluído',
} as const

const MODES: Exclude<DemoMode, 'idle'>[] = [
  'bfs-temporal',
  'greedy-fast-chain',
  'louvain',
  'knn',
]

export function DemoSidebar({ demo }: DemoSidebarProps) {
  const { mode, status, message, selectedNode, knnState, searchState, lessonMode } = demo
  const meta = mode !== 'idle' ? MODE_META[mode] : null

  return (
    <aside className="sidebar">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            {meta && <span className="dot" style={{ background: meta.accent }} />}
            {meta?.title ?? 'Algoritmo'}
          </div>
          <span className={`status-pill ${status}`}>{STATUS_LABEL[status]}</span>
        </div>

        {meta && <p className="panel-subtitle">{meta.subtitle}</p>}

        <p className="status-text">{message}</p>

        {searchState?.primaryPath && searchState.done && (
          <div className="result-block">
            <span className="result-label">Caminho mais rápido</span>
            <p className="path-line">
              {labelPath(demo, searchState.primaryPath.nodes)} ({searchState.primaryPath.totalMinutes} min)
            </p>
          </div>
        )}

        {knnState?.result && (
          <div className="result-block">
            <span className="result-label">Classificação</span>
            <p className={`vote-result ${knnState.result.label === 'Money Mule' ? 'danger' : 'safe'}`}>
              {knnState.result.label} · {knnState.result.confidence.toFixed(0)}%
            </p>
          </div>
        )}

        {meta && (
          <div className={`note note-${mode}`}>
            <strong>{meta.subtitle}.</strong> {meta.note}
          </div>
        )}
      </div>

      {lessonMode && (
        <div className="panel">
          <DataStructureView demo={demo} />
        </div>
      )}

      <AccountPanel
        node={selectedNode}
        knnResult={knnState?.result ?? null}
      />
    </aside>
  )
}

export { MODES }
