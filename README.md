# ⚖️ PolicyVote — AI 기반 참여형 민주주의 플랫폼

> 국회 법안을 쉽게 이해하고, AI 분석과 함께 투표로 의견을 표현하세요.

---

## 📁 프로젝트 구조

```
policy-platform/
├── app.py                     # Flask 앱 팩토리 + HTML 라우팅
├── config.py                  # 환경변수/설정 중앙 관리
├── extensions.py              # SQLAlchemy, Bcrypt, CORS, TTLCache
├── models.py                  # ORM: User, Vote, VoteStat, Comment, AICache
├── seed_data.py               # DB 초기화 + 더미 데이터 주입
├── requirements.txt
├── render.yaml                # Render 자동 배포 설정
├── .env.example               # 환경변수 템플릿
├── .gitignore
│
├── api/                       # Flask Blueprint 모듈
│   ├── auth.py                # 회원가입 / 로그인 / 로그아웃
│   ├── policies.py            # 법안 목록 / 상세 / 인기 (국회 API 연동)
│   ├── votes.py               # 투표 (찬성/반대/중립) + XP 적립
│   ├── comments.py            # 댓글 CRUD
│   ├── ai_routes.py           # AI 분석 / 챗봇 / 추천
│   ├── ai_service.py          # OpenRouter 연동 + DB 캐시
│   └── national_assembly.py   # 국회 Open API + TTL캐시 + 더미 폴백
│
└── static/                    # 순수 HTML/CSS/JS (Jinja2 미사용)
    ├── index.html             # 메인: 법안 목록, 검색, 필터, 투표
    ├── policy.html            # 법안 상세: AI 분석, 투표 차트, 댓글
    ├── login.html             # 로그인
    ├── register.html          # 회원가입
    ├── profile.html           # 프로필: 성향 분석, 추천, 레벨
    ├── css/
    │   └── style.css          # 블루아카이브 테마 디자인 시스템
    └── js/
        ├── app.js             # 공통: API헬퍼, Toast, 챗봇, Auth
        ├── index.js           # 메인 페이지 로직 + 페이지네이션
        ├── policy.js          # 상세 페이지: AI탭, Chart.js 투표 차트
        └── profile.js         # 프로필: 성향 도넛/바 차트, 추천 법안
```

---

## 🚀 실행 방법 (초보자 Step-by-Step)

### 1단계 — Python 가상환경 설정

```bash
# policy-platform 폴더로 이동
cd policy-platform

# 가상환경 생성
python -m venv venv

# 활성화
# Windows:
venv\Scripts\activate
# Mac / Linux:
source venv/bin/activate
```

### 2단계 — 패키지 설치

```bash
pip install -r requirements.txt
```

### 3단계 — 환경변수 설정 (선택사항)

```bash
cp .env.example .env
```

`.env` 파일을 열어 API 키 입력 (없으면 더미 데이터로 동작):

```
ASSEMBLY_API_KEY=여기에_국회_API_키_입력
OPENROUTER_API_KEY=여기에_OpenRouter_API_키_입력
```

> 🔑 국회 Open API 키 발급: https://open.assembly.go.kr
> 🔑 OpenRouter API 키 발급: https://openrouter.ai

### 4단계 — DB 초기화 + 더미 데이터

```bash
python seed_data.py
```

출력 예시:
```
DB tables created
Seed complete. Accounts: admin/admin1234, minjun/pass1234, seoyeon/pass1234
```

### 5단계 — 서버 실행

```bash
python app.py
```

→ **http://localhost:5000** 접속

---

## 🧪 테스트 방법

### 브라우저 테스트

| 경로 | 기능 |
|------|------|
| `http://localhost:5000` | 메인: 법안 목록 + 검색 + 투표 |
| `http://localhost:5000/login` | 로그인 (`admin / admin1234`) |
| `http://localhost:5000/policy?id=PRC_DUMMY001` | 법안 상세 + AI 분석 |
| `http://localhost:5000/profile` | 내 프로필 + 성향 분석 |

### curl로 API 테스트

```bash
# 법안 목록
curl http://localhost:5000/api/policies/

# 검색
curl "http://localhost:5000/api/policies/?q=청년"

# 인기 법안 Top5
curl http://localhost:5000/api/policies/hot

# 로그인 (쿠키 저장)
curl -c cookie.txt -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin1234"}'

# 투표 (찬성)
curl -b cookie.txt -X POST http://localhost:5000/api/votes/ \
  -H "Content-Type: application/json" \
  -d '{"bill_id":"PRC_DUMMY001","vote_type":"agree"}'

# 내 투표 + 성향 분석
curl -b cookie.txt http://localhost:5000/api/votes/my

# AI 분석 (3줄 요약)
curl "http://localhost:5000/api/ai/analyze/PRC_DUMMY001?type=summary"

# AI 챗봇
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"청년 주거 법안이 뭐예요?","history":[]}'

# 댓글 작성
curl -b cookie.txt -X POST http://localhost:5000/api/comments/PRC_DUMMY001 \
  -H "Content-Type: application/json" \
  -d '{"content":"좋은 법안입니다!"}'
```

---

## 📡 전체 API 엔드포인트

| Method | URL | 기능 | 인증 |
|--------|-----|------|:----:|
| `POST` | `/api/auth/register` | 회원가입 | ❌ |
| `POST` | `/api/auth/login` | 로그인 | ❌ |
| `POST` | `/api/auth/logout` | 로그아웃 | ✅ |
| `GET`  | `/api/auth/me` | 내 정보 | ❌ |
| `GET`  | `/api/policies/` | 법안 목록 (q, page, size) | ❌ |
| `GET`  | `/api/policies/<id>` | 법안 상세 | ❌ |
| `GET`  | `/api/policies/hot` | 인기 법안 Top5 | ❌ |
| `POST` | `/api/votes/` | 투표 (agree/disagree/neutral) | ✅ |
| `GET`  | `/api/votes/my` | 내 투표 + 성향 분석 | ✅ |
| `GET`  | `/api/comments/<bill_id>` | 댓글 목록 | ❌ |
| `POST` | `/api/comments/<bill_id>` | 댓글 작성 | ✅ |
| `DELETE` | `/api/comments/<id>` | 댓글 삭제 | ✅ |
| `GET`  | `/api/ai/analyze/<id>?type=` | AI 분석 5종 | ❌ |
| `POST` | `/api/ai/chat` | AI 챗봇 | ❌ |
| `GET`  | `/api/ai/recommend` | 맞춤 법안 추천 | 선택 |

### AI 분석 type 파라미터

| type | 설명 |
|------|------|
| `summary` | 3줄 요약 (기본값) |
| `easy` | 중학생도 이해하는 쉬운 설명 |
| `pros` | 찬성 논리 3가지 |
| `cons` | 반대 논리 3가지 |
| `impact` | 단기/장기 사회경제적 영향 |

---

## 🔥 핵심 기능 상세

### 국회 API 연동 + 캐싱
- **TTLCache** (인메모리): 법안 목록 1시간, 상세 2시간 캐시
- API 키 없거나 실패 시 → 더미 10개 법안 자동 폴백
- `source` 필드로 API/더미 구분 가능

### 투표 시스템
- 찬성 / 반대 / 중립 3-way 투표
- 같은 버튼 재클릭 시 **투표 취소**
- 다른 버튼 클릭 시 **투표 변경**
- `VoteStat` 테이블로 O(1) 집계 조회
- 중복 방지: `UniqueConstraint(user_id, bill_id)`

### XP / 레벨 시스템

| 행동 | XP |
|------|-----|
| 회원가입 / 로그인 | +2 |
| 투표 | +10 |
| 댓글 작성 | +5 |

| 레벨 | 이름 | 필요 XP |
|------|------|---------|
| 0 | 새싹 시민 | 0 |
| 1 | 관심 시민 | 50 |
| 2 | 활동 시민 | 150 |
| 3 | 정책 탐구자 | 300 |
| 4 | 법안 분석가 | 500 |
| 5 | 정책 전문가 | 800 |
| 6 | 시민 대표 | 1,200 |
| 10 | 민주주의 영웅 | 5,000 |

### AI 분석 DB 캐시
- 동일 법안+분석유형 → DB에서 바로 반환 (API 비용 0)
- `AICache` 테이블: `cache_key = "{type}:{bill_id}"`

---

## 🌐 배포 (Render)

### 1. GitHub에 푸시

```bash
git init
git add .
git commit -m "init: PolicyVote 초기 커밋"
git remote add origin https://github.com/your-name/policy-platform.git
git push -u origin main
```

### 2. Render 배포

1. [render.com](https://render.com) 회원가입
2. **New → Web Service → GitHub 연결**
3. 저장소 선택 후 자동 감지 (`render.yaml` 존재 시 자동 설정)
4. **Environment Variables** 탭에서 API 키 입력:
   - `ASSEMBLY_API_KEY`
   - `OPENROUTER_API_KEY`
5. **Deploy** 클릭

### 3. 환경변수 (Render 대시보드)

| 키 | 값 |
|----|-----|
| `SECRET_KEY` | 자동 생성 (render.yaml) |
| `ASSEMBLY_API_KEY` | 국회 API 키 |
| `OPENROUTER_API_KEY` | OpenRouter API 키 |

---

## 💡 UI 개선 아이디어 5가지

1. **다크모드 토글** — CSS 변수 교체 방식, `localStorage`에 선호 저장
2. **카드 스와이프 투표** — 모바일에서 좌우 스와이프로 찬성/반대 (Hammer.js)
3. **실시간 투표 카운터** — WebSocket (Flask-SocketIO)으로 전체 사용자 투표수 실시간 업데이트
4. **정책 북마크** — 관심 법안 저장, 마이페이지에서 모아보기
5. **공유 카드 생성** — 법안 + 내 투표 결과를 OG 이미지로 생성해 SNS 공유

## 🚀 기능 확장 아이디어 5가지

1. **국회의원 정보 연동** — 제안자별 법안 목록, 의원 정보 카드
2. **정책 타임라인** — 법안 발의 → 위원회 → 본회의 → 가결/부결 시각화
3. **지역별 투표 히트맵** — 사용자 region 기반 지역별 여론 지도
4. **법안 알림 구독** — 관심 법안 상태 변경 시 이메일 알림 (Flask-Mail)
5. **소셜 로그인** — Kakao / Google OAuth 연동 (Authlib)
