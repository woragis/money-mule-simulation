import { useState } from 'react'
import { DemoSidebar, MODES } from './components/DemoSidebar'
import { GraphView } from './components/GraphView'
import { SCENARIOS } from './data/scenarios'
import { MODE_META } from './constants/theme'
import { useGraphDemo } from './hooks/useGraphDemo'
import { SPEED_OPTIONS } from './types/animation'
import './App.css'

function App() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id)
  const scenario = SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0]
  const demo = useGraphDemo(scenario.data)

  return (
    <div className="page">
      <div className="shell">
        <header className="top">
          <div className="brand">
            <p className="eyebrow">Grafos · Unipe CC</p>
            <h1>
              Money Mule <span>Detector</span>
            </h1>
            <p className="lede">
              Visualize buscas, comunidades e classificação em grafos financeiros sintéticos.
            </p>
          </div>
        </header>

        <section className="scenario-row">
          <span className="section-label">Cenário</span>
          <div className="scenario-cards">
            {SCENARIOS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`scenario-card ${item.id === scenarioId ? 'active' : ''}`}
                onClick={() => setScenarioId(item.id)}
                disabled={demo.isRunning}
              >
                <strong>{item.name}</strong>
                <span>{item.description}</span>
                <em>{item.tag}</em>
              </button>
            ))}
          </div>
        </section>

        <section className="toolbar">
          <div className="toolbar-group">
            <span className="section-label">Algoritmo</span>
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
          </div>

          <div className="toolbar-group playback">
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
          </div>

          <div className="toolbar-group">
            <span className="section-label">Velocidade</span>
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
          </div>

          <label className="toggle">
            <input
              type="checkbox"
              checked={demo.lessonMode}
              onChange={() => demo.setLessonMode((value) => !value)}
            />
            Modo aula
          </label>
        </section>

        <section className="stats">
          <article>
            <span>Cenário</span>
            <strong>{scenario.name}</strong>
          </article>
          <article>
            <span>Contas</span>
            <strong>{scenario.data.accounts.length}</strong>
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
          <span>Money Mule Detection · Louvain · k-NN · BFS · Greedy</span>
        </footer>
      </div>
    </div>
  )
}

export default App
