"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Share2,
  RefreshCw,
  UsersRound,
  Sparkles,
  Trophy,
  TrendingUp,
  Target,
  MessageCircle,
  Lightbulb,
  AlertTriangle,
  Zap,
  Clock,
  Search,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GNB } from "@/components/layout/GNB";
import { DashboardSummary } from "@/components/admin/DashboardSummary";
import {
  StudentLogView,
  type StudentSession,
  type ChatMessage,
  type FeedbackGuide,
} from "@/components/admin/StudentLogView";

// 세션 모드 타입
type SessionMode = "solo" | "party";

// 세션 상세 정보
interface SessionDetail {
  id: string;
  mode: SessionMode;
  characterName: string;
  characterCategory: string;
  topic: string;
  createdAt: string;
  completedAt: string;
  stats: {
    missionCompletionRate: number;
    averageParticipationTime: number;
    totalStudents: number;
    collaborationScore?: number; // 파티챗 전용
  };
  aiSummary: string;
  students: StudentSession[];
  // 파티챗 전용 필드
  partyData?: {
    questTitle: string;
    questDescription: string;
    learningConcepts: string[];
    groupProgress: number;
    carbonReduced: number; // 예시 게이미피케이션 데이터
  };
}

// 파티챗 메시지 (새 Supabase 스키마 기반)
// DB: chat_messages 테이블 구조 반영
interface PartyMessage {
  id: string;
  sequence: number; // 메시지 순서 (네트워크 지연 대비)
  sender_type: "student" | "ai" | "system";
  sender_name?: string; // 학생 이름 또는 AI 캐릭터 이름
  sender_id?: string; // 학생 ID (선택적)
  content: string;
  created_at: Date;
  metadata: {
    sentiment?: "positive" | "neutral" | "negative";
    analysis_tag?: {
      type: "understanding" | "misconception" | "breakthrough" | "collaboration" | "mediation";
      label: string;
    };
    speaker_tag?: string; // 아이디어 뱅크, 논리왕 등
    mission_contribution?: number;
    keywords?: string[];
  };
}

// 파티챗 학생 기여도 (DB: party_participants 테이블 기반)
interface StudentContribution {
  id: string;
  student_name: string;
  student_id?: string;
  message_count: number;
  contribution_score: number;
  role_tag: string; // AI가 분석한 역할
  roleColor: string; // UI용 색상 (프론트엔드 전용)
  highlights: string[];
}

// 솔로챗 Mock 데이터
function generateSoloSessionDetail(sessionId: string): SessionDetail {
  const mockStudents: StudentSession[] = [
    {
      id: "s1",
      name: "김민준",
      currentPhase: 3,
      totalPhases: 3,
      achievementGrade: "S",
      hasMisconception: false,
      messageCount: 24,
      participationTime: 18,
      completedAt: "2025-03-17T14:30:00",
    },
    {
      id: "s2",
      name: "이서연",
      currentPhase: 3,
      totalPhases: 3,
      achievementGrade: "A",
      hasMisconception: false,
      messageCount: 19,
      participationTime: 15,
      completedAt: "2025-03-17T14:25:00",
    },
    {
      id: "s3",
      name: "박지호",
      currentPhase: 2,
      totalPhases: 3,
      achievementGrade: "B",
      hasMisconception: true,
      messageCount: 12,
      participationTime: 11,
    },
    {
      id: "s4",
      name: "최수아",
      currentPhase: 3,
      totalPhases: 3,
      achievementGrade: "A",
      hasMisconception: false,
      messageCount: 21,
      participationTime: 16,
      completedAt: "2025-03-17T14:35:00",
    },
    {
      id: "s5",
      name: "정예준",
      currentPhase: 1,
      totalPhases: 3,
      achievementGrade: "C",
      hasMisconception: true,
      messageCount: 6,
      participationTime: 7,
    },
    {
      id: "s6",
      name: "강하늘",
      currentPhase: 3,
      totalPhases: 3,
      achievementGrade: "S",
      hasMisconception: false,
      messageCount: 28,
      participationTime: 22,
      completedAt: "2025-03-17T14:40:00",
    },
  ];

  return {
    id: sessionId,
    mode: "solo",
    characterName: "세종대왕",
    characterCategory: "교과 학습",
    topic: "한글 창제의 배경과 원리",
    createdAt: "2025-03-17T13:00:00",
    completedAt: "2025-03-17T14:45:00",
    stats: {
      missionCompletionRate: 72,
      averageParticipationTime: 15,
      totalStudents: mockStudents.length,
    },
    aiSummary:
      "전체적으로 학생들이 한글 창제의 배경에 대해 잘 이해하고 있습니다. 특히 '애민정신'과 '자주정신'을 연결 짓는 학생들이 많았습니다. 다만 일부 학생들이 훈민정음의 창제 원리(자음 - 발성 기관, 모음 - 천지인)를 혼동하는 경향이 있어, 추가 설명이 도움이 될 것 같습니다.",
    students: mockStudents,
  };
}

// 파티챗 Mock 데이터 (기후 위기 수사대)
function generatePartySessionDetail(): SessionDetail {
  const mockStudents: StudentSession[] = [
    { id: "p1", name: "김민수", currentPhase: 3, totalPhases: 3, achievementGrade: "S", hasMisconception: false, messageCount: 18, participationTime: 24 },
    { id: "p2", name: "박지아", currentPhase: 3, totalPhases: 3, achievementGrade: "S", hasMisconception: false, messageCount: 22, participationTime: 25 },
    { id: "p3", name: "이하준", currentPhase: 3, totalPhases: 3, achievementGrade: "A", hasMisconception: false, messageCount: 15, participationTime: 23 },
    { id: "p4", name: "최서윤", currentPhase: 3, totalPhases: 3, achievementGrade: "A", hasMisconception: false, messageCount: 14, participationTime: 22 },
    { id: "p5", name: "정도윤", currentPhase: 2, totalPhases: 3, achievementGrade: "B", hasMisconception: true, messageCount: 9, participationTime: 18 },
    { id: "p6", name: "강예은", currentPhase: 3, totalPhases: 3, achievementGrade: "A", hasMisconception: false, messageCount: 16, participationTime: 24 },
    { id: "p7", name: "윤시우", currentPhase: 3, totalPhases: 3, achievementGrade: "B", hasMisconception: false, messageCount: 11, participationTime: 20 },
    { id: "p8", name: "장하린", currentPhase: 3, totalPhases: 3, achievementGrade: "S", hasMisconception: false, messageCount: 20, participationTime: 25 },
  ];

  return {
    id: "party-climate",
    mode: "party",
    characterName: "기후 위기 수사대",
    characterCategory: "공동 미션",
    topic: "사라진 북극곰을 구해라!",
    createdAt: "2025-03-17T10:00:00",
    completedAt: "2025-03-17T11:30:00",
    stats: {
      missionCompletionRate: 92,
      averageParticipationTime: 25,
      totalStudents: 25,
      collaborationScore: 94,
    },
    aiSummary:
      "6학년 1반 학생들이 기후 위기 문제를 해결하기 위해 적극적으로 협력했습니다. 특히 '탄소 중립'과 '온실가스'의 관계를 학생들끼리 토론하며 스스로 이해한 점이 인상적입니다. 민수와 지아가 아이디어를 주도적으로 제시하고, 하준이가 논리적으로 정리하는 역할을 하며 자연스러운 역할 분담이 이루어졌습니다.",
    students: mockStudents,
    partyData: {
      questTitle: "사라진 북극곰을 구해라!",
      questDescription: "북극의 얼음이 녹아 북극곰이 살 곳을 잃고 있어요. 여러분이 힘을 합쳐 탄소 배출을 줄이고 북극곰의 집을 지켜주세요!",
      learningConcepts: ["탄소 중립", "온실가스", "대체 에너지", "기후 변화"],
      groupProgress: 100,
      carbonReduced: 50,
    },
  };
}

// 파티챗 대화 로그 (새 Supabase 스키마 기반)
// DB: chat_messages 테이블에서 room_id로 조회, sequence로 정렬
function generatePartyMessages(): PartyMessage[] {
  return [
    {
      id: "pm1",
      sequence: 1,
      sender_type: "system",
      content: "🎮 [공동 미션] 기후 위기 수사대: 사라진 북극곰을 구해라! 미션이 시작되었습니다!",
      created_at: new Date("2025-03-17T10:00:00"),
      metadata: {},
    },
    {
      id: "pm2",
      sequence: 2,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "안녕, 친구들! 긴급 상황이야. 북극곰 뽀미가 살던 빙하가 녹아서 집을 잃었대. 우리가 힘을 합쳐서 뽀미의 집을 다시 만들어줘야 해! 먼저, 빙하가 왜 녹는지 아는 친구 있어?",
      created_at: new Date("2025-03-17T10:01:00"),
      metadata: {},
    },
    {
      id: "pm3",
      sequence: 3,
      sender_type: "student",
      sender_name: "김민수",
      sender_id: "s-6-1-01",
      content: "저요! 지구가 더워져서 그런 거 아닌가요? 우리가 에어컨을 너무 많이 써서!",
      created_at: new Date("2025-03-17T10:02:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "understanding", label: "핵심 원인 파악" },
        speaker_tag: "아이디어 뱅크",
        mission_contribution: 8,
        keywords: ["지구온난화", "에어컨", "전기"],
      },
    },
    {
      id: "pm4",
      sequence: 4,
      sender_type: "student",
      sender_name: "박지아",
      sender_id: "s-6-1-02",
      content: "맞아, 그게 온실가스 때문이래! 이산화탄소가 지구를 덮어서 열이 빠져나가지 못하는 거야.",
      created_at: new Date("2025-03-17T10:03:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "understanding", label: "과학 개념 연결" },
        speaker_tag: "논리왕",
        mission_contribution: 9,
        keywords: ["온실가스", "이산화탄소", "온실효과"],
      },
    },
    {
      id: "pm5",
      sequence: 5,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "두 친구 모두 멋진 생각이야! 민수가 말한 것처럼 지구가 더워지는 게 문제고, 지아가 설명한 온실가스가 그 원인이야. 그럼 우리가 구체적으로 어떤 행동을 하면 온실가스를 줄일 수 있을까?",
      created_at: new Date("2025-03-17T10:04:00"),
      metadata: {},
    },
    {
      id: "pm6",
      sequence: 6,
      sender_type: "student",
      sender_name: "이하준",
      sender_id: "s-6-1-03",
      content: "음... 에어컨을 덜 쓰면 전기를 아낄 수 있고, 전기를 만들 때 나오는 이산화탄소도 줄일 수 있지 않을까요?",
      created_at: new Date("2025-03-17T10:05:00"),
      metadata: {
        sentiment: "neutral",
        analysis_tag: { type: "breakthrough", label: "인과관계 추론" },
        speaker_tag: "정리의 달인",
        mission_contribution: 10,
        keywords: ["에너지 절약", "전기", "이산화탄소"],
      },
    },
    {
      id: "pm7",
      sequence: 7,
      sender_type: "student",
      sender_name: "정도윤",
      sender_id: "s-6-1-05",
      content: "근데 전기를 안 쓰면 어떻게 살아요? 컴퓨터도 못 하잖아요.",
      created_at: new Date("2025-03-17T10:06:00"),
      metadata: {
        sentiment: "neutral",
        analysis_tag: { type: "misconception", label: "오개념 - 전기 사용 자체가 문제" },
        mission_contribution: 5,
        keywords: ["전기", "컴퓨터"],
      },
    },
    {
      id: "pm8",
      sequence: 8,
      sender_type: "student",
      sender_name: "최서윤",
      sender_id: "s-6-1-04",
      content: "ㅋㅋㅋ 도윤이 컴퓨터 못 하면 큰일나겠다~",
      created_at: new Date("2025-03-17T10:06:30"),
      metadata: {
        sentiment: "positive",
        speaker_tag: "분위기 메이커",
        mission_contribution: 2,
      },
    },
    {
      id: "pm9",
      sequence: 9,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "도윤이의 질문 정말 좋아! 사실 전기를 아예 안 쓸 순 없어. 대신 '어떤 방법으로 전기를 만드느냐'가 중요해. 태양광이나 풍력 같은 대체 에너지를 쓰면 이산화탄소 없이 전기를 만들 수 있거든!",
      created_at: new Date("2025-03-17T10:07:00"),
      metadata: {
        analysis_tag: { type: "mediation", label: "오개념 교정" },
      },
    },
    {
      id: "pm10",
      sequence: 10,
      sender_type: "student",
      sender_name: "박지아",
      sender_id: "s-6-1-02",
      content: "그러면 우리 학교 옥상에 태양광 패널 달면 되겠다!",
      created_at: new Date("2025-03-17T10:08:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "breakthrough", label: "실생활 적용" },
        speaker_tag: "논리왕",
        mission_contribution: 10,
        keywords: ["태양광", "대체 에너지", "학교"],
      },
    },
    {
      id: "pm11",
      sequence: 11,
      sender_type: "student",
      sender_name: "김민수",
      sender_id: "s-6-1-01",
      content: "오 그거 좋다! 그리고 급식 남기지 않기도 추가하자. 음식 버리면 메탄가스 나온대.",
      created_at: new Date("2025-03-17T10:09:00"),
      metadata: {
        sentiment: "positive",
        speaker_tag: "아이디어 뱅크",
        mission_contribution: 9,
        keywords: ["급식", "음식물쓰레기", "메탄가스"],
      },
    },
    {
      id: "pm12",
      sequence: 12,
      sender_type: "student",
      sender_name: "강예은",
      sender_id: "s-6-1-06",
      content: "나도 하나! 가까운 거리는 걸어다니기. 자동차 배기가스도 줄이자!",
      created_at: new Date("2025-03-17T10:10:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "collaboration", label: "아이디어 확장" },
        mission_contribution: 8,
        keywords: ["도보", "자동차", "배기가스"],
      },
    },
    {
      id: "pm13",
      sequence: 13,
      sender_type: "student",
      sender_name: "장하린",
      sender_id: "s-6-1-08",
      content: "저는 분리수거 잘하기! 플라스틱 재활용하면 새로 만들 때 드는 에너지 아낄 수 있어요.",
      created_at: new Date("2025-03-17T10:11:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "understanding", label: "순환 경제 이해" },
        speaker_tag: "실천가",
        mission_contribution: 9,
        keywords: ["분리수거", "플라스틱", "재활용", "에너지 절약"],
      },
    },
    {
      id: "pm14",
      sequence: 14,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "와, 친구들 정말 대단해! 지아의 태양광 아이디어, 민수의 급식 남기지 않기, 예은이의 걸어다니기, 하린이의 분리수거까지! 이 모든 행동이 모이면 정말 큰 변화를 만들 수 있어. 우리 함께 투표해서 가장 먼저 실천할 것을 정해볼까?",
      created_at: new Date("2025-03-17T10:12:00"),
      metadata: {},
    },
    {
      id: "pm15",
      sequence: 15,
      sender_type: "system",
      content: "📊 투표가 시작되었습니다! 가장 먼저 실천할 행동을 선택해주세요.",
      created_at: new Date("2025-03-17T10:13:00"),
      metadata: {},
    },
    {
      id: "pm16",
      sequence: 16,
      sender_type: "system",
      content: "🗳️ 투표 결과: 1위 '급식 남기지 않기' (9표), 2위 '가까운 거리 걸어다니기' (8표), 3위 '분리수거 잘하기' (5표)",
      created_at: new Date("2025-03-17T10:18:00"),
      metadata: {},
    },
    {
      id: "pm17",
      sequence: 17,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "좋아, 우리 반의 첫 번째 미션은 '급식 남기지 않기'로 결정됐어! 일주일 동안 실천하고, 그 결과를 함께 확인해보자. 자, 그럼 이제 우리가 함께 만든 탄소 줄이기 약속을 외쳐볼까?",
      created_at: new Date("2025-03-17T10:19:00"),
      metadata: {},
    },
    {
      id: "pm18",
      sequence: 18,
      sender_type: "student",
      sender_name: "전체",
      content: "급식 남기지 않기! 걸어다니기! 분리수거! 지구를 지키자!",
      created_at: new Date("2025-03-17T10:20:00"),
      metadata: {
        sentiment: "positive",
        analysis_tag: { type: "collaboration", label: "집단 참여" },
        mission_contribution: 10,
      },
    },
    {
      id: "pm19",
      sequence: 19,
      sender_type: "system",
      content: "🎉 축하합니다! 여러분의 협동으로 탄소 배출량을 50% 줄여 북극곰 뽀미의 집을 지켰습니다! 🐻‍❄️✨",
      created_at: new Date("2025-03-17T10:25:00"),
      metadata: {},
    },
    {
      id: "pm20",
      sequence: 20,
      sender_type: "ai",
      sender_name: "북극 탐험대장",
      content: "우와, 여러분! 협동 지수 94점이야! 서로의 아이디어를 존중하고 발전시키는 모습이 정말 멋졌어. 특히 도윤이가 질문한 덕분에 '대체 에너지'라는 중요한 개념을 모두가 배울 수 있었어. 질문하는 것도 아주 중요한 기여란다!",
      created_at: new Date("2025-03-17T10:26:00"),
      metadata: {},
    },
  ];
}

// 학생별 기여도 데이터 (DB: party_participants 테이블 기반)
function generateStudentContributions(): StudentContribution[] {
  return [
    {
      id: "p1",
      student_name: "김민수",
      student_id: "s-6-1-01",
      message_count: 18,
      contribution_score: 95,
      role_tag: "아이디어 뱅크",
      roleColor: "bg-purple-100 text-purple-700",
      highlights: ["급식 남기지 않기 아이디어 제안", "토론 주도"],
    },
    {
      id: "p2",
      student_name: "박지아",
      student_id: "s-6-1-02",
      message_count: 22,
      contribution_score: 98,
      role_tag: "논리왕",
      roleColor: "bg-blue-100 text-blue-700",
      highlights: ["온실가스 개념 설명", "태양광 패널 아이디어"],
    },
    {
      id: "p3",
      student_name: "이하준",
      student_id: "s-6-1-03",
      message_count: 15,
      contribution_score: 88,
      role_tag: "정리의 달인",
      roleColor: "bg-green-100 text-green-700",
      highlights: ["에너지 절약-탄소 감소 연결", "인과관계 정리"],
    },
    {
      id: "p4",
      student_name: "최서윤",
      student_id: "s-6-1-04",
      message_count: 14,
      contribution_score: 82,
      role_tag: "분위기 메이커",
      roleColor: "bg-amber-100 text-amber-700",
      highlights: ["긍정적 분위기 조성", "참여 독려"],
    },
    {
      id: "p5",
      student_name: "정도윤",
      student_id: "s-6-1-05",
      message_count: 9,
      contribution_score: 75,
      role_tag: "질문왕",
      roleColor: "bg-rose-100 text-rose-700",
      highlights: ["핵심 질문으로 토론 촉진", "대체 에너지 학습 계기"],
    },
    {
      id: "p6",
      student_name: "강예은",
      student_id: "s-6-1-06",
      message_count: 16,
      contribution_score: 86,
      role_tag: "실천가",
      roleColor: "bg-teal-100 text-teal-700",
      highlights: ["걸어다니기 아이디어 제안", "구체적 행동 제시"],
    },
    {
      id: "p8",
      student_name: "장하린",
      student_id: "s-6-1-08",
      message_count: 20,
      contribution_score: 92,
      role_tag: "실천가",
      roleColor: "bg-teal-100 text-teal-700",
      highlights: ["분리수거 아이디어", "순환 경제 이해"],
    },
  ];
}

// 솔로챗 대화 내역 생성
function generateSoloChatMessages(): ChatMessage[] {
  return [
    {
      id: "m1",
      role: "ai",
      content:
        "안녕하시오, 나는 조선의 네 번째 왕 세종이오. 오늘은 내가 만든 '훈민정음'에 대해 이야기해보려 하오. 혹시 왜 내가 새로운 글자를 만들었다고 생각하시오?",
      timestamp: new Date("2025-03-17T13:05:00"),
    },
    {
      id: "m2",
      role: "student",
      content: "백성들이 한자를 어려워해서 그런 거 아닌가요?",
      timestamp: new Date("2025-03-17T13:06:00"),
      analysisTag: {
        type: "understanding",
        label: "핵심 개념 이해",
      },
    },
    {
      id: "m3",
      role: "ai",
      content:
        "오, 정확하오! 그렇소, 한자는 배우기가 너무 어려웠소. 양반들도 수년을 공부해야 겨우 읽고 쓸 수 있는데, 하물며 밭일하랴 살림하랴 바쁜 백성들이 어찌 배울 수 있겠소? 억울한 일을 당해도 글을 몰라 호소하지 못하는 백성들을 보며 가슴이 아팠소.",
      timestamp: new Date("2025-03-17T13:07:00"),
    },
    {
      id: "m4",
      role: "student",
      content: "그럼 한글은 배우기 쉽게 만드신 건가요?",
      timestamp: new Date("2025-03-17T13:08:00"),
    },
    {
      id: "m5",
      role: "ai",
      content:
        "그렇소! '아침에 배우면 저녁에 쓸 수 있다'고 했을 만큼 쉽게 만들려 했소. 자음은 사람이 소리를 낼 때 혀와 입술, 이 등의 모양을 본떠 만들었고, 모음은 하늘(•), 땅(ㅡ), 사람(ㅣ)을 상징하여 만들었소.",
      timestamp: new Date("2025-03-17T13:10:00"),
    },
  ];
}

// Mock 피드백 가이드 생성
function generateSoloFeedbackGuide(): FeedbackGuide {
  return {
    summary:
      "김민준 학생은 한글 창제의 배경과 원리를 잘 이해하고 있으며, 특히 자음의 창제 원리에 대해 스스로 추론하는 모습을 보였습니다.",
    strengths: [
      "핵심 개념(백성을 위한 창제)을 빠르게 파악함",
      "자음의 모양과 발음 기관의 연관성을 스스로 발견",
      "역사적 맥락(반대 상소)에 대한 호기심 표출",
    ],
    improvements: [
      "모음의 창제 원리(천지인)에 대한 추가 학습 필요",
      '한글의 과학성(자질 문자)에 대한 이해 심화 기회',
    ],
    suggestedFeedback:
      "민준아, 세종대왕의 애민정신을 잘 이해했구나! 특히 ㅁ이 입 모양이라는 걸 스스로 알아낸 게 정말 대단해.",
  };
}

export default function DashboardDetailPage() {
  const params = useParams();
  const sessionId = params.id as string;

  // 상태 관리
  const [sessionDetail, setSessionDetail] = useState<SessionDetail | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [partyMessages, setPartyMessages] = useState<PartyMessage[]>([]);
  const [studentContributions, setStudentContributions] = useState<StudentContribution[]>([]);
  const [feedbackGuide, setFeedbackGuide] = useState<FeedbackGuide | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPartyStudent, setSelectedPartyStudent] = useState<string | null>(null); // null = 전체

  // 세션 상세 데이터 로드
  const loadSessionDetail = useCallback(async () => {
    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));

      // 파티챗인지 솔로챗인지 판별
      if (sessionId === "party-climate") {
        const partyData = generatePartySessionDetail();
        setSessionDetail(partyData);
        setPartyMessages(generatePartyMessages());
        setStudentContributions(generateStudentContributions());
      } else {
        const soloData = generateSoloSessionDetail(sessionId);
        setSessionDetail(soloData);
      }
    } catch (error) {
      console.error("Failed to load session detail:", error);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // 학생 대화 내역 로드 (솔로챗용)
  const loadStudentMessages = useCallback(async (studentId: string) => {
    setIsLoadingMessages(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      setChatMessages(generateSoloChatMessages());
      setFeedbackGuide(generateSoloFeedbackGuide());
    } catch (error) {
      console.error("Failed to load student messages:", error);
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  // 초기 로드
  useEffect(() => {
    loadSessionDetail();
  }, [loadSessionDetail]);

  // 학생 선택 시
  const handleSelectStudent = (student: StudentSession) => {
    setSelectedStudentId(student.id);
    if (sessionDetail?.mode === "solo") {
      loadStudentMessages(student.id);
    }
  };

  // 필터링된 기여도 목록
  const filteredContributions = studentContributions.filter((s) =>
    s.student_name.includes(searchQuery)
  );

  // 파티챗 메시지 필터링 (전체 또는 특정 학생)
  // DB: get_student_party_messages(room_id, student_name) 함수와 동일한 로직
  const filteredPartyMessages = selectedPartyStudent
    ? partyMessages.filter(
        (msg) =>
          msg.sender_type === "ai" || // AI 메시지는 항상 표시
          msg.sender_type === "system" || // 시스템 메시지는 항상 표시
          (msg.sender_type === "student" && msg.sender_name === selectedPartyStudent)
      )
    : partyMessages;

  // 선택된 학생 정보
  const selectedStudentInfo = selectedPartyStudent
    ? studentContributions.find((s) => s.student_name === selectedPartyStudent)
    : null;

  if (isLoading || !sessionDetail) {
    return (
      <div className="min-h-screen bg-[#F9FAFB]">
        <GNB />
        <main className="pt-24 pb-12 px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 w-64 bg-gray-200 rounded mb-8" />
              <div className="grid grid-cols-3 gap-6 mb-8">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 bg-gray-200 rounded-3xl" />
                ))}
              </div>
              <div className="h-96 bg-gray-200 rounded-3xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isPartyMode = sessionDetail.mode === "party";

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <GNB />

      <main className="pt-24 pb-12 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* 헤더 */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            {/* 뒤로가기 */}
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">수업 목록으로</span>
            </Link>

            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  {isPartyMode && (
                    <span className="text-sm px-3 py-1 bg-amber-100 text-amber-700 rounded-full font-medium flex items-center gap-1">
                      <UsersRound className="w-3.5 h-3.5" />
                      파티챗
                    </span>
                  )}
                  <span className={`text-sm px-3 py-1 rounded-full font-medium ${
                    isPartyMode
                      ? "bg-amber-50 text-amber-600"
                      : "bg-blue-100 text-blue-700"
                  }`}>
                    {sessionDetail.characterCategory}
                  </span>
                  <span className="text-sm text-gray-500">
                    {new Date(sessionDetail.createdAt).toLocaleDateString("ko-KR", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-1">
                  {isPartyMode ? sessionDetail.partyData?.questTitle : `${sessionDetail.characterName} - ${sessionDetail.topic}`}
                </h1>
                <p className="text-gray-500">
                  {isPartyMode
                    ? sessionDetail.partyData?.questDescription
                    : `수업 종료: ${new Date(sessionDetail.completedAt).toLocaleTimeString("ko-KR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`}
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="rounded-xl gap-2"
                  onClick={() => loadSessionDetail()}
                >
                  <RefreshCw className="w-4 h-4" />
                  새로고침
                </Button>
                <Button variant="outline" className="rounded-xl gap-2">
                  <Share2 className="w-4 h-4" />
                  공유
                </Button>
                <Button className="rounded-xl gap-2 bg-blue-600 hover:bg-blue-700">
                  <Download className="w-4 h-4" />
                  리포트 다운로드
                </Button>
              </div>
            </div>
          </motion.div>

          {/* 파티챗 전용 요약 카드 */}
          {isPartyMode ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
            >
              {/* 협동 지수 */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                    <UsersRound className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm text-amber-700 font-medium">학급 협동 지수</p>
                    <p className="text-3xl font-bold text-amber-600">
                      {sessionDetail.stats.collaborationScore}
                    </p>
                  </div>
                </div>
                <div className="w-full h-2 bg-amber-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${sessionDetail.stats.collaborationScore}%` }}
                  />
                </div>
              </div>

              {/* 미션 완료율 */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <Target className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">공동 미션 완료율</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {sessionDetail.stats.missionCompletionRate}%
                    </p>
                  </div>
                </div>
                <p className="text-xs text-emerald-600 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  미션 성공!
                </p>
              </div>

              {/* 참여 학생 */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                    <UsersRound className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">참여 학생</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {sessionDetail.stats.totalStudents}명
                    </p>
                  </div>
                </div>
                <p className="text-xs text-gray-500">6학년 1반 전원 참여</p>
              </div>

              {/* 게이미피케이션 결과 */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-green-700 font-medium">탄소 절감량</p>
                    <p className="text-3xl font-bold text-green-600">
                      {sessionDetail.partyData?.carbonReduced}%
                    </p>
                  </div>
                </div>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  북극곰의 집을 지켰어요!
                </p>
              </div>
            </motion.div>
          ) : (
            <DashboardSummary
              missionCompletionRate={sessionDetail.stats.missionCompletionRate}
              averageParticipationTime={sessionDetail.stats.averageParticipationTime}
              totalStudents={sessionDetail.stats.totalStudents}
              aiSummary={sessionDetail.aiSummary}
            />
          )}

          {/* 학습 개념 태그 (파티챗) */}
          {isPartyMode && sessionDetail.partyData && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-8"
            >
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  학습 개념
                </h3>
                <div className="flex flex-wrap gap-2">
                  {sessionDetail.partyData.learningConcepts.map((concept) => (
                    <span
                      key={concept}
                      className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full text-sm font-medium"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* AI 수업 분석 (파티챗) */}
          {isPartyMode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-8"
            >
              <div className="bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl p-6 border border-violet-200">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-violet-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-gray-900">AI 수업 분석</h3>
                      <span className="text-xs px-2 py-0.5 bg-violet-100 text-violet-600 rounded-full">
                        GPT-4o 분석
                      </span>
                    </div>
                    <p className="text-gray-600 leading-relaxed">{sessionDetail.aiSummary}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 파티챗: 학생별 기여도 + 전체 대화 로그 */}
          {isPartyMode ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="grid grid-cols-12 gap-6"
            >
              {/* 왼쪽: 학생별 기여도 */}
              <div className="col-span-4">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 sticky top-24">
                  <div className="p-5 border-b border-gray-100">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      학생별 기여도
                    </h3>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="이름 검색..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="max-h-[600px] overflow-y-auto">
                    {/* 전체 보기 옵션 */}
                    <div
                      onClick={() => setSelectedPartyStudent(null)}
                      className={`p-4 border-b border-gray-100 cursor-pointer transition-colors ${
                        selectedPartyStudent === null
                          ? "bg-amber-50 border-l-4 border-l-amber-500"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          selectedPartyStudent === null
                            ? "bg-amber-500 text-white"
                            : "bg-gray-100 text-gray-500"
                        }`}>
                          <UsersRound className="w-5 h-5" />
                        </div>
                        <div>
                          <p className={`font-medium ${
                            selectedPartyStudent === null ? "text-amber-700" : "text-gray-900"
                          }`}>
                            전체 대화
                          </p>
                          <p className="text-xs text-gray-500">
                            모든 학생의 대화 보기
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 학생 목록 */}
                    {filteredContributions.map((student) => (
                      <div
                        key={student.id}
                        onClick={() => setSelectedPartyStudent(student.student_name)}
                        className={`p-4 border-b border-gray-50 cursor-pointer transition-colors ${
                          selectedPartyStudent === student.student_name
                            ? "bg-amber-50 border-l-4 border-l-amber-500"
                            : "hover:bg-amber-50/50"
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                              selectedPartyStudent === student.student_name
                                ? "bg-amber-500 ring-2 ring-amber-300 ring-offset-2"
                                : "bg-gradient-to-br from-amber-400 to-orange-500"
                            }`}>
                              {student.student_name.charAt(0)}
                            </div>
                            <div>
                              <p className={`font-medium ${
                                selectedPartyStudent === student.student_name ? "text-amber-700" : "text-gray-900"
                              }`}>
                                {student.student_name}
                              </p>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${student.roleColor}`}>
                                {student.role_tag}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-amber-600">{student.contribution_score}</p>
                            <p className="text-xs text-gray-400">기여도</p>
                          </div>
                        </div>
                        <div className="ml-13">
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <MessageCircle className="w-3 h-3" />
                            {student.message_count}개 메시지
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {student.highlights.map((h, i) => (
                              <span
                                key={i}
                                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 오른쪽: 전체 대화 로그 */}
              <div className="col-span-8">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
                  <div className="p-5 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                          <MessageCircle className="w-4 h-4 text-amber-500" />
                          {selectedPartyStudent
                            ? `${selectedPartyStudent} 학생의 대화`
                            : "공동 미션 대화 로그"}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {selectedPartyStudent
                            ? `${selectedPartyStudent} 학생과 AI 퍼실리테이터의 대화 기록`
                            : "학생들과 AI 퍼실리테이터의 전체 대화 기록"}
                        </p>
                      </div>
                      {selectedStudentInfo && (
                        <div className="flex items-center gap-3">
                          <span className={`text-xs px-3 py-1 rounded-full ${selectedStudentInfo.roleColor}`}>
                            {selectedStudentInfo.role_tag}
                          </span>
                          <div className="text-right">
                            <p className="text-lg font-bold text-amber-600">{selectedStudentInfo.contribution_score}</p>
                            <p className="text-xs text-gray-400">기여도</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-6 space-y-4 max-h-[700px] overflow-y-auto">
                    <AnimatePresence mode="wait">
                      {filteredPartyMessages.map((message, index) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.02 }}
                        >
                          {/* 시스템 메시지 */}
                          {message.sender_type === "system" ? (
                            <div className="flex justify-center my-4">
                              <div className="px-4 py-2 bg-gradient-to-r from-amber-100 to-orange-100 rounded-full text-sm text-amber-800 font-medium">
                                {message.content}
                              </div>
                            </div>
                          ) : (
                            <div className={`flex ${message.sender_type === "ai" ? "justify-start" : "justify-end"}`}>
                              <div className={`max-w-[75%] ${message.sender_type === "ai" ? "order-2" : "order-1"}`}>
                                {/* 발화자 정보 */}
                                <div className={`flex items-center gap-2 mb-1 ${message.sender_type === "ai" ? "" : "justify-end"}`}>
                                  {message.sender_type === "ai" ? (
                                    <>
                                      <span className="text-xs font-semibold text-violet-600">
                                        🤖 {message.sender_name}
                                      </span>
                                      <span className="text-xs text-gray-400">AI 퍼실리테이터</span>
                                    </>
                                  ) : (
                                    <>
                                      {message.metadata.speaker_tag && (
                                        <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                                          {message.metadata.speaker_tag}
                                        </span>
                                      )}
                                      <span className="text-xs font-semibold text-gray-700">
                                        {message.sender_name}
                                      </span>
                                    </>
                                  )}
                                  <span className="text-xs text-gray-400">
                                    {message.created_at.toLocaleTimeString("ko-KR", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>

                                {/* 메시지 버블 */}
                                <div
                                  className={`p-4 rounded-2xl ${
                                    message.sender_type === "ai"
                                      ? "bg-violet-50 text-gray-800 rounded-tl-md"
                                      : "bg-amber-50 text-gray-800 rounded-tr-md"
                                  }`}
                                >
                                  <p className="text-sm leading-relaxed">{message.content}</p>
                                </div>

                                {/* 분석 태그 (metadata.analysis_tag) */}
                                {message.metadata.analysis_tag && (
                                  <div className={`flex ${message.sender_type === "ai" ? "" : "justify-end"} mt-1`}>
                                    <span
                                      className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                        message.metadata.analysis_tag.type === "understanding"
                                          ? "bg-emerald-100 text-emerald-700"
                                          : message.metadata.analysis_tag.type === "misconception"
                                          ? "bg-rose-100 text-rose-700"
                                          : message.metadata.analysis_tag.type === "breakthrough"
                                          ? "bg-blue-100 text-blue-700"
                                          : message.metadata.analysis_tag.type === "collaboration"
                                          ? "bg-amber-100 text-amber-700"
                                          : "bg-violet-100 text-violet-700"
                                      }`}
                                    >
                                      {message.metadata.analysis_tag.type === "understanding" && <Lightbulb className="w-3 h-3" />}
                                      {message.metadata.analysis_tag.type === "misconception" && <AlertTriangle className="w-3 h-3" />}
                                      {message.metadata.analysis_tag.type === "breakthrough" && <Zap className="w-3 h-3" />}
                                      {message.metadata.analysis_tag.type === "collaboration" && <UsersRound className="w-3 h-3" />}
                                      {message.metadata.analysis_tag.type === "mediation" && <Sparkles className="w-3 h-3" />}
                                      {message.metadata.analysis_tag.label}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>

                {/* 교사 피드백 가이드 */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200"
                >
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    교사 피드백 가이드
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-2">수업 총평</h4>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        6학년 1반 학생들이 '기후 위기'라는 주제에 대해 적극적으로 참여했습니다.
                        특히 학생들끼리 서로의 아이디어를 발전시키는 모습이 인상적이었으며,
                        도윤 학생의 질문이 '대체 에너지' 개념을 학습하는 좋은 계기가 되었습니다.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-medium text-emerald-700 mb-2">잘한 점</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• 자연스러운 역할 분담 형성</li>
                          <li>• 투표를 통한 민주적 의사결정</li>
                          <li>• 학습 개념의 실생활 적용</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-amber-700 mb-2">보완할 점</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• 일부 소극적 참여 학생 독려 필요</li>
                          <li>• 대체 에너지 종류 추가 학습</li>
                          <li>• 실천 결과 추적 계획 수립</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          ) : (
            /* 솔로챗: 기존 StudentLogView */
            <StudentLogView
              students={sessionDetail.students}
              selectedStudentId={selectedStudentId}
              onSelectStudent={handleSelectStudent}
              chatMessages={chatMessages}
              feedbackGuide={feedbackGuide}
              isLoadingMessages={isLoadingMessages}
            />
          )}
        </div>
      </main>
    </div>
  );
}
