import type { CSSProperties } from 'react'
import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, useLoader } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader'
import * as THREE from 'three'

type OrientationInfo = {
  quaternion: [number, number, number, number]
  euler: [number, number, number]
  position: [number, number, number]
}

type BoundingBoxInfo = {
  min: [number, number, number]
  max: [number, number, number]
  size: [number, number, number]
}

export type FaceSelectionEvent = {
  faceIndex: number
  normal: [number, number, number]
  orientation: OrientationInfo
}

export type ModelUpAxis = 'x' | 'y' | 'z' | '-x' | '-y' | '-z'

export type StlModelViewerProps = {
  modelUrl?: string
  file?: File | Blob
  backgroundColor?: string
  baseColor?: string
  highlightColor?: string
  showGrid?: boolean
  showAxes?: boolean
  orbitControls?: boolean
  enableFaceSelection?: boolean
  modelUpAxis?: ModelUpAxis
  initialRotation?: [number, number, number]
  onFaceSelect?: (event: FaceSelectionEvent) => void
  onLoad?: (info: { boundingBox: BoundingBoxInfo }) => void
  className?: string
  style?: CSSProperties
}

type StlModelContentProps = {
  sourceUrl: string
  baseColor: string
  highlightColor: string
  showAxes: boolean
  enableFaceSelection: boolean
  modelUpAxis?: ModelUpAxis
  initialRotation?: [number, number, number]
  onFaceSelect?: (event: FaceSelectionEvent) => void
  onLoad?: (info: { boundingBox: BoundingBoxInfo }) => void
}

const defaultBaseColor = '#d1d5db'
const defaultHighlightColor = '#f97316'

const axisToVec: Record<ModelUpAxis, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
  '-x': new THREE.Vector3(-1, 0, 0),
  '-y': new THREE.Vector3(0, -1, 0),
  '-z': new THREE.Vector3(0, 0, -1),
}

const tempBox = new THREE.Box3()
const tempCenter = new THREE.Vector3()
const tempSize = new THREE.Vector3()
const tempNormal = new THREE.Vector3()

function toTuple(vec: THREE.Vector3): [number, number, number] {
  return [vec.x, vec.y, vec.z]
}

function alignQuat(from: THREE.Vector3, to: THREE.Vector3) {
  const a = from.clone().normalize()
  const b = to.clone().normalize()
  const dot = a.dot(b)

  if (dot < -0.999999) {
    const axis = new THREE.Vector3(1, 0, 0) // deterministic fallback
    if (Math.abs(a.dot(axis)) > 0.999) axis.set(0, 0, 1)
    return new THREE.Quaternion().setFromAxisAngle(axis, Math.PI)
  }

  return new THREE.Quaternion().setFromUnitVectors(a, b)
}

function placeOnFloor(object: THREE.Object3D) {
  object.position.set(0, 0, 0)
  object.updateMatrixWorld(true)
  tempBox.setFromObject(object)
  tempBox.getCenter(tempCenter)
  object.position.set(-tempCenter.x, -tempBox.min.y, -tempCenter.z)
  object.updateMatrixWorld(true)
}

function useStlGeometry(sourceUrl: string, baseHex: string) {
  const rawGeometry = useLoader(STLLoader, sourceUrl)

  return useMemo(() => {
    const geometry = rawGeometry.clone()
    geometry.computeVertexNormals()
    geometry.center()

    geometry.computeBoundingBox()
    if (!geometry.boundingBox) {
      throw new Error('Unable to compute STL bounding box')
    }

    tempSize.copy(geometry.boundingBox.max).sub(geometry.boundingBox.min)
    const maxDimension = Math.max(tempSize.x, tempSize.y, tempSize.z, 1e-5)
    const normalizationScale = 2 / maxDimension
    geometry.scale(normalizationScale, normalizationScale, normalizationScale)

    const vertexCount = geometry.attributes.position.count
    const colors = new Float32Array(vertexCount * 3)
    const baseColor = new THREE.Color(baseHex)
    for (let i = 0; i < vertexCount; i += 1) {
      colors[i * 3 + 0] = baseColor.r
      colors[i * 3 + 1] = baseColor.g
      colors[i * 3 + 2] = baseColor.b
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    geometry.computeBoundingBox()
    if (!geometry.boundingBox) {
      throw new Error('Unable to compute normalized STL bounding box')
    }

    return { geometry, baseColor, colors }
  }, [rawGeometry, baseHex])
}

function Loader() {
  return (
    <Html center>
      <div
        style={{
          padding: '0.75rem 1rem',
          borderRadius: '999px',
          background: 'rgba(17, 24, 39, 0.75)',
          color: '#f9fafb',
          fontSize: '0.875rem',
          letterSpacing: '0.02em',
        }}>
        Loading model…
      </div>
    </Html>
  )
}

function StlModelContent({
  sourceUrl,
  baseColor,
  highlightColor,
  showAxes,
  enableFaceSelection,
  modelUpAxis = 'y',
  initialRotation,
  onFaceSelect,
  onLoad,
}: StlModelContentProps) {
  const { geometry } = useStlGeometry(sourceUrl, baseColor)

  const groupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const baseQuatRef = useRef(new THREE.Quaternion())
  const previousVerticesRef = useRef<number[]>([])
  const boundingEdges = useMemo(() => {
    if (!geometry.boundingBox) {
      return null
    }
    const size = new THREE.Vector3()
    geometry.boundingBox.getSize(size)
    const box = new THREE.BoxGeometry(size.x, size.y, size.z)
    const edges = new THREE.EdgesGeometry(box)
    box.dispose()
    return edges
  }, [geometry])

  useEffect(() => {
    return () => {
      boundingEdges?.dispose()
    }
  }, [boundingEdges])

  useEffect(() => {
    if (!groupRef.current) {
      return
    }

    const srcUp = axisToVec[modelUpAxis].clone().normalize()
    const dstUp = new THREE.Vector3(0, 1, 0)
    const base = new THREE.Quaternion().setFromUnitVectors(srcUp, dstUp)

    if (initialRotation) {
      const qInit = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          initialRotation[0],
          initialRotation[1],
          initialRotation[2],
          'XYZ'
        )
      )
      base.multiply(qInit)
    }

    baseQuatRef.current.copy(base)
    groupRef.current.quaternion.copy(base)

    placeOnFloor(groupRef.current)
  }, [
    geometry,
    modelUpAxis,
    initialRotation?.[0],
    initialRotation?.[1],
    initialRotation?.[2],
  ])

  useEffect(() => {
    if (!onLoad || !geometry.boundingBox) {
      return
    }
    const boundingClone = geometry.boundingBox.clone()
    onLoad({
      boundingBox: {
        min: toTuple(boundingClone.min),
        max: toTuple(boundingClone.max),
        size: toTuple(tempSize.copy(boundingClone.max).sub(boundingClone.min)),
      },
    })
  }, [geometry, onLoad])

  const highlight = useMemo(() => new THREE.Color(highlightColor), [highlightColor])
  const base = useMemo(() => new THREE.Color(baseColor), [baseColor])

  const resetHighlight = useCallback(() => {
    const mesh = meshRef.current
    if (!mesh) {
      return
    }
    const colorAttribute = mesh.geometry.getAttribute(
      'color'
    ) as THREE.BufferAttribute
    if (!colorAttribute) {
      return
    }
    const prevVertices = previousVerticesRef.current
    if (!prevVertices.length) {
      return
    }
    for (let i = 0; i < prevVertices.length; i += 1) {
      const vertexIndex = prevVertices[i]
      colorAttribute.setX(vertexIndex, base.r)
      colorAttribute.setY(vertexIndex, base.g)
      colorAttribute.setZ(vertexIndex, base.b)
    }
    colorAttribute.needsUpdate = true
    previousVerticesRef.current = []
  }, [base])

  useEffect(() => {
    if (!enableFaceSelection) {
      resetHighlight()
    }
  }, [enableFaceSelection, resetHighlight])

  const setFaceHighlight = (face: THREE.Face | null, color: THREE.Color) => {
    const mesh = meshRef.current
    if (!mesh || !face) {
      return
    }
    const colorAttribute = mesh.geometry.getAttribute(
      'color'
    ) as THREE.BufferAttribute
    if (!colorAttribute) {
      return
    }
    previousVerticesRef.current = [face.a, face.b, face.c]

    colorAttribute.setXYZ(face.a, color.r, color.g, color.b)
    colorAttribute.setXYZ(face.b, color.r, color.g, color.b)
    colorAttribute.setXYZ(face.c, color.r, color.g, color.b)
    colorAttribute.needsUpdate = true
  }

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!enableFaceSelection) {
      return
    }
    event.stopPropagation()
    if (!event.face) {
      return
    }
    const [prevA, prevB, prevC] = previousVerticesRef.current
    if (
      prevA === event.face.a &&
      prevB === event.face.b &&
      prevC === event.face.c
    ) {
      return
    }
    resetHighlight()
    setFaceHighlight(event.face, highlight)
  }

  const handlePointerOut = () => {
    if (!enableFaceSelection) {
      return
    }
    resetHighlight()
  }

  const handleFaceSelection = (event: ThreeEvent<MouseEvent>) => {
    if (!enableFaceSelection) {
      return
    }
    event.stopPropagation()
    if (!event.face || !groupRef.current || !meshRef.current) {
      return
    }

    const mesh = meshRef.current
    mesh.updateMatrixWorld(true)

    const normalMatrix = new THREE.Matrix3().getNormalMatrix(
      mesh.matrixWorld
    )
    tempNormal.copy(event.face.normal).applyMatrix3(normalMatrix).normalize()

    const targetDown = new THREE.Vector3(0, -1, 0)
    const delta = alignQuat(tempNormal, targetDown)

    const next = groupRef.current.quaternion.clone()
    next.premultiply(delta)
    groupRef.current.quaternion.copy(next)
    placeOnFloor(groupRef.current)

    if (onFaceSelect) {
      const modelQ = baseQuatRef.current.clone().invert().multiply(next).normalize()
      const e = new THREE.Euler().setFromQuaternion(modelQ, "XYZ")

      onFaceSelect({
        faceIndex: event.faceIndex ?? -1,
        normal: toTuple(tempNormal),
        orientation: {
          quaternion: modelQ.toArray() as [
            number,
            number,
            number,
            number,
          ],
          euler: [e.x, e.y, e.z],
          position: toTuple(groupRef.current.position),
        },
      })
    }
  }

  return (
    <group ref={groupRef}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleFaceSelection}>
        <meshStandardMaterial vertexColors flatShading={false} />
      </mesh>
      {boundingEdges ? (
        <lineSegments geometry={boundingEdges}>
          <lineBasicMaterial color="#38bdf8" />
        </lineSegments>
      ) : null}
      {showAxes ? <axesHelper args={[1.5]} /> : null}
    </group>
  )
}

export function StlModelViewer({
  modelUrl,
  file,
  backgroundColor = '#0b1120',
  baseColor = defaultBaseColor,
  highlightColor = defaultHighlightColor,
  showGrid = true,
  showAxes = false,
  orbitControls = true,
  enableFaceSelection = true,
  modelUpAxis = 'y',
  initialRotation,
  onFaceSelect,
  onLoad,
  className,
  style,
}: StlModelViewerProps) {
  const source = useMemo(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file)
      return { url: objectUrl, revoke: () => URL.revokeObjectURL(objectUrl) }
    }
    if (modelUrl) {
      return { url: modelUrl, revoke: undefined }
    }
    return null
  }, [file, modelUrl])

  useEffect(() => {
    return () => {
      source?.revoke?.()
    }
  }, [source])

  if (!source) {
    return (
      <div
        className={className}
        style={{
          width: '100%',
          height: '100%',
          display: 'grid',
          placeItems: 'center',
          background: '#111827',
          color: '#9ca3af',
          fontSize: '0.875rem',
          letterSpacing: '0.02em',
          ...style,
        }}>
        Provide `modelUrl` or `file` to display an STL model.
      </div>
    )
  }

  return (
    <div
      className={className}
      style={{
        width: '100%',
        height: '100%',
        minHeight: '320px',
        ...style,
      }}>
      <Canvas
        shadows
        camera={{ position: [3.5, 3.5, 3.5], fov: 45, near: 0.1, far: 100 }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', display: 'block' }}>
        <color attach="background" args={[backgroundColor]} />
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[4, 6, 5]}
          intensity={1.15}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <Suspense fallback={<Loader />}>
          <StlModelContent
            sourceUrl={source.url}
            baseColor={baseColor}
            highlightColor={highlightColor}
            showAxes={showAxes}
            enableFaceSelection={enableFaceSelection}
            modelUpAxis={modelUpAxis}
            initialRotation={initialRotation}
            onFaceSelect={onFaceSelect}
            onLoad={onLoad}
          />
          {showGrid ? <gridHelper args={[10, 20, '#111827', '#1f2937']} /> : null}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
            position={[0, 0, 0]}>
            <planeGeometry args={[10, 10]} />
            <shadowMaterial opacity={0.18} />
          </mesh>
        </Suspense>
        {orbitControls ? <OrbitControls enablePan enableZoom enableRotate /> : null}
      </Canvas>
    </div>
  )
}

export default StlModelViewer
