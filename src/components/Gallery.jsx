import { useEffect, useState } from 'react'
import { getImageUrl } from '../s3'

// 키 하나에 대한 서명 URL을 받아 이미지를 보여주는 셀.
function GalleryItem({ image }) {
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    getImageUrl(image.key)
      .then((u) => active && setUrl(u))
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [image.key])

  const name = image.key.split('/').pop()

  return (
    <figure className="card">
      {failed ? (
        <div className="card__placeholder">불러오기 실패</div>
      ) : url ? (
        <img className="card__img" src={url} alt={name} loading="lazy" />
      ) : (
        <div className="card__placeholder">로딩 중…</div>
      )}
      <figcaption className="card__name" title={name}>
        {name}
      </figcaption>
    </figure>
  )
}

// 업로드된 이미지 목록을 그리드로 표시한다.
export default function Gallery({ images, loading, error }) {
  if (loading) return <p className="muted">목록을 불러오는 중…</p>
  if (error) return <p className="error">{error}</p>
  if (images.length === 0)
    return <p className="muted">아직 업로드된 이미지가 없어요.</p>

  return (
    <div className="grid">
      {images.map((image) => (
        <GalleryItem key={image.key} image={image} />
      ))}
    </div>
  )
}
