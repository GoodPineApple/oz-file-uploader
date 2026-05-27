import { useRef, useState } from 'react'
import { uploadImage } from '../s3'

// 여러 이미지를 선택/드래그해서 S3에 업로드하는 컴포넌트.
// 업로드가 하나라도 성공하면 onUploaded를 호출해 부모가 목록을 새로고침한다.
export default function Uploader({ onUploaded }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleFiles(fileList) {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith('image/'),
    )
    if (files.length === 0) {
      setError('이미지 파일만 업로드할 수 있어요.')
      return
    }

    setError(null)
    setBusy(true)
    try {
      await Promise.all(files.map((file) => uploadImage(file)))
      onUploaded?.()
    } catch (err) {
      console.error(err)
      setError(`업로드 실패: ${err.message ?? err}`)
    } finally {
      setBusy(false)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    if (!busy) handleFiles(e.dataTransfer.files)
  }

  return (
    <section>
      <div
        className={`dropzone${dragging ? ' dropzone--active' : ''}${
          busy ? ' dropzone--busy' : ''
        }`}
        onClick={() => !busy && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !busy) {
            inputRef.current?.click()
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = '' // 같은 파일 다시 선택 가능하도록 초기화
          }}
        />
        <p className="dropzone__title">
          {busy ? '업로드 중…' : '이미지를 여기로 드래그하거나 클릭해서 선택'}
        </p>
        <p className="dropzone__hint">JPG, PNG, GIF, WebP 등 · 여러 장 가능</p>
      </div>
      {error && <p className="error">{error}</p>}
    </section>
  )
}
