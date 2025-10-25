import { useCallback, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import StlModelViewer, {
  type FaceSelectionEvent,
  type StlModelViewerProps,
} from './components/StlModelViewer'
import './App.css'

const DEMO_MODEL_URL =
  'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/stl/binary/pr2_head_pan.stl'

type OrientationSnapshot = FaceSelectionEvent['orientation'] | null
type BoundingSnapshot = Parameters<NonNullable<StlModelViewerProps['onLoad']>>[0]['boundingBox'] | null

function formatTuple(values: number[], digits = 3) {
  return values.map((value) => value.toFixed(digits)).join(', ')
}

function App() {
  const [file, setFile] = useState<File | null>(null)
  const [orientation, setOrientation] = useState<OrientationSnapshot>(null)
  const [bounds, setBounds] = useState<BoundingSnapshot>(null)
  const [faceSelectionEnabled, setFaceSelectionEnabled] = useState(true)

  const modelUrl = useMemo(() => (file ? undefined : DEMO_MODEL_URL), [file])

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const [selected] = event.target.files ?? []
      setFile(selected ?? null)
      setOrientation(null)
    },
    []
  )

  const handleResetToDemo = useCallback(() => {
    setFile(null)
    setOrientation(null)
  }, [])

  const handleFaceSelect = useCallback((event: FaceSelectionEvent) => {
    setOrientation(event.orientation)
  }, [])

  const handleLoad = useCallback<NonNullable<StlModelViewerProps['onLoad']>>((info) => {
    setBounds(info.boundingBox)
  }, [])

  return (
    <div className="app">
      <section className="app-viewer">
        <div className="app-header">
          <h1>react-stl-model-viewer</h1>
          <p>
            A lightweight React component that loads STL meshes, supports orbit controls, and lets
            designers flatten any face onto the build surface with a callback describing the
            resulting orientation.
          </p>
        </div>
        <div className="viewer-shell">
          <StlModelViewer
            key={modelUrl ?? file?.name ?? 'stl-viewer'}
            modelUrl={modelUrl}
            file={file ?? undefined}
            enableFaceSelection={faceSelectionEnabled}
            onFaceSelect={handleFaceSelect}
            onLoad={handleLoad}
          />
        </div>
        <div className="viewer-actions">
          <button
            type="button"
            onClick={() => {
              setFaceSelectionEnabled((previous) => !previous)
              setOrientation(null)
            }}
            className="toggle-selection">
            {faceSelectionEnabled ? 'Disable face selection' : 'Enable face selection'}
          </button>
          <span>
            {faceSelectionEnabled
              ? 'Click a face to flatten it onto the build surface.'
              : 'Face selection is currently disabled.'}
          </span>
        </div>
      </section>

      <section className="app-sidebar">
        <div className="panel">
          <h2>Try it with your own STL</h2>
          <p>Drop in a binary or ASCII STL file to inspect faces and capture the flattened pose.</p>

          <label className="file-input">
            <span>Select STL file</span>
            <input type="file" accept=".stl" onChange={handleFileChange} />
          </label>

          {file ? (
            <button className="secondary" type="button" onClick={handleResetToDemo}>
              Use demo model
            </button>
          ) : null}
        </div>

        <div className="panel panel--secondary">
          <h3>Current Orientation</h3>
          <p>
            {faceSelectionEnabled
              ? 'Select a face on the model to capture the orientation after it is laid flat.'
              : 'Enable face selection to capture orientation data.'}
          </p>
          {orientation ? (
            <dl className="metrics">
              <div>
                <dt>Quaternion</dt>
                <dd>{formatTuple(orientation.quaternion, 4)}</dd>
              </div>
              <div>
                <dt>Euler (rad)</dt>
                <dd>{formatTuple(orientation.euler, 3)}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>{formatTuple(orientation.position, 3)}</dd>
              </div>
            </dl>
          ) : (
            <p className="placeholder">Select any face to see orientation values.</p>
          )}
        </div>

        <div className="panel panel--secondary">
          <h3>Model bounds</h3>
          {bounds ? (
            <dl className="metrics">
              <div>
                <dt>Min</dt>
                <dd>{formatTuple(bounds.min)}</dd>
              </div>
              <div>
                <dt>Max</dt>
                <dd>{formatTuple(bounds.max)}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{formatTuple(bounds.size)}</dd>
              </div>
            </dl>
          ) : (
            <p className="placeholder">Bounds available after the STL loads.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default App
