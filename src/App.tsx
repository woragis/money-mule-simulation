import { useMemo, useState } from 'react'
import rawData from './data/transactions.json'
import { AccountPanel } from './components/AccountPanel'
import { GraphView } from './components/GraphView'
import { Legend } from './components/Legend'
import {
  buildGraph,
  classifyKnn,
  extractFeatures,
  runLouvain,
  toForceGraph,
} from './lib/graphAnalysis'
import type { ForceGraphNode, TransactionData } from './types'
import './App.css'

const data = rawData as TransactionData

function App() {
  const [showCommunities, setShowCommunities] = useState(false)
  const [showTestAccount, setShowTestAccount] = useState(false)
  const [selectedNode, setSelectedNode] = useState<ForceGraphNode | null>(null)

  const features = useMemo(() => extractFeatures(data), [])
  const graph = useMemo(() => buildGraph(data), [])
  const communities = useMemo(() => runLouvain(graph), [graph])
  const knnResult = useMemo(
    () => classifyKnn(features, data.testAccount),
    [features],
  )

  const communityCount = useMemo(
    () => new Set(communities.values()).size,
    [communities],
  )

  const graphData = useMemo(
    () =>
      toForceGraph(
        data,
        communities,
        showTestAccount ? data.testAccount : undefined,
        showTestAccount ? knnResult : undefined,
      ),
    [communities, knnResult, showTestAccount],
  )

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Grafos · Detecção de Money Mule</p>
          <h1>Money Mule Detector</h1>
          <p className="subtitle">
            Grafo de transferências financeiras com Louvain para comunidades e k-NN
            para classificar contas suspeitas — tudo rodando no React.
          </p>
        </div>
        <div className="controls">
          <button
            type="button"
            className={showCommunities ? 'active' : ''}
            onClick={() => setShowCommunities((value) => !value)}
          >
            {showCommunities ? 'Ocultar comunidades' : 'Mostrar comunidades (Louvain)'}
          </button>
          <button
            type="button"
            className={showTestAccount ? 'active danger' : ''}
            onClick={() => {
              setShowTestAccount((value) => !value)
              setSelectedNode(null)
            }}
          >
            {showTestAccount ? 'Remover conta nova' : 'Classificar conta nova (k-NN)'}
          </button>
        </div>
      </header>

      <section className="stats">
        <article>
          <span>Contas</span>
          <strong>{data.accounts.length}</strong>
        </article>
        <article>
          <span>Transferências</span>
          <strong>{data.transfers.length}</strong>
        </article>
        <article>
          <span>Comunidades</span>
          <strong>{communityCount}</strong>
        </article>
        <article>
          <span>k-NN (conta nova)</span>
          <strong>{knnResult.label}</strong>
        </article>
      </section>

      <main className="layout">
        <GraphView
          graphData={graphData}
          showCommunities={showCommunities}
          selectedNodeId={selectedNode?.id ?? null}
          onNodeClick={setSelectedNode}
        />
        <div className="side">
          <Legend showCommunities={showCommunities} communityCount={communityCount} />
          <AccountPanel
            node={selectedNode}
            knnResult={showTestAccount ? knnResult : null}
          />
        </div>
      </main>
    </div>
  )
}

export default App
