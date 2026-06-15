import { COMMUNITY_COLORS } from '../lib/graphAnalysis'

interface LegendProps {
  showCommunities: boolean
  communityCount: number
}

export function Legend({ showCommunities, communityCount }: LegendProps) {
  return (
    <div className="legend">
      <h3>Legenda</h3>
      {showCommunities ? (
        <ul>
          {Array.from({ length: communityCount }, (_, index) => (
            <li key={index}>
              <span
                className="swatch"
                style={{ background: COMMUNITY_COLORS[index % COMMUNITY_COLORS.length] }}
              />
              Comunidade {index}
            </li>
          ))}
          <li>
            <span className="swatch outline suspicious" />
            Conta nova suspeita
          </li>
        </ul>
      ) : (
        <ul>
          <li>
            <span className="swatch" style={{ background: '#64748b' }} />
            Contas do grafo
          </li>
          <li>
            <span className="swatch outline suspicious" />
            Conta nova classificada
          </li>
        </ul>
      )}
    </div>
  )
}
