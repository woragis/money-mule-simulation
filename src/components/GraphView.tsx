import { useEffect, useRef, useState } from 'react'
import ForceGraph2D, {
  type ForceGraphMethods,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d'
import { COLORS } from '../constants/theme'
import type { ForceGraphData, ForceGraphLink, ForceGraphNode } from '../types'
import type { GraphVisualState } from '../types/animation'

interface GraphViewProps {
  graphData: ForceGraphData
  visualState: GraphVisualState
  selectedNodeId: string | null
  onNodeClick: (node: ForceGraphNode | null) => void
}

function linkKey(source: string, target: string): string {
  return `${source}|${target}`
}

function resolveNodeId(value: string | NodeObject): string {
  return typeof value === 'object' ? String(value.id) : value
}

function typeBadge(type: ForceGraphNode['accountType']): string {
  if (type === 'criminal') return 'GOL'
  if (type === 'mule') return 'MUL'
  if (type === 'normal') return 'OK'
  return 'NEW'
}

function tuneForces(fg: ForceGraphMethods, nodeCount: number) {
  const repulsion = Math.min(520, 100 + nodeCount * 6)
  const linkDistance = nodeCount > 40 ? 55 : 80

  fg.d3Force('charge')?.strength(-repulsion)
  fg.d3Force('link')?.distance(linkDistance)
  fg.d3Force('center')?.strength(0.04)
}

export function GraphView({
  graphData,
  visualState,
  selectedNodeId,
  onNodeClick,
}: GraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<ForceGraphMethods | undefined>(undefined)
  const [width, setWidth] = useState(640)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width)
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const fg = graphRef.current
    if (!fg) return

    tuneForces(fg, graphData.nodes.length)
    fg.d3ReheatSimulation()
  }, [graphData])

  const {
    mode,
    visitedIds,
    frontierIds,
    currentNodeId,
    highlightLinkKeys,
    suspectedIds,
    knnHighlightedIds,
    separateLayout,
  } = visualState

  const isSearch = mode === 'bfs-temporal' || mode === 'greedy-fast-chain'
  const isLouvain = mode === 'louvain'
  const isKnn = mode === 'knn'

  return (
    <div className="graph-panel">
      <div className="graph-panel-head">
        <span>Grafo de transferências</span>
        <span className="graph-panel-meta">
          {graphData.nodes.length} nós · {graphData.links.length} arestas · arraste para mover
        </span>
      </div>
      <div ref={containerRef} className="graph-shell">
        <ForceGraph2D
          ref={graphRef}
          graphData={graphData}
          width={width}
          height={420}
          backgroundColor="rgba(0,0,0,0)"
          warmupTicks={80}
          cooldownTicks={Infinity}
          d3AlphaDecay={0.015}
          d3VelocityDecay={0.25}
          enableNodeDrag
          enableZoomInteraction
          enablePanInteraction
          nodeRelSize={5}
          linkDirectionalArrowLength={4.5}
          linkDirectionalArrowRelPos={0.92}
          linkCurvature={0.12}
          linkWidth={(link) => {
            const graphLink = link as ForceGraphLink
            const from = resolveNodeId(graphLink.source as string | NodeObject)
            const to = resolveNodeId(graphLink.target as string | NodeObject)
            if (highlightLinkKeys.has(linkKey(from, to))) return 2.8
            return 1.1
          }}
          linkColor={(link) => {
            const graphLink = link as LinkObject & ForceGraphLink
            const from = resolveNodeId(graphLink.source as string | NodeObject)
            const to = resolveNodeId(graphLink.target as string | NodeObject)
            if (highlightLinkKeys.has(linkKey(from, to))) return COLORS.path
            return 'rgba(90, 88, 102, 0.35)'
          }}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const graphNode = node as NodeObject & ForceGraphNode
            const x = graphNode.x ?? 0
            const y = graphNode.y ?? 0
            const radius = 9
            const isSelected = graphNode.id === selectedNodeId
            const isCurrent = graphNode.id === currentNodeId
            const isVisited = visitedIds.has(graphNode.id)
            const isFrontier = frontierIds.has(graphNode.id)
            const isSuspect = suspectedIds.has(graphNode.id)
            const isKnnHot = knnHighlightedIds.has(graphNode.id)

            let fillColor: string = '#3d4050'
            let ringColor: string = 'rgba(255,255,255,0.12)'

            if (mode === 'idle' || !separateLayout) {
              fillColor = '#3d4050'
              ringColor = 'rgba(255,255,255,0.1)'
            } else if (graphNode.isRoot) {
              fillColor = COLORS.criminal
              ringColor = 'rgba(224, 91, 138, 0.75)'
            } else if (graphNode.isCleared) {
              fillColor = '#2d4a3e'
              ringColor = 'rgba(45, 212, 191, 0.45)'
            } else if (graphNode.accountType === 'criminal') {
              fillColor = COLORS.criminal
              ringColor = 'rgba(224, 91, 138, 0.45)'
            } else if (graphNode.accountType === 'normal') {
              fillColor = '#3f4858'
              ringColor = 'rgba(100, 116, 139, 0.35)'
            } else if (graphNode.accountType === 'mule') {
              fillColor = '#5a4a38'
              ringColor = 'rgba(251, 146, 60, 0.35)'
            }

            if (separateLayout && isSearch && isSuspect) {
              fillColor = COLORS.mule
              ringColor = 'rgba(251, 146, 60, 0.6)'
            }
            if (isLouvain && separateLayout && !isSuspect && !graphNode.isCleared) {
              fillColor = graphNode.color
            }
            if (isSearch && isVisited && !isCurrent && !isSuspect) fillColor = COLORS.visited
            if (isSearch && isFrontier && !isCurrent) {
              fillColor = COLORS.bfsDim
              ringColor = 'rgba(56, 189, 248, 0.55)'
            }
            if (isCurrent) {
              fillColor = '#f8fafc'
              ringColor = COLORS.path
            }
            if (graphNode.isTestAccount) {
              fillColor = graphNode.isSuspicious ? '#ff2d55' : '#64748b'
              ringColor = graphNode.isSuspicious
                ? 'rgba(255, 45, 85, 0.55)'
                : 'rgba(56, 189, 248, 0.45)'
            }
            if (isKnn && isKnnHot) {
              fillColor = COLORS.knn
              ringColor = 'rgba(244, 114, 182, 0.55)'
            }

            ctx.beginPath()
            ctx.arc(x, y, radius + 4, 0, 2 * Math.PI)
            ctx.fillStyle = ringColor
            ctx.fill()

            ctx.beginPath()
            ctx.arc(x, y, radius, 0, 2 * Math.PI)
            ctx.fillStyle = fillColor
            ctx.fill()

            if (graphNode.isOnActivePath && isSearch) {
              ctx.strokeStyle = COLORS.path
              ctx.lineWidth = 2.5 / globalScale
              ctx.stroke()
            }

            if (isSelected || isCurrent || graphNode.isTestAccount) {
              ctx.strokeStyle = isSelected ? '#38bdf8' : ringColor
              ctx.lineWidth = (isSelected ? 2.5 : 1.8) / globalScale
              ctx.stroke()
            }

            if (graphNode.isRoot && separateLayout) {
              ctx.strokeStyle = '#e05b8a'
              ctx.lineWidth = 3 / globalScale
              ctx.stroke()
            }

            const label = graphNode.label.split(' · ')[0]

            if (globalScale > 0.55) {
              ctx.font = `600 ${10 / globalScale}px Syne, sans-serif`
              ctx.textAlign = 'center'
              ctx.textBaseline = 'top'
              ctx.fillStyle = '#e8e6e0'
              ctx.fillText(label, x, y + radius + 5)

              const badge = graphNode.isTestAccount ? 'NEW' : typeBadge(graphNode.accountType)
              ctx.font = `700 ${7 / globalScale}px "Space Mono", monospace`
              ctx.fillStyle = 'rgba(107, 106, 114, 0.95)'
              ctx.fillText(badge, x, y + radius + 17)
            }
          }}
          onNodeClick={(node) => onNodeClick(node as ForceGraphNode)}
          onBackgroundClick={() => onNodeClick(null)}
          onNodeDragEnd={(node) => {
            node.fx = undefined
            node.fy = undefined
          }}
        />
      </div>
    </div>
  )
}

export { linkKey }
