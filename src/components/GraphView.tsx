import ForceGraph2D, { type LinkObject, type NodeObject } from 'react-force-graph-2d'
import type { ForceGraphLink, ForceGraphNode } from '../types'

interface GraphViewProps {
  graphData: { nodes: ForceGraphNode[]; links: ForceGraphLink[] }
  showCommunities: boolean
  showDetection: boolean
  highlightLinkKeys: Set<string>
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
  showCommunities,
  showDetection,
  highlightLinkKeys,
  selectedNodeId,
  onNodeClick,
}: GraphViewProps) {
  return (
    <div className="graph-shell">
      <ForceGraph2D
        graphData={graphData}
        width={undefined}
        height={520}
        backgroundColor="transparent"
        nodeRelSize={6}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={0.85}
        linkWidth={(link) => {
          const graphLink = link as ForceGraphLink
          const from = resolveNodeId(graphLink.source as string | NodeObject)
          const to = resolveNodeId(graphLink.target as string | NodeObject)
          const highlighted = highlightLinkKeys.has(linkKey(from, to))
          return highlighted ? 3 : Math.max(1, Math.log10(graphLink.amount))
        }}
        linkColor={(link) => {
          const graphLink = link as LinkObject & ForceGraphLink
          const from = resolveNodeId(graphLink.source as string | NodeObject)
          const to = resolveNodeId(graphLink.target as string | NodeObject)
          if (highlightLinkKeys.has(linkKey(from, to))) return '#fbbf24'
          return 'rgba(148, 163, 184, 0.55)'
        }}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const graphNode = node as NodeObject & ForceGraphNode
          const radius = Math.sqrt(Math.max(graphNode.val ?? 4, 1)) * 2.2
          const isSelected = graphNode.id === selectedNodeId

          let fillColor = '#64748b'
          if (showDetection && graphNode.isDetectedMule) {
            fillColor = '#fb923c'
          } else if (showCommunities) {
            fillColor = graphNode.color
          } else if (graphNode.isTestAccount) {
            fillColor = graphNode.color
          }

          ctx.beginPath()
          ctx.arc(graphNode.x ?? 0, graphNode.y ?? 0, radius, 0, 2 * Math.PI)
          ctx.fillStyle = fillColor
          ctx.fill()

          if (graphNode.isOnActivePath && showDetection) {
            ctx.strokeStyle = '#fbbf24'
            ctx.lineWidth = 3 / globalScale
            ctx.stroke()
          }

          if (graphNode.isTestAccount || isSelected) {
            ctx.strokeStyle = graphNode.isSuspicious ? '#ff2d55' : '#38bdf8'
            ctx.lineWidth = (isSelected ? 3 : 2) / globalScale
            ctx.stroke()
          } else if (graphNode.isDetectedMule && showDetection) {
            ctx.strokeStyle = '#f97316'
            ctx.lineWidth = 2 / globalScale
            ctx.stroke()
          }

          if (globalScale > 1.1) {
            ctx.font = `${12 / globalScale}px sans-serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            ctx.fillStyle = '#e2e8f0'
            ctx.fillText(graphNode.label, graphNode.x ?? 0, (graphNode.y ?? 0) + radius + 2)
          }
        }}
        onNodeClick={(node) => onNodeClick(node as ForceGraphNode)}
        onBackgroundClick={() => onNodeClick(null)}
      />
    </div>
  )
}

export { linkKey }
