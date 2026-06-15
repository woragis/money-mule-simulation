import ForceGraph2D, { type NodeObject } from 'react-force-graph-2d'
import type { ForceGraphLink, ForceGraphNode } from '../types'

interface GraphViewProps {
  graphData: { nodes: ForceGraphNode[]; links: ForceGraphLink[] }
  showCommunities: boolean
  selectedNodeId: string | null
  onNodeClick: (node: ForceGraphNode | null) => void
}

export function GraphView({
  graphData,
  showCommunities,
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
        linkWidth={(link) => Math.max(1, Math.log10((link as ForceGraphLink).amount))}
        linkColor={() => 'rgba(148, 163, 184, 0.55)'}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const graphNode = node as NodeObject & ForceGraphNode
          const radius = Math.sqrt(Math.max(graphNode.val ?? 4, 1)) * 2.2
          const isSelected = graphNode.id === selectedNodeId
          const fillColor = showCommunities
            ? graphNode.color
            : graphNode.isTestAccount
              ? graphNode.color
              : '#64748b'

          ctx.beginPath()
          ctx.arc(graphNode.x ?? 0, graphNode.y ?? 0, radius, 0, 2 * Math.PI)
          ctx.fillStyle = fillColor
          ctx.fill()

          if (graphNode.isTestAccount || isSelected) {
            ctx.strokeStyle = graphNode.isSuspicious ? '#ff2d55' : '#38bdf8'
            ctx.lineWidth = (isSelected ? 3 : 2) / globalScale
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
