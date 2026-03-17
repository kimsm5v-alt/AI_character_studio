# 🚀 에듀크랙 (Edu-Crack)

**"교사가 설계하고 학생이 몰입하는 AI 페르소나 학습 플랫폼"**

> 📘 상세 기획서는 [docs/PROJECT_BLUEPRINT.md](docs/PROJECT_BLUEPRINT.md) 참조

---

## 핵심 비전

| 원칙 | 설명 |
|------|------|
| **Toss & Apple Style** | 미니멀리즘 UI/UX, 넉넉한 여백, 둥근 카드 |
| **신뢰성** | 할루시네이션 최소화, RAG 기반 답변 |
| **몰입감** | 웹툰 프롤로그 + 인터랙티브 스토리텔링 |
| **단순함** | 선생님은 키워드만, AI가 자동 확장 |

---

## 주요 기능

### 🎨 V2 빌더 마법사 (4단계)

```
Step 1: 자료 입력     → PDF/텍스트 업로드 또는 직접 입력
Step 2: 스타일 선택   → 6개 교육 템플릿 중 택 1
Step 3: 모드 선택     → 솔로챗 vs 파티챗 (AI 추천 표시)
Step 4: AI 생성       → 시나리오 완성 → 원클릭 배포
```

### 📚 6대 교육 템플릿

| 템플릿 | 아이콘 | 추천 모드 |
|--------|--------|-----------|
| 교과 학습 | 📚 | 솔로챗 |
| SEL (사회정서) | 💚 | 솔로챗 |
| 수행평가/스피치 | 🎤 | **파티챗** |
| 북 토크 | 📖 | **파티챗** |
| 진로 탐색 | 🚀 | 솔로챗 |
| 학습 메이트 | 🤝 | 솔로챗 |

### 🎮 파티챗 3대 테마

| 테마 | 아이콘 | 설명 |
|------|--------|------|
| 화학 수사대 | 🔬 | 과학적 추론으로 미스터리 해결 |
| 우리 반 창업 | 💰 | 경제 원리를 배우는 사업 운영 |
| 역사 복원 | 📜 | 흩어진 역사 조각 맞추기 |

### 💬 학생 경험

- **솔로챗**: 웹툰 프롤로그 → AI 캐릭터와 1:1 대화 → 3단계 미션
- **파티챗**: 코드 입장 → 실시간 협동 → 팀 게이지 → AI 힌트

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| **Framework** | Next.js 16+ (App Router, Turbopack) |
| **Styling** | Tailwind CSS v4, shadcn/ui, Framer Motion |
| **Backend/DB** | Supabase (PostgreSQL, Realtime, Auth) |
| **AI** | OpenAI GPT-4o |

---

## 프로젝트 구조

```
src/
├── app/
│   ├── builder/          # V2 빌더 마법사
│   ├── admin/            # 교사 대시보드
│   │   └── party/        # 파티챗 관리
│   ├── chat/[id]/        # 학생 솔로챗
│   ├── party/[code]/     # 학생 파티챗
│   └── api/              # API 라우트
├── components/
│   ├── ui/               # shadcn/ui
│   ├── admin/            # Admin 컴포넌트
│   ├── chat/             # 채팅 컴포넌트
│   └── party/            # 파티챗 컴포넌트
├── lib/
│   ├── templates.ts      # 6대 템플릿
│   ├── presets.ts        # 캐릭터 프리셋
│   ├── expansion.ts      # AI 확장 로직
│   ├── store.ts          # In-memory Store
│   └── party/            # 파티챗 로직
└── prompts/              # AI 프롬프트
```

---

## Quick Start

```bash
# 설치
npm install

# 개발 서버
npm run dev

# 빌드
npm run build
```

환경 변수 (.env.local):
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
NEXT_PUBLIC_USE_AI=false
```

---

## 구현 현황

### ✅ 완료
- V2 빌더 마법사 (4단계 플로우)
- 6대 교육 템플릿 시스템
- 솔로챗 (웹툰 프롤로그 + AI 대화)
- 파티챗 (3대 테마, 실시간 UI)
- Admin 대시보드 (통계, 모니터링)
- In-memory Store (Mock 모드)

### 🔄 진행 중
- Supabase Realtime 실제 연동
- GPT-4o API 연동

### 📋 예정
- 이미지 생성 AI (웹툰)
- 학습 분석 리포트
- 공식 템플릿 마켓

---

## 할루시네이션 방지

1. **System Prompt Priority**: 페르소나 제약 최상위 유지
2. **Grounding**: 업로드 문서 기반 답변
3. **Refusal**: 모르는 건 "배운 범위 내에서 알 수 없어요"
4. **Safety**: 비속어 필터링, 주제 복귀
5. **SEL 가드레일**: 진단 X, 정서 지원 O

---

## AI 개발 지침

> "이 프로젝트는 **교사의 편의성(자동 확장)**과 **디자인의 깔끔함(Toss/Apple 스타일)**이 핵심입니다.
> 학생 경험은 **몰입감**을, 시스템은 **안전성**을 최우선으로 합니다."

---

*Last Updated: 2025-03-17*
