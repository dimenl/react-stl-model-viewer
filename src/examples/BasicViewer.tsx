import { useState } from 'react'
import StlModelViewer, { type FaceSelectionEvent } from '../components/StlModelViewer'

const MODEL_URL =
  'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/stl/binary/pr2_head_pan.stl'

function formatValue(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : '—'
}

function formatTuple(values: number[]) {
  return values.map(formatValue).join(', ')
}

export function BasicViewer() {
  const [orientation, setOrientation] = useState<FaceSelectionEvent['orientation'] | null>(null)
  const [faceSelectionEnabled, setFaceSelectionEnabled] = useState(true)

  return (
    <div style={{ display: 'grid', gap: '1.25rem', width: '100%', height: '100%' }}>
      <StlModelViewer
        modelUrl={MODEL_URL}
        enableFaceSelection={faceSelectionEnabled}
        onFaceSelect={(event) => setOrientation(event.orientation)}
      />
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => {
            setFaceSelectionEnabled((previous) => !previous)
            setOrientation(null)
          }}
          style={{
            padding: '0.6rem 1.1rem',
            borderRadius: '10px',
            border: '1px solid rgba(148,163,184,0.35)',
            background: faceSelectionEnabled ? 'rgba(56,189,248,0.1)' : 'transparent',
            color: '#e2e8f0',
            cursor: 'pointer',
            fontSize: '0.95rem',
          }}>
          {faceSelectionEnabled ? 'Disable' : 'Enable'} face selection
        </button>
        <span style={{ color: 'rgba(148,163,184,0.85)', fontSize: '0.9rem' }}>
          {faceSelectionEnabled
            ? 'Click a face to flatten it and capture orientation.'
            : 'Face selection is disabled.'}
        </span>
      </div>
      <div
        style={{
          borderRadius: '16px',
          padding: '1rem 1.25rem',
          background: 'rgba(15,23,42,0.75)',
          border: '1px solid rgba(148,163,184,0.2)',
        }}>
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Orientation snapshot</h3>
        {orientation ? (
          <dl style={{ display: 'grid', gap: '0.65rem', margin: 0 }}>
            <div>
              <dt style={{ fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.65 }}>
                Quaternion
              </dt>
              <dd
                style={{
                  margin: 0,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '0.95rem',
                }}>
                {formatTuple(orientation.quaternion)}
              </dd>
            </div>
            <div>
              <dt style={{ fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.65 }}>
                Euler (rad)
              </dt>
              <dd
                style={{
                  margin: 0,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '0.95rem',
                }}>
                {formatTuple(orientation.euler)}
              </dd>
            </div>
            <div>
              <dt style={{ fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.65 }}>
                Position
              </dt>
              <dd
                style={{
                  margin: 0,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '0.95rem',
                }}>
                {formatTuple(orientation.position)}
              </dd>
            </div>
          </dl>
        ) : (
          <p style={{ margin: 0, color: 'rgba(148,163,184,0.85)' }}>
            Click any face to see the flattened pose values.
          </p>
        )}
      </div>
    </div>
  )
}

export default BasicViewer
