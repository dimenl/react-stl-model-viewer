import { useMemo, useState } from 'react'
import StlModelViewer from '../components/StlModelViewer'

const MODELS = {
  robot:
    'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/stl/binary/pr2_head_pan.stl',
  dragon:
    'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/stl/ascii/slotted_disk.stl',
} as const

type ModelKey = keyof typeof MODELS

export function InteractiveControls() {
  const [model, setModel] = useState<ModelKey>('robot')
  const [showAxes, setShowAxes] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [orbitControls, setOrbitControls] = useState(true)

  const baseColor = useMemo(
    () => (model === 'robot' ? '#cbd5f5' : '#f8fafc'),
    [model],
  )
  const highlightColor = useMemo(
    () => (model === 'robot' ? '#34d399' : '#f97316'),
    [model],
  )

  return (
    <div
      style={{
        display: 'grid',
        gap: '1rem',
        gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
        alignItems: 'start',
        width: '100%',
        maxWidth: '980px',
      }}>
      <div style={{ minHeight: '420px', borderRadius: '18px', overflow: 'hidden' }}>
        <StlModelViewer
          key={model}
          modelUrl={MODELS[model]}
          baseColor={baseColor}
          highlightColor={highlightColor}
          showAxes={showAxes}
          showGrid={showGrid}
          orbitControls={orbitControls}
        />
      </div>
      <aside
        style={{
          padding: '1.25rem 1.5rem',
          borderRadius: '18px',
          background: 'rgba(15,23,42,0.8)',
          border: '1px solid rgba(148,163,184,0.2)',
          display: 'grid',
          gap: '1.25rem',
        }}>
        <header>
          <h3 style={{ margin: '0 0 0.35rem' }}>Interactive controls</h3>
          <p style={{ margin: 0, color: 'rgba(148,163,184,0.85)', fontSize: '0.95rem' }}>
            Swap between models and toggle helpers to see how the viewer adapts.
          </p>
        </header>

        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="radio"
              name="model"
              value="robot"
              checked={model === 'robot'}
              onChange={() => setModel('robot')}
            />
            <span>Robot head (binary STL)</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="radio"
              name="model"
              value="dragon"
              checked={model === 'dragon'}
              onChange={() => setModel('dragon')}
            />
            <span>Slotted disk (ASCII STL)</span>
          </label>
        </div>

        <div style={{ display: 'grid', gap: '0.65rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={showAxes}
              onChange={(event) => setShowAxes(event.target.checked)}
            />
            <span>Show axes helper</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(event) => setShowGrid(event.target.checked)}
            />
            <span>Show grid helper</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={orbitControls}
              onChange={(event) => setOrbitControls(event.target.checked)}
            />
            <span>Enable orbit controls</span>
          </label>
        </div>
      </aside>
    </div>
  )
}

export default InteractiveControls
