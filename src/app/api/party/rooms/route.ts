import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createPartyRoom,
  getAllPartyRooms,
  getPartyRoomsByTeacher,
  type CreatePartyRoomOptions,
} from "@/lib/party/store";
import type { PartyTheme, AIModerator, TeamMission, PartyWebtoonScene } from "@/lib/party/types";

// API 요청 바디 타입
interface CreatePartyRoomBody {
  title: string;
  template_type: PartyTheme;
  teacher_id?: string;
  // AI 생성 콘텐츠
  quest_description?: string;
  ai_moderator?: AIModerator;
  team_missions?: TeamMission[];
  first_greeting?: string;
  webtoon_scenes?: PartyWebtoonScene[];
}

/**
 * 파티 방 생성 API
 * POST /api/party/rooms
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreatePartyRoomBody = await request.json();
    const {
      title,
      template_type,
      teacher_id,
      quest_description,
      ai_moderator,
      team_missions,
      first_greeting,
      webtoon_scenes,
    } = body;

    if (!title || !template_type) {
      return NextResponse.json(
        { error: "제목과 템플릿 타입이 필요합니다." },
        { status: 400 }
      );
    }

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어 사용 (AI 생성 콘텐츠 포함)
      const options: CreatePartyRoomOptions = {
        teacherId: teacher_id,
        questDescription: quest_description,
        aiModerator: ai_moderator,
        teamMissions: team_missions,
        firstGreeting: first_greeting,
        webtoonScenes: webtoon_scenes,
      };

      const room = createPartyRoom(title, template_type, options);
      console.log("[Party API] Room created:", room.id, "with AI content:", !!ai_moderator);

      return NextResponse.json(room);
    }

    // TODO: Supabase에 저장
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party room creation error:", error);
    return NextResponse.json(
      { error: "파티 방 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 파티 방 목록 조회 API
 * GET /api/party/rooms
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get("teacherId");

    if (!isSupabaseConfigured()) {
      const rooms = teacherId
        ? getPartyRoomsByTeacher(teacherId)
        : getAllPartyRooms();

      return NextResponse.json(rooms);
    }

    // TODO: Supabase에서 조회
    return NextResponse.json([]);
  } catch (error) {
    console.error("Party rooms fetch error:", error);
    return NextResponse.json(
      { error: "파티 방 목록 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
