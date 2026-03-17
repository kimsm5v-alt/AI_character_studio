# 🚀 에듀크랙 (Edu-Crack) - AI EdTech Platform Blueprint

> AI(GPT-4o)와 Supabase를 활용한 개인화 학습(Solo) 및 협동 퀘스트(Party) 플랫폼

---

## 📋 프로젝트 개요

| 항목 | 내용 |
|------|------|
| **프로젝트명** | 에듀크랙 (Edu-Crack) |
| **목표** | 교사가 쉽게 AI 학습 캐릭터를 생성하고, 학생들이 몰입형 학습 경험을 할 수 있는 플랫폼 |
| **핵심 가치** | 선생님의 고민은 줄이고, AI의 결과물은 정교하게 |

---

## 🛠 Tech Stack

| 분류 | 기술 |
|------|------|
| **Framework** | Next.js 16+ (App Router, Turbopack) |
| **Styling** | Tailwind CSS v4 + shadcn/ui |
| **Animation** | Framer Motion |
| **Database/Auth** | Supabase (PostgreSQL + Realtime) |
| **AI Engine** | OpenAI GPT-4o |
| **Icons** | Lucide-react |
| **State** | In-memory Store (globalThis for HMR) |

---

## 🏗 Information Architecture (IA)

### 1. Admin (Teacher) Domain

```
/admin                    # 전체 요약 대시보드
├── StatCards            # 통계 인디케이터
├── CharacterGrid        # 캐릭터 라이브러리
├── StudentTable         # 학생 모니터링
└── StudentDetailDrawer  # AI 인사이트 사이드시트

/admin/party              # 파티챗 관리
├── [id]                 # 파티룸 관전/제어
└── CreateModal          # 새 퀘스트 생성
```

### 2. Builder (Creation Wizard)

```
/builder                  # 4단계 생성 마법사
├── Step 1: 소스 입력    # PDF/텍스트 업로드
├── Step 2: 스타일 선택  # 6개 교육 템플릿
├── Step 3: 모드 선택    # 솔로챗 vs 파티챗
└── Step 4: AI 생성      # 시나리오 검토 및 배포
```

### 3. Student Domain

```
/chat/[accessCode]        # 솔로챗 - 1:1 AI 학습
├── 웹툰 프롤로그        # 3컷 몰입형 인트로
├── AI 대화              # 캐릭터와 실시간 대화
└── 미션 진행            # 3단계 학습 미션

/party/[accessCode]       # 파티챗 - 그룹 퀘스트
├── 참여자 입장          # 닉네임 입력
├── 실시간 채팅          # 협동 대화
├── 공동 게이지          # 팀 진행도
└── AI 개입              # 힌트/피드백
```

---

## 📚 6대 교육 템플릿

| 템플릿 | 아이콘 | 설명 | AI 지침 |
|--------|--------|------|---------|
| **교과 학습** | 📚 | 역사, 과학, 수학 등 | 핵심 개념 전달, 퀴즈 |
| **SEL** | 💚 | 사회정서학습 | 공감, 감정 케어 (진단 X) |
| **수행평가/스피치** | 🎤 | 발표, 토론 연습 | 피드백, 논리 구성 |
| **북토크** | 📖 | 책 속 캐릭터와 대화 | 비판적 사고, 토론 |
| **진로 탐색** | 🚀 | 미래 직업인 대화 | 자기 이해, 직업 연결 |
| **학습 메이트** | 🤝 | 함께 공부하는 친구 | 동기 부여, 지속성 |

### 모드별 추천

| 모드 | 추천 템플릿 |
|------|-------------|
| **솔로챗** | 교과 학습, SEL, 진로 탐색, 학습 메이트 |
| **파티챗** | 수행평가/스피치, 북토크 |

---

## 🎮 파티챗 3대 테마

| 테마 | 아이콘 | 컬러 | 설명 |
|------|--------|------|------|
| **화학 수사대** | 🔬 | Green | 과학적 추론으로 미스터리 해결 |
| **우리 반 창업** | 💰 | Blue | 경제 원리를 배우는 사업 운영 |
| **역사 복원** | 📜 | Sepia | 흩어진 역사 조각 맞추기 |

### 카테고리 → 파티 테마 매핑

```typescript
const CATEGORY_TO_PARTY_THEME = {
  subject: "HISTORY",    // 교과 → 역사 복원
  sel: "SCIENCE",        // SEL → 화학 수사대 (협동)
  speech: "ECONOMY",     // 스피치 → 우리 반 창업 (토론)
  booktalk: "HISTORY",   // 북토크 → 역사 복원
  career: "ECONOMY",     // 진로 → 우리 반 창업
  mate: "SCIENCE",       // 메이트 → 화학 수사대
};
```

---

## 🔄 Core Flow: AI Scenario Generation

### 생성 플로우 (V2)

```
┌─────────────────┐
│  Step 1: 자료   │  PDF/텍스트 업로드 또는 직접 입력
└────────┬────────┘
         ▼
┌─────────────────┐
│  Step 2: 스타일 │  6개 교육 템플릿 중 선택
└────────┬────────┘
         ▼
┌─────────────────┐
│  Step 3: 모드   │  솔로챗 vs 파티챗 (AI 추천 표시)
└────────┬────────┘
         ▼
┌─────────────────┐
│  Step 4: 생성   │  GPT-4o가 시나리오 완성 → 배포
└─────────────────┘
```

### AI 생성 JSON 구조

```json
{
  "persona": {
    "name": "세종대왕",
    "role": "조선의 위대한 왕",
    "personality": "따뜻하고 지혜로움",
    "speechStyle": "고어체 + 친근함"
  },
  "webtoonScenes": [
    {
      "scene_number": 1,
      "text": "15세기 조선, 백성들이...",
      "visual_prompt": "historical Korean palace..."
    }
  ],
  "missions": [
    {
      "step": 1,
      "title": "첫 만남",
      "description": "캐릭터와 인사",
      "goal": "학습 목표 이해"
    }
  ]
}
```

---

## 🎨 UI/UX Principles

### Toss Style
- 직관적인 대형 타이포그래피
- 상태 인디케이터 (뱃지, 프로그레스)
- 단계별 마법사(Wizard) 인터페이스
- 깔끔한 카드 기반 레이아웃

### Apple Style
- 넉넉한 화이트 스페이스
- 부드러운 그림자 (Soft Shadows)
- 둥근 모서리 (rounded-2xl, rounded-3xl)
- 백드롭 블러 효과

### Gamification
- 파티챗 실시간 진행 게이지
- 미션 완료 애니메이션
- 팀 기여도 시각화
- AI 개입 효과

---

## 📂 Database Schema

### Core Tables

```sql
-- 캐릭터 (솔로챗용)
characters (
  id, category, topic, persona,
  webtoon_scenes, missions,
  access_code, status, created_at
)

-- 파티룸
party_rooms (
  id, title, template_type, status,
  access_code, current_phase,
  stats, created_at
)

-- 채팅 메시지 (Realtime)
chat_messages (
  id, room_id, sender_type, sender_name,
  content, metadata, created_at
)

-- 학생 세션
student_sessions (
  id, character_id, student_name,
  mission_progress, analysis, created_at
)

-- 파티 참여자
party_participants (
  id, room_id, nickname,
  contribution_score, joined_at
)
```

---

## 📅 Implementation Status

### ✅ 완료

- [x] 프로젝트 초기 설정 (Next.js 16, Tailwind v4)
- [x] 6대 교육 템플릿 시스템 설계
- [x] 캐릭터 프리셋 라이브러리 (12개)
- [x] AI 확장 엔진 (GPT-4o Mock)
- [x] 학생용 솔로챗 페이지 (`/chat/[id]`)
- [x] 웹툰 프롤로그 시스템 (3컷)
- [x] In-memory Store (globalThis)
- [x] Admin 대시보드 (`/admin`)
  - StatCards, CharacterGrid, StudentTable
  - StudentDetailDrawer (AI 인사이트)
- [x] 파티챗 시스템 (`/party/[code]`)
  - 3대 테마 (Science, Economy, History)
  - 실시간 채팅 UI
  - Admin 관전 페이지 (`/admin/party/[id]`)
- [x] V2 빌더 플로우
  - Step 1-4 마법사 UI
  - 솔로챗 vs 파티챗 모드 선택
  - AI 추천 뱃지

### 🔄 진행 중

- [ ] Supabase Realtime 실제 연동
- [ ] GPT-4o 실제 API 연동
- [ ] 이미지 생성 AI 연동 (웹툰)

### 📋 예정

- [ ] 실시간 학생 모니터링 고도화
- [ ] 학습 분석 리포트 생성
- [ ] 공식 템플릿 마켓플레이스
- [ ] 모바일 최적화

---

## 🗂 Project Structure

```
src/
├── app/
│   ├── page.tsx              # 랜딩 페이지
│   ├── builder/page.tsx      # V2 빌더 마법사
│   ├── dashboard/page.tsx    # 교사 대시보드 (간단)
│   ├── admin/
│   │   ├── page.tsx          # Admin 메인
│   │   └── party/
│   │       ├── page.tsx      # 파티 관리
│   │       └── [id]/page.tsx # 파티 관전
│   ├── chat/[id]/page.tsx    # 학생 솔로챗
│   ├── party/[code]/page.tsx # 학생 파티챗
│   └── api/
│       ├── characters/       # 캐릭터 CRUD
│       ├── chat/             # AI 대화
│       ├── expand/           # AI 시나리오 생성
│       ├── party/            # 파티 관리
│       └── admin/            # Admin APIs
├── components/
│   ├── ui/                   # shadcn/ui 컴포넌트
│   ├── admin/                # Admin 전용
│   ├── chat/                 # 채팅 컴포넌트
│   └── party/                # 파티챗 컴포넌트
├── lib/
│   ├── templates.ts          # 6대 템플릿 정의
│   ├── presets.ts            # 캐릭터 프리셋
│   ├── expansion.ts          # AI 확장 로직
│   ├── store.ts              # In-memory Store
│   ├── party/
│   │   ├── types.ts          # 파티 타입
│   │   ├── store.ts          # 파티 스토어
│   │   └── realtime.ts       # Realtime 헬퍼
│   └── supabase/
│       ├── client.ts         # 클라이언트
│       └── server.ts         # 서버
└── prompts/                  # AI 프롬프트 템플릿
```

---

## 🔐 Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# OpenAI
OPENAI_API_KEY=

# Feature Flags
NEXT_PUBLIC_USE_AI=false
```

---

## 📝 Notes

### SEL 가드레일
- 심리 진단/평가 절대 금지
- 위기 상황 시 즉시 전문 기관 안내 (1388)
- "연습"과 "지원"에 초점

### 파티챗 원칙
- 모든 학생 참여 유도
- AI가 적절한 타이밍에 힌트 제공
- 팀워크와 협력 강조
- 실패도 학습 기회로 활용

---

*Last Updated: 2025-03-17*
