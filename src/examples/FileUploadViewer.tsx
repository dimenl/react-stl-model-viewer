import { useCallback, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties } from 'react'
import StlModelViewer from '../components/StlModelViewer'

const dropZoneStyle: CSSProperties = {
  border: '1px dashed rgba(148,163,184,0.35)',
  borderRadius: '16px',
  padding: '1.5rem',
  background: 'rgba(15,23,42,0.65)',
  color: 'rgba(226,232,240,0.9)',
  textAlign: 'center',
  transition: 'border-color 160ms ease, background 160ms ease',
}

export function FileUploadViewer() {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const previewName = useMemo(() => file?.name ?? 'No file selected', [file])

  const handleFile = useCallback((item: File | null) => {
    if (item && item.name.endsWith('.stl')) {
      setFile(item)
    } else {
      setFile(null)
    }
  }, [])

  const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const [selected] = event.target.files ?? []
    handleFile(selected ?? null)
  }, [handleFile])

  const openFileDialog = useCallback(() => {
    inputRef.current?.click()
  }, [])

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)
          const dropped = event.dataTransfer?.files?.[0] ?? null
          handleFile(dropped)
        }}
        onClick={openFileDialog}
        style={{
          ...dropZoneStyle,
          borderColor: isDragging ? 'rgba(56,189,248,0.75)' : dropZoneStyle.borderColor,
          background: isDragging ? 'rgba(59,130,246,0.2)' : dropZoneStyle.background,
          cursor: 'pointer',
        }}>
        <input
          ref={inputRef}
          type="file"
          accept=".stl"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <strong style={{ display: 'block', fontSize: '1rem' }}>Drag & drop STL file</strong>
        <span style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.9rem', opacity: 0.8 }}>
          or click to browse
        </span>
        <small
          style={{
            display: 'block',
            marginTop: '0.85rem',
            opacity: 0.65,
            fontSize: '0.85rem',
          }}>
          {previewName}
        </small>
      </div>

      <div style={{ minHeight: '340px', borderRadius: '18px', overflow: 'hidden' }}>
        <StlModelViewer file={file ?? undefined} />
      </div>
    </div>
  )
}

export default FileUploadViewer
