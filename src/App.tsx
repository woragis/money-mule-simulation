import { useMemo, useState } from 'react'
import rawData from './data/transactions.json'
import { AccountPanel } from './components/AccountPanel'
import { DetectionPanel } from './components/DetectionPanel'
import { GraphView, linkKey } from './components/GraphView'
import { Legend } from './components/Legend'
import {
  buildGraph,
  classifyKnn,
  extractFeatures,
  runLouvain,
  toForceGraph,
} from './lib/graphAnalysis'
import {
  detectMulesBfsTemporal,
  detectMulesGreedy,
  type DetectionResult,
} from './lib/pathDetection'
import type { ForceGraphNode, TransactionData } from './types'
import './App.css'

const data = rawData as TransactionData
const MAX_MINUTES = 60

function buildHighlightLinks(path: string[] | undefined): Set<string> {
  const keys = new Set<string>()
  if (!path) return keys

  for (let index = 0; index < path.length - 1; index += 1) {
    keys.add(linkKey(path[index], path[index + 1]))
  }

  return keys
}

function App() {
  const [showCommunities, setShowCommunities] = useState(false)
  const [showTestAccount, setShowTestAccount] = useState(false)
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null)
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

  const suspectedIds = useMemo(
    () => new Set(detectionResult?.suspectedIds ?? []),
    [detectionResult],
  )

  const highlightLinkKeys = useMemo(
    () => buildHighlightLinks(detectionResult?.primaryPath?.nodes),
    [detectionResult],
  )

  const graphData = useMemo(
    () =>
      toForceGraph(data, communities, {
        testAccount: showTestAccount ? data.testAccount : undefined,
        classification: showTestAccount ? knnResult : undefined,
        suspectedIds: detectionResult ? suspectedIds : undefined,
        activePath: detectionResult?.primaryPath?.nodes,
      }),
    [communities, detectionResult, knnResult, showTestAccount, suspectedIds],
  )

  const runDetection = (mode: 'bfs' | 'greedy') => {
    const result =
      mode === 'bfs'
        ? detectMulesBfsTemporal(data, MAX_MINUTES)
        : detectMulesGreedy(data, MAX_MINUTES)

    setDetectionResult(result)
    setShowCommunities(false)
    setSelectedNode(null)
  }

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Grafos · Detecção de Money Mule</p>
          <h1>Money Mule Detector</h1>
          <p className="subtitle">
            Louvain para comunidades, k-NN para classificação e BFS/Greedy para
            rastrear dinheiro que passa rápido pelo grafo.
          </p>
        </div>
        <div className="controls">
          <button
            type="button"
            className={showCommunities ? 'active' : ''}
            onClick={() => {
              setShowCommunities((value) => !value)
              if (!showCommunities) setDetectionResult(null)
            }}
          >
            {showCommunities ? 'Ocultar comunidades' : 'Louvain'}
          </button>
          <button
            type="button"
            className={detectionResult?.algorithm === 'bfs-temporal' ? 'active warn' : ''}
            onClick={() => runDetection('bfs')}
          >
            BFS temporal (≤ {MAX_MINUTES} min)
          </button>
          <button
            type="button"
            className={
              detectionResult?.algorithm === 'greedy-fast-chain' ? 'active warn' : ''
            }
            onClick={() => runDetection('greedy')}
          >
            Greedy (aresta mais rápida)
          </button>
          <button
            type="button"
            className={showTestAccount ? 'active danger' : ''}
            onClick={() => {
              setShowTestAccount((value) => !value)
              setSelectedNode(null)
            }}
          >
            {showTestAccount ? 'Remover conta nova' : 'k-NN (conta nova)'}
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
          <span>Suspeitas (grafo)</span>
          <strong>{detectionResult?.suspectedIds.length ?? '—'}</strong>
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
          showDetection={detectionResult !== null}
          highlightLinkKeys={highlightLinkKeys}
          selectedNodeId={selectedNode?.id ?? null}
          onNodeClick={setSelectedNode}
        />
        <div className="side">
          <Legend
            showCommunities={showCommunities}
            showDetection={detectionResult !== null}
            communityCount={communityCount}
          />
          <DetectionPanel result={detectionResult} data={data} />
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
