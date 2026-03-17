import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getAllCharacters } from "@/lib/store";

/**
 * 관리자 통계 API
 * GET /api/admin/stats
 */
export async function GET() {
  try {
    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어에서 통계 생성
      const characters = getAllCharacters();
      const activeCharacters = characters.filter((c) => c.is_published).length;

      // Mock 학생 데이터
      const onlineStudents = Math.floor(Math.random() * 15) + 5;
      const missionCompletionRate = Math.floor(Math.random() * 30) + 60;

      return NextResponse.json({
        activeCharacters,
        onlineStudents,
        missionCompletionRate,
      });
    }

    // TODO: Supabase에서 실제 통계 조회
    return NextResponse.json({
      activeCharacters: 0,
      onlineStudents: 0,
      missionCompletionRate: 0,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json(
      { error: "통계 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
