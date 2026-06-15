import { LESSON_HINTS, MODE_META } from '../constants/theme'
import type { GraphDemoController } from '../hooks/useGraphDemo'
import type { DemoMode } from '../types/animation'

interface DataStructureViewProps {
  demo: GraphDemoController
}

function isSearchMode(mode: DemoMode): mode is 'bfs-temporal' | 'greedy-fast-chain' {
  return mode === 'bfs-temporal' || mode === 'greedy-fast-chain'
}

export function DataStructureView({ demo }: DataStructureViewProps) {
  const { mode, searchState, louvainState, knnState } = demo

  if (mode === 'idle') {
    return (
      <div className="ds-view">
        <div className="ds-title">Modo aula</div>
        <p className="ds-empty">Selecione um algoritmo para ver fila, comunidades ou comparações k-NN.</p>
      </div>
    )
  }

  if (isSearchMode(mode) && searchState) {
    const hint = searchState.done
      ? 'Busca finalizada — revise o caminho rápido e as contas suspeitas.'
      : LESSON_HINTS[mode].running

    return (
      <div className="ds-view">
        <div className="ds-title" style={{ color: MODE_META[mode].accent }}>
          {mode === 'bfs-temporal' ? 'Fila BFS (FIFO)' : 'Greedy — aresta mínima'}
        </div>

        {searchState.currentLabel && (
          <div className="ds-current">
            <span className="ds-label">Expandindo agora</span>
            <span className="ds-chip current">{searchState.currentLabel}</span>
          </div>
        )}

        <div className="ds-frontier">
          <span className="ds-label">
            Fronteira ({searchState.frontierSnapshot.length}{' '}
            {searchState.frontierSnapshot.length === 1 ? 'nó' : 'nós'})
          </span>
          {searchState.frontierSnapshot.length === 0 ? (
            <span className="ds-empty">vazia</span>
          ) : (
            <ul className="ds-list">
              {searchState.frontierSnapshot.slice(0, 8).map((item, index) => (
                <li key={`${item.id}-${index}`}>
                  <span className={`ds-chip ${index === 0 ? 'next' : ''}`}>
                    {item.label}
                    <span className="ds-pri"> {item.time} min</span>
                  </span>
                  {index === 0 && mode === 'bfs-temporal' && (
                    <span className="ds-hint">← sai primeiro</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="lesson-hint">{hint}</p>
      </div>
    )
  }

  if (mode === 'louvain' && louvainState) {
    const unique = [...new Set(louvainState.communities.values())].sort((a, b) => a - b)
    return (
      <div className="ds-view">
        <div className="ds-title" style={{ color: MODE_META.louvain.accent }}>
          Comunidades Louvain
        </div>
        <ul className="ds-list">
          {unique.map((community) => (
            <li key={community}>
              <span
                className={`ds-chip ${louvainState.revealedCommunities.has(community) ? 'next' : ''}`}
              >
                Comunidade {community}
              </span>
              {louvainState.revealedCommunities.has(community) ? ' revelada' : ' oculta'}
            </li>
          ))}
        </ul>
        <p className="lesson-hint">
          Contas na mesma comunidade transferem dinheiro entre si com mais frequência — padrão típico de quadrilhas.
        </p>
      </div>
    )
  }

  if (mode === 'knn' && knnState) {
    return (
      <div className="ds-view">
        <div className="ds-title" style={{ color: MODE_META.knn.accent }}>
          Comparações k-NN
        </div>
        {knnState.compared.length === 0 ? (
          <span className="ds-empty">Aguardando comparações…</span>
        ) : (
          <ul className="ds-list">
            {knnState.compared.map((item) => (
              <li key={item.id}>
                <span className="ds-chip">
                  {item.label}
                  <span className="ds-pri"> d={item.distance.toFixed(1)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {knnState.topNeighbors.length > 0 && (
          <div className="ds-frontier">
            <span className="ds-label">Top k = 3</span>
            <ul className="ds-list">
              {knnState.topNeighbors.map((item) => (
                <li key={item.id}>
                  <span className="ds-chip next">
                    {item.label} · {item.knownClass}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="lesson-hint">
          k-NN classifica pela maioria entre os vizinhos mais próximos em (entradas, saídas, tempo médio).
        </p>
      </div>
    )
  }

  return null
}
