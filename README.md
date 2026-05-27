# 이미지 업로더

Vite + React 기반의 간단한 이미지 업로더입니다. 브라우저에서 직접 AWS S3로
이미지를 업로드하고, 업로드된 이미지를 페이지에서 바로 확인할 수 있습니다.
백엔드 서버 없이 동작하므로 나중에 S3 정적 웹 호스팅으로 그대로 배포할 수 있습니다.

## 기능

- 이미지 파일 업로드 (클릭 선택 / 드래그 앤 드롭, 여러 장 동시 업로드)
- 버킷에 업로드된 이미지를 그리드로 조회 (비공개 객체는 임시 서명 URL로 표시)

## 빠른 시작

```bash
npm install
cp .env.example .env   # 값 채우기 (아래 참고)
npm run dev
```

브라우저에서 http://localhost:5173 접속.

## 환경변수 (`.env`)

| 변수 | 설명 | 예시 |
| --- | --- | --- |
| `VITE_AWS_REGION` | 버킷 리전 | `ap-northeast-2` |
| `VITE_S3_BUCKET` | 버킷 이름 | `my-image-bucket` |
| `VITE_S3_PREFIX` | 업로드 경로(prefix), 비워도 됨 | `uploads/` |
| `VITE_AWS_ACCESS_KEY_ID` | IAM 액세스 키 ID | |
| `VITE_AWS_SECRET_ACCESS_KEY` | IAM 시크릿 액세스 키 | |

> Vite는 `VITE_` 접두사가 붙은 변수만 클라이언트 코드에 노출합니다.
> `.env`는 `.gitignore`에 포함되어 커밋되지 않습니다.

## ⚠️ 보안 주의 (꼭 읽어주세요)

이 앱은 **환경변수 액세스 키** 방식으로 브라우저에서 직접 S3에 업로드합니다.
편리하지만, **AWS 키가 빌드 결과물(JS 번들)에 그대로 포함되어 누구나
브라우저 개발자 도구에서 추출할 수 있습니다.** S3로 공개 배포하면 키가 사실상
공개됩니다. 따라서 다음을 권장합니다.

- **학습/테스트 용도로만** 이 방식을 사용하세요.
- 전용 IAM 사용자를 만들고 **해당 버킷에 대한 최소 권한만** 부여하세요
  (`s3:PutObject`, `s3:GetObject`, `s3:ListBucket`).
- 키를 주기적으로 교체하고, 더 이상 쓰지 않으면 비활성화하세요.
- 실제 서비스라면 **AWS Cognito Identity Pool**(임시 자격증명) 또는
  **Presigned URL을 발급하는 백엔드/Lambda** 방식으로 전환하세요. 이 경우
  `src/s3.js`의 클라이언트 생성 부분만 교체하면 됩니다.

## AWS에 입력해야 할 정보

브라우저에서 직접 S3에 접근하므로, 버킷 쪽에 아래 **3가지**를 설정해야 정상
동작합니다. (`YOUR_BUCKET`은 실제 버킷 이름으로 바꾸세요.)

| # | 설정 위치 | 입력할 내용 | 왜 필요한가 |
| --- | --- | --- | --- |
| 1 | IAM 사용자 → 권한 | 아래 정책 JSON | 목록 조회·업로드·이미지 보기 권한 |
| 2 | 버킷 → 권한 → CORS | 아래 CORS JSON | 브라우저 cross-origin 요청 허용 |
| 3 | `.env` (앱 쪽) | 리전·버킷명·키 | 앱이 어느 버킷에 접근할지 지정 |

### 1) IAM 권한 정책

IAM 콘솔 → 해당 **사용자**(또는 그룹) → **권한 추가** → **인라인 정책 생성** →
JSON 탭에 아래를 붙여넣고 저장합니다. (`YOUR_BUCKET` 2곳을 교체)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::YOUR_BUCKET"
    }
  ]
}
```

| 권한 | 쓰이는 곳 | 없을 때 증상 |
| --- | --- | --- |
| `s3:ListBucket` | 갤러리 목록 조회 | 목록 로드 시 403 AccessDenied |
| `s3:GetObject` | 이미지 표시(서명 URL) | 이미지가 안 뜸 |
| `s3:PutObject` | 업로드 | 업로드 시 403 AccessDenied |

### 2) 버킷 CORS 설정

버킷 → **권한(Permissions)** 탭 → 맨 아래 **CORS** → **편집** 에 붙여넣고
저장합니다. (이 저장소의 [aws/cors.json](aws/cors.json)과 동일)

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedOrigins": ["http://localhost:5173"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

- `GET` → 목록 조회 및 이미지 보기 / `PUT` → 업로드 (둘 다 필수)
- 없거나 `PUT`이 빠지면 브라우저 콘솔에
  `blocked by CORS policy ... No 'Access-Control-Allow-Origin' header` 오류 발생
- 배포 후에는 `AllowedOrigins`에 실제 호스팅 도메인(S3 웹사이트 엔드포인트
  또는 CloudFront 도메인)을 **추가**하세요.

### 3) 앱 환경변수 (`.env`)

위 [환경변수](#환경변수-env) 표를 참고해 `.env`에 리전·버킷명·IAM 키를 채웁니다.
값을 바꾼 뒤에는 개발 서버를 **재시작**해야 반영됩니다.

## 빌드 & S3 정적 호스팅 배포

### 1) 빌드 후 업로드

```bash
npm run build      # dist/ 생성
npm run preview    # 빌드 결과 로컬 확인
```

`dist/` 폴더의 내용을 정적 호스팅용 버킷에 올립니다. (AWS CLI 사용 시)

```bash
aws s3 sync dist/ s3://YOUR_HOSTING_BUCKET --delete
```

콘솔을 쓴다면 `dist/` 내부 파일을 버킷에 그대로 업로드하면 됩니다.

### 2) 정적 웹사이트 호스팅 활성화

버킷 → **속성(Properties)** → **정적 웹 사이트 호스팅** → 활성화 →
인덱스 문서 `index.html`, 오류 문서도 `index.html`로 지정합니다.

### 3) 퍼블릭 액세스 허용 (403 Forbidden 해결)

기본적으로 버킷은 비공개라, 위 단계만으로 URL 접속하면 **403 AccessDenied**가
납니다. 호스팅 버킷을 공개로 열어야 합니다.

1. 버킷 → **권한(Permissions)** → **퍼블릭 액세스 차단(Block public access)**
   → **편집** → 4개 항목 모두 해제 후 저장.
2. 같은 탭의 **버킷 정책(Bucket policy)** → **편집** 에 아래를 붙여넣고 저장.
   (`YOUR_HOSTING_BUCKET` 교체 — 이 저장소의 [aws/bucket-policy.json](aws/bucket-policy.json)과 동일)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadForWebsite",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::YOUR_HOSTING_BUCKET/*"
    }
  ]
}
```

### 4) 웹사이트 엔드포인트로 접속

반드시 **website 엔드포인트**로 접속하세요. REST 엔드포인트는 공개 정책이 있어도
403이 날 수 있습니다.

- ✅ website: `http://YOUR_HOSTING_BUCKET.s3-website.ap-northeast-2.amazonaws.com`
- ❌ REST: `https://YOUR_HOSTING_BUCKET.s3.ap-northeast-2.amazonaws.com/`

### 5) 배포 도메인을 이미지 버킷 CORS에 추가

호스팅 후에는 위 website 도메인을 **이미지 저장 버킷**의 CORS
`AllowedOrigins`에 추가해야 배포된 사이트에서 업로드/조회가 됩니다.

> ⚠️ **버킷 분리 권장**
> 위 공개 정책은 호스팅 버킷의 모든 객체를 인터넷에 공개합니다. 따라서
> **이미지 저장 버킷과 호스팅 버킷을 분리**하는 것을 권장합니다. 같은 버킷을
> 쓰면 업로드된 이미지가 전부 공개됩니다. 이 앱은 이미지 표시에 서명
> URL(presigned)을 쓰므로, **저장 버킷은 비공개로 두어도 갤러리가 정상
> 동작**합니다. 더 안전하게는 호스팅 버킷도 비공개로 두고
> **CloudFront + OAC**로 서빙하는 방법이 있습니다(설정은 더 복잡).

## 프로젝트 구조

```
src/
  s3.js                  # S3 클라이언트 + 업로드/목록/서명URL 로직
  App.jsx                # 화면 구성 및 상태 관리
  components/
    Uploader.jsx         # 파일 선택/드래그 업로드
    Gallery.jsx          # 업로드된 이미지 그리드
```
