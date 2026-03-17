import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getAllCharacters } from "@/lib/store";

interface MockStudent {
  id: string;
  name: string;
  characterId: string;
  characterName: string;
  currentMission: number;
  totalMissions: number;
  status: "active" | "idle" | "offline";
  aiInsight: string;
  lastActivity: string;
  messageCount: number;
}

// Mock 학생 이름 목록
const mockStudentNames = [
  "김민준", "이서연", "박지호", "최수아", "정예준",
  "강하은", "윤도현", "조서윤", "임재민", "한소율",
  "오승현", "백지우", "서다온", "신유진", "양준호",
];

// Mock AI 인사이트 목록
const mockInsights = [
  "몰입도가 높음, 질문이 구체적으로 변화하고 있음",
  "감정 단어 사용 빈도가 증가하는 중",
  "답변이 짧음, 격려가 필요한 상태",
  "적극적으로 참여 중, 학습 목표 달성 예상",
  "대화 패턴이 안정적, 좋은 진행 상황",
  "잠시 정체 중, 힌트 제공을 권장",
  "창의적인 질문을 많이 함, 심화 학습 권장",
  "성취감을 강하게 느끼고 있음",
];

/**
 * 학생 목록 API
 * GET /api/admin/students
 */
export async function GET() {
  try {
    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // Mock 학생 데이터 생성
      const characters = getAllCharacters().filter((c) => c.is_published);

      if (characters.length === 0) {
        return NextResponse.json([]);
      }

      const studentCount = Math.floor(Math.random() * 8) + 5;
      const students: MockStudent[] = [];

      for (let i = 0; i < studentCount; i++) {
        const character = characters[Math.floor(Math.random() * characters.length)];
        const statusRoll = Math.random();
        const status: "active" | "idle" | "offline" =
          statusRoll > 0.3 ? "active" : statusRoll > 0.15 ? "idle" : "offline";

        const minutesAgo = status === "active"
          ? Math.floor(Math.random() * 5)
          : status === "idle"
          ? Math.floor(Math.random() * 30) + 5
          : Math.floor(Math.random() * 120) + 30;

        students.push({
          id: `student-${i + 1}`,
          name: mockStudentNames[i % mockStudentNames.length],
          characterId: character.id,
          characterName: character.persona?.name || character.name,
          currentMission: Math.floor(Math.random() * 3) + 1,
          totalMissions: 3,
          status,
          aiInsight: mockInsights[Math.floor(Math.random() * mockInsights.length)],
          lastActivity: new Date(Date.now() - minutesAgo * 60 * 1000).toISOString(),
          messageCount: Math.floor(Math.random() * 20) + 3,
        });
      }

      // 활성 학생 우선 정렬
      students.sort((a, b) => {
        const statusOrder = { active: 0, idle: 1, offline: 2 };
        return statusOrder[a.status] - statusOrder[b.status];
      });

      return NextResponse.json(students);
    }

    // TODO: Supabase에서 실제 학생 데이터 조회
    return NextResponse.json([]);
  } catch (error) {
    console.error("Admin students error:", error);
    return NextResponse.json(
      { error: "학생 목록 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
