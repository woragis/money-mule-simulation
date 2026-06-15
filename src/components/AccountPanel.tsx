import type { ForceGraphNode, KnnResult } from '../types'

interface AccountPanelProps {
  node: ForceGraphNode | null
  knnResult: KnnResult | null
}

export function AccountPanel({ node, knnResult }: AccountPanelProps) {
  if (!node) {
    return (
      <aside className="panel">
        <h2>Detalhes da conta</h2>
        <p className="muted">Clique em um nó para ver entradas, saídas e classificação.</p>
      </aside>
    )
  }

  return (
    <aside className="panel">
      <h2>{node.label}</h2>
      <dl className="details">
        <div>
          <dt>ID</dt>
          <dd>{node.id}</dd>
        </div>
        <div>
          <dt>Entradas</dt>
          <dd>{node.inCount}</dd>
        </div>
        <div>
          <dt>Saídas</dt>
          <dd>{node.outCount}</dd>
        </div>
        <div>
          <dt>Tempo médio</dt>
          <dd>{node.avgMinutes} min</dd>
        </div>
        {node.community >= 0 && (
          <div>
            <dt>Comunidade Louvain</dt>
            <dd>{node.community}</dd>
          </div>
        )}
        {node.accountType && (
          <div>
            <dt>Tipo real (dataset)</dt>
            <dd>{node.accountType}</dd>
          </div>
        )}
        {node.profile && (
          <div>
            <dt>Perfil</dt>
            <dd>{node.profile === 'poor' ? 'Usuário pobre' : 'Conta rica'}</dd>
          </div>
        )}
        {node.balance != null && (
          <div>
            <dt>Saldo típico</dt>
            <dd>
              {node.balance.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </dd>
          </div>
        )}
        {node.classification && (
          <div>
            <dt>Classificação k-NN</dt>
            <dd className={node.isSuspicious ? 'danger' : 'safe'}>
              {node.classification}
            </dd>
          </div>
        )}
        {node.isDetectedMule && (
          <div>
            <dt>Detecção por grafo</dt>
            <dd className="warning">Suspeita (caminho rápido)</dd>
          </div>
        )}
      </dl>

      {node.isTestAccount && knnResult && (
        <section className="knn-block">
          <h3>Vizinhos mais próximos</h3>
          <ul>
            {knnResult.neighbors.map((neighbor) => (
              <li key={neighbor.id}>
                <strong>{neighbor.label}</strong> — {neighbor.knownClass} (dist.{' '}
                {neighbor.distance.toFixed(1)})
              </li>
            ))}
          </ul>
          <p className="confidence">
            Confiança: {knnResult.confidence.toFixed(0)}%
          </p>
        </section>
      )}
    </aside>
  )
}
