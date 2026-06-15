import rawData from './data/transactions.json'
import { DemoSidebar, MODES } from './components/DemoSidebar'
import { GraphView } from './components/GraphView'
import { MODE_META } from './constants/theme'
import { useGraphDemo } from './hooks/useGraphDemo'
import type { TransactionData } from './types'
import { SPEED_OPTIONS } from './types/animation'
import './App.css'

const data = rawData as TransactionData

function App() {
  const demo = useGraphDemo(data)

  return (
    <div className="app">
      <header>
        <div className="header-left">
          <h1>
            Money Mule <span className="accent">Detector</span>
          </h1>
          <p>Visualizador de grafos financeiros — detecção de mulas em tempo real</p>
          <div className="tags">
            <span className="tag">Grafos</span>
            <span className="tag">Louvain · k-NN · BFS · Greedy</span>
            <span className="tag">Ciência da Computação</span>
          </div>
        </div>

        <div className="controls">
          <div className="mode-tabs">
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={`btn mode ${demo.mode === mode ? 'active' : ''}`}
                style={
                  demo.mode === mode
                    ? { borderColor: MODE_META[mode].accent, color: MODE_META[mode].accent }
                    : undefined
                }
                onClick={() => demo.startMode(mode)}
                disabled={demo.isRunning}
              >
                {MODE_META[mode].title}
              </button>
            ))}
          </div>

          <div className="sep" />

          <button
            type="button"
            className="btn primary"
            onClick={demo.runAll}
            disabled={demo.mode === 'idle' || demo.isRunning}
          >
            ▶ Executar
          </button>
          <button
            type="button"
            className="btn"
            onClick={demo.handleStep}
            disabled={demo.mode === 'idle' || demo.isRunning}
          >
            → Passo
          </button>
          <button type="button" className="btn" onClick={demo.resetAll}>
            ⟳ Reset
          </button>

          <div className="sep" />

          <div className="speed-group">
            {SPEED_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`btn ${demo.speed === value ? 'active' : ''}`}
                onClick={() => demo.setSpeed(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`btn ${demo.lessonMode ? 'active' : ''}`}
            onClick={() => demo.setLessonMode((value) => !value)}
          >
            Modo aula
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
          <strong>{demo.communityCount}</strong>
        </article>
        <article>
          <span>Visitadas</span>
          <strong>{demo.searchState?.visited.size ?? '—'}</strong>
        </article>
        <article>
          <span>Suspeitas</span>
          <strong>{demo.searchState?.suspectedIds.size ?? '—'}</strong>
        </article>
      </section>

      <main className="workspace">
        <GraphView
          graphData={demo.graphData}
          visualState={demo.visualState}
          selectedNodeId={demo.selectedNode?.id ?? null}
          onNodeClick={demo.setSelectedNode}
        />
        <DemoSidebar demo={demo} />
      </main>

      <footer>
        <span>Grafos — Money Mule Detection — Unipe CC</span>
      </footer>
    </div>
  )
}

export default App
