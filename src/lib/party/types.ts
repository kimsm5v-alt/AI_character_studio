/**
 * 파티챗 타입 정의
 */

// 테마 타입
export type PartyTheme = "SCIENCE" | "ECONOMY" | "HISTORY";

// 방 상태
export type RoomStatus = "READY" | "PROGRESS" | "END";

// 메시지 타입
export type MessageType = "USER" | "AI" | "SYSTEM";

// AI 중재자 정보
export interface AIModerator {
  name: string;
  role: string;
  personality: string;
  speechStyle: string;
}

// 팀 미션 정보
export interface TeamMission {
  phase: number;
  title: string;
  description: string;
  teamGoal: string;
  successCriteria: string;
  hints: string[];
}

// 웹툰 장면 정보
export interface PartyWebtoonScene {
  scene_number: 1 | 2 | 3;
  text: string;
  visual_prompt: string;
}

// 파티 방 인터페이스
export interface PartyRoom {
  id: string;
  title: string;
  template_type: PartyTheme;
  status: RoomStatus;
  access_code: string;
  created_at: string;
  updated_at: string;
  teacher_id: string | null;
  settings: PartySettings;
  // AI 생성 콘텐츠 (선택)
  quest_description?: string;
  ai_moderator?: AIModerator;
  team_missions?: TeamMission[];
  first_greeting?: string;
  webtoon_scenes?: PartyWebtoonScene[];
}

// 파티 설정
export interface PartySettings {
  maxParticipants: number;
  aiAutoIntervene: boolean;
  timeLimit?: number; // 분 단위
}

// 파티 메시지
export interface PartyMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  type: MessageType;
  created_at: string;
  metadata?: Record<string, unknown>;
}

// 파티 통계 (게임 진행 상황)
export interface PartyStats {
  room_id: string;
  current_progress: number; // 0-100 게이지
  // 과학 테마
  solved_clues?: number;
  total_clues?: number;
  // 경제 테마
  total_budget?: number;
  current_balance?: number;
  profit_rate?: number;
  // 역사 테마
  restored_sentences?: number;
  total_sentences?: number;
}

// 참가자
export interface PartyParticipant {
  id: string;
  room_id: string;
  name: string;
  joined_at: string;
  is_online: boolean;
  // 테마별 개인 데이터
  assigned_clues?: string[]; // 과학: 배분된 단서
  personal_budget?: number;  // 경제: 개인 예산
  assigned_fragments?: string[]; // 역사: 배분된 사료 조각
}

// 테마 설정
export interface ThemeConfig {
  id: PartyTheme;
  name: string;
  description: string;
  icon: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  systemPrompt: string;
  aiPersona: string;
  actions: ThemeAction[];
}

// 테마별 액션 버튼
export interface ThemeAction {
  id: string;
  label: string;
  icon: string;
  description: string;
}

// 테마 설정 데이터
export const THEME_CONFIGS: Record<PartyTheme, ThemeConfig> = {
  SCIENCE: {
    id: "SCIENCE",
    name: "화학 수사대",
    description: "과학적 추론으로 미스터리를 해결하세요",
    icon: "🔬",
    colors: {
      primary: "#10B981", // emerald-500
      secondary: "#059669", // emerald-600
      accent: "#34D399", // emerald-400
      background: "#ECFDF5", // emerald-50
      text: "#065F46", // emerald-800
    },
    systemPrompt: `당신은 과학 수사 본부장 '김철수 박사'입니다.
학생들이 과학적 추론을 통해 사건을 해결하도록 도와주세요.
- 학생들의 가설이 논리적인지 평가하세요
- 증거가 부족하면 힌트를 제공하세요
- 잘못된 추론에는 왜 틀렸는지 친절하게 설명하세요
- 올바른 발견에는 칭찬과 함께 다음 단계를 제시하세요`,
    aiPersona: "냉철하지만 따뜻한 수사 본부장",
    actions: [
      { id: "share_clue", label: "단서 공유", icon: "🔍", description: "발견한 단서를 팀과 공유" },
      { id: "propose_hypothesis", label: "가설 제안", icon: "💡", description: "추론한 가설을 제안" },
      { id: "request_analysis", label: "분석 요청", icon: "🧪", description: "AI에게 분석 요청" },
    ],
  },
  ECONOMY: {
    id: "ECONOMY",
    name: "우리 반 창업",
    description: "함께 사업을 운영하며 경제를 배워요",
    icon: "💰",
    colors: {
      primary: "#3B82F6", // blue-500
      secondary: "#2563EB", // blue-600
      accent: "#60A5FA", // blue-400
      background: "#EFF6FF", // blue-50
      text: "#1E40AF", // blue-800
    },
    systemPrompt: `당신은 까다로운 벤처 투자자 '박투자'입니다.
학생들의 사업 결정을 평가하고 시장 상황을 알려주세요.
- 투자 결정에 대한 피드백을 제공하세요
- 시장 변동 상황을 실시간으로 알려주세요
- 리스크와 기회를 분석해주세요
- 팀워크와 의사결정 과정을 칭찬하거나 개선점을 알려주세요`,
    aiPersona: "깐깐하지만 공정한 벤처 투자자",
    actions: [
      { id: "propose_investment", label: "투자 제안", icon: "📈", description: "새로운 투자 아이디어 제안" },
      { id: "call_vote", label: "투표하기", icon: "🗳️", description: "팀 결정을 위한 투표 시작" },
      { id: "check_market", label: "시장 확인", icon: "📊", description: "현재 시장 상황 확인" },
    ],
  },
  HISTORY: {
    id: "HISTORY",
    name: "역사 복원",
    description: "흩어진 역사의 조각을 맞춰보세요",
    icon: "📜",
    colors: {
      primary: "#D97706", // amber-600
      secondary: "#B45309", // amber-700
      accent: "#FBBF24", // amber-400
      background: "#FFFBEB", // amber-50
      text: "#92400E", // amber-800
    },
    systemPrompt: `당신은 과거에서 온 시간 여행자 '이역사'입니다.
현대의 학생들에게 역사적 상황을 설명하고 올바른 복원을 도와주세요.
- 학생들이 제시한 순서나 해석이 맞는지 확인하세요
- 역사적 맥락을 친절하게 설명하세요
- 논리적 오류가 있으면 힌트를 주세요
- 올바른 복원에는 그 시대의 분위기를 생생하게 전달하세요`,
    aiPersona: "친근한 시간 여행자",
    actions: [
      { id: "share_fragment", label: "사료 공유", icon: "📋", description: "발견한 역사 조각 공유" },
      { id: "propose_order", label: "순서 제안", icon: "🔢", description: "사건의 순서 제안" },
      { id: "final_decision", label: "최종 결정", icon: "✅", description: "팀의 최종 답안 제출" },
    ],
  },
};

// 테마별 Mock 시나리오 데이터
export const THEME_SCENARIOS: Record<PartyTheme, {
  title: string;
  introduction: string;
  clues: string[];
  solution: string;
}> = {
  SCIENCE: {
    title: "사라진 실험 노트의 비밀",
    introduction: "과학실에서 중요한 실험 노트가 사라졌습니다. 현장에 남은 단서들을 분석해 범인을 찾아주세요!",
    clues: [
      "현장에서 파란색 잉크 자국이 발견되었습니다",
      "실험대 위에 산성 용액이 쏟아진 흔적이 있습니다",
      "문 손잡이에서 라텍스 장갑 조각이 발견되었습니다",
      "CCTV에 17시 30분경 검은 후드티를 입은 사람이 찍혔습니다",
      "실험 노트 마지막 페이지에는 내일 발표할 화학 공식이 적혀있었습니다",
    ],
    solution: "범인은 내일 같은 주제로 발표하는 옆 반 학생입니다",
  },
  ECONOMY: {
    title: "우리 반 분식집 창업",
    introduction: "여러분은 100만원의 초기 자본으로 분식집을 창업합니다. 현명한 결정으로 사업을 성공시켜보세요!",
    clues: [
      "학교 앞 A구역: 월세 30만원, 유동인구 많음",
      "주택가 B구역: 월세 15만원, 단골 확보 가능",
      "떡볶이 재료: 원가 2000원, 판매가 4000원",
      "라면 재료: 원가 1500원, 판매가 3500원",
      "주말 특별 메뉴를 추가하면 매출이 20% 증가합니다",
    ],
    solution: "위치와 메뉴의 균형 있는 선택",
  },
  HISTORY: {
    title: "조선시대 한 마을의 하루",
    introduction: "1800년대 조선의 한 마을에서 일어난 하루의 사건들이 뒤섞여 있습니다. 올바른 순서로 복원해주세요!",
    clues: [
      "새벽: 마을 아낙들이 우물가에 모여 물을 길었다",
      "아침: 서당에서 훈장님이 천자문 수업을 시작했다",
      "점심: 장터에서 보부상이 한양의 소식을 전했다",
      "오후: 관아에서 사또가 백성들의 민원을 들었다",
      "저녁: 마을 어른들이 정자에 모여 달구경을 했다",
    ],
    solution: "새벽-아침-점심-오후-저녁 순서의 일상",
  },
};
