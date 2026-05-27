import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const region = import.meta.env.VITE_AWS_REGION
const bucket = import.meta.env.VITE_S3_BUCKET
const accessKeyId = import.meta.env.VITE_AWS_ACCESS_KEY_ID
const secretAccessKey = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY

// prefix는 비어 있을 수 있고, 항상 슬래시로 끝나도록 정규화한다.
const rawPrefix = (import.meta.env.VITE_S3_PREFIX ?? '').trim()
export const prefix =
  rawPrefix === '' || rawPrefix.endsWith('/') ? rawPrefix : `${rawPrefix}/`

// .env 설정이 빠졌으면 화면에서 안내할 수 있도록 플래그로 노출한다.
export const isConfigured = Boolean(
  region && bucket && accessKeyId && secretAccessKey,
)

const s3 = isConfigured
  ? new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    })
  : null

const IMAGE_EXTENSIONS = /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i

// 한글/공백/특수문자가 섞인 파일명을 S3 키로 안전하게 만든다.
function buildKey(fileName) {
  const dot = fileName.lastIndexOf('.')
  const ext = dot >= 0 ? fileName.slice(dot).toLowerCase() : ''
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `${prefix}${unique}${ext}`
}

// 이미지 파일 하나를 버킷에 업로드하고 생성된 키를 반환한다.
// File을 그대로 넘기면 SDK의 체크섬 계산이 스트림 처리(getReader)를 시도하다
// 브라우저에서 실패하므로, 길이가 확정된 Uint8Array로 읽어서 전달한다.
export async function uploadImage(file) {
  const key = buildKey(file.name)
  const body = new Uint8Array(await file.arrayBuffer())
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: file.type || 'application/octet-stream',
    }),
  )
  return key
}

// prefix 아래의 이미지 객체 목록을 최신순으로 반환한다.
export async function listImages() {
  const out = await s3.send(
    new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }),
  )
  return (out.Contents ?? [])
    .filter((obj) => obj.Key && IMAGE_EXTENSIONS.test(obj.Key))
    .sort((a, b) => (b.LastModified ?? 0) - (a.LastModified ?? 0))
    .map((obj) => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified,
    }))
}

// 비공개 객체도 볼 수 있도록 임시 서명 URL(기본 1시간)을 만든다.
export function getImageUrl(key, expiresIn = 3600) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn },
  )
}
