import ForceGraph2D, { type LinkObject, type NodeObject } from 'react-force-graph-2d'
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

export function GraphView({
  graphData,
  visualState,
  selectedNodeId,
  onNodeClick,
}: GraphViewProps) {
  const {
    mode,
    visitedIds,
    frontierIds,
    currentNodeId,
    highlightLinkKeys,
    suspectedIds,
    knnHighlightedIds,
  } = visualState

  const isSearch = mode === 'bfs-temporal' || mode === 'greedy-fast-chain'
  const isLouvain = mode === 'louvain'
  const isKnn = mode === 'knn'

  return (
    <div className="graph-shell">
      <ForceGraph2D
        graphData={graphData}
        width={undefined}
        height={560}
        backgroundColor="transparent"
        cooldownTicks={0}
        nodeRelSize={6}
        linkDirectionalArrowLength={5}
        linkDirectionalArrowRelPos={0.85}
        linkWidth={(link) => {
          const graphLink = link as ForceGraphLink
          const from = resolveNodeId(graphLink.source as string | NodeObject)
          const to = resolveNodeId(graphLink.target as string | NodeObject)
          if (highlightLinkKeys.has(linkKey(from, to))) return 3.5
          return Math.max(1.2, Math.log10(graphLink.amount))
        }}
        linkColor={(link) => {
          const graphLink = link as LinkObject & ForceGraphLink
          const from = resolveNodeId(graphLink.source as string | NodeObject)
          const to = resolveNodeId(graphLink.target as string | NodeObject)
          if (highlightLinkKeys.has(linkKey(from, to))) return COLORS.path
          return 'rgba(107, 106, 114, 0.45)'
        }}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const graphNode = node as NodeObject & ForceGraphNode
          const radius = Math.sqrt(Math.max(graphNode.val ?? 4, 1)) * 2.4
          const isSelected = graphNode.id === selectedNodeId
          const isCurrent = graphNode.id === currentNodeId
          const isVisited = visitedIds.has(graphNode.id)
          const isFrontier = frontierIds.has(graphNode.id)
          const isSuspect = suspectedIds.has(graphNode.id)
          const isKnnHot = knnHighlightedIds.has(graphNode.id)

          let fillColor: string = COLORS.normal

          if (graphNode.accountType === 'criminal') fillColor = COLORS.criminal
          if (isSearch && isSuspect && graphNode.accountType !== 'criminal') fillColor = COLORS.mule
          if (isLouvain || (mode === 'idle' && graphNode.community >= 0)) {
            fillColor = graphNode.color
          }
          if (isSearch && isVisited && !isCurrent && !isSuspect) fillColor = COLORS.visited
          if (isSearch && isFrontier && !isCurrent) fillColor = COLORS.bfsDim
          if (isCurrent) fillColor = COLORS.current
          if (graphNode.isTestAccount) {
            fillColor = graphNode.isSuspicious ? '#ff2d55' : COLORS.normal
          }
          if (isKnn && isKnnHot) fillColor = COLORS.knn

          ctx.beginPath()
          ctx.arc(graphNode.x ?? 0, graphNode.y ?? 0, radius, 0, 2 * Math.PI)
          ctx.fillStyle = fillColor
          ctx.fill()

          if (graphNode.isOnActivePath && isSearch) {
            ctx.strokeStyle = COLORS.path
            ctx.lineWidth = 3 / globalScale
            ctx.stroke()
          }

          if (isSelected) {
            ctx.strokeStyle = '#38bdf8'
            ctx.lineWidth = 3 / globalScale
            ctx.stroke()
          } else if (isCurrent) {
            ctx.strokeStyle = COLORS.path
            ctx.lineWidth = 2.5 / globalScale
            ctx.stroke()
          } else if (isFrontier && isSearch) {
            ctx.strokeStyle = COLORS.frontier
            ctx.lineWidth = 1.8 / globalScale
            ctx.stroke()
          } else if (graphNode.isTestAccount) {
            ctx.strokeStyle = graphNode.isSuspicious ? '#ff2d55' : '#38bdf8'
            ctx.lineWidth = 2 / globalScale
            ctx.stroke()
          }

          ctx.font = `${Math.max(10, 12 / globalScale)}px "Space Mono", monospace`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          ctx.fillStyle = COLORS.text
          ctx.fillText(graphNode.label, graphNode.x ?? 0, (graphNode.y ?? 0) + radius + 3)
        }}
        onNodeClick={(node) => onNodeClick(node as ForceGraphNode)}
        onBackgroundClick={() => onNodeClick(null)}
      />
    </div>
  )
}

export { linkKey }
