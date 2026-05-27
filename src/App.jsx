import { useCallback, useEffect, useState } from 'react'
import Uploader from './components/Uploader'
import Gallery from './components/Gallery'
import { isConfigured, listImages } from './s3'
import './App.css'

export default function App() {
  const [images, setImages] = useState([])
  // 설정이 되어 있을 때만 시작과 동시에 목록을 불러오므로 그때만 로딩 상태로 둔다.
  const [loading, setLoading] = useState(isConfigured)
  const [error, setError] = useState(null)

  // setState를 await 이후에만 호출해 effect 내 동기 setState 경고를 피한다.
  const load = useCallback(async () => {
    try {
      const items = await listImages()
      setImages(items)
      setError(null)
    } catch (err) {
      console.error(err)
      setError(`목록을 불러오지 못했어요: ${err.message ?? err}`)
    } finally {
      setLoading(false)
    }
  }, [])

  function refresh() {
    setLoading(true)
    load()
  }

  useEffect(() => {
    // load()의 setState는 모두 await 이후에 일어나므로 동기 연쇄 렌더가 없다.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 마운트 시 1회 목록 로드
    if (isConfigured) load()
  }, [load])

  return (
    <main className="app">
      <header className="app__header">
        <h1>이미지 업로더</h1>
        <p className="muted">AWS S3에 이미지를 올리고 바로 확인하세요.</p>
      </header>

      {!isConfigured ? (
        <div className="notice">
          <strong>환경변수가 설정되지 않았어요.</strong>
          <p>
            <code>.env.example</code>을 <code>.env</code>로 복사한 뒤 AWS
            자격증명과 버킷 정보를 채우고 개발 서버를 다시 시작해주세요.
          </p>
        </div>
      ) : (
        <>
          <Uploader onUploaded={refresh} />
          <section className="app__gallery">
            <div className="app__gallery-head">
              <h2>업로드된 이미지</h2>
              <button className="ghost" onClick={refresh} disabled={loading}>
                새로고침
              </button>
            </div>
            <Gallery images={images} loading={loading} error={error} />
          </section>
        </>
      )}
    </main>
  )
}
