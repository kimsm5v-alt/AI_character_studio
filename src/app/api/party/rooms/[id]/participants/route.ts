import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  getParticipants,
  addParticipant,
  getPartyRoomById,
} from "@/lib/party/store";
import { THEME_SCENARIOS } from "@/lib/party/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 참가자 목록 조회 API
 * GET /api/party/rooms/:id/participants
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      const participants = getParticipants(id);
      return NextResponse.json(participants);
    }

    // TODO: Supabase에서 조회
    return NextResponse.json([]);
  } catch (error) {
    console.error("Party participants fetch error:", error);
    return NextResponse.json(
      { error: "참가자 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 참가자 추가 (입장) API
 * POST /api/party/rooms/:id/participants
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name } = body as { name: string };

    if (!name) {
      return NextResponse.json(
        { error: "이름이 필요합니다." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const room = getPartyRoomById(id);
      if (!room) {
        return NextResponse.json(
          { error: "파티 방을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      // 테마별 배분 데이터 생성
      const scenario = THEME_SCENARIOS[room.template_type];
      const participants = getParticipants(id);
      const existingCount = participants.length;

      let assignedData: { clues?: string[]; budget?: number; fragments?: string[] } = {};

      if (room.template_type === "SCIENCE") {
        // 단서 중 일부를 배분
        const clueIndex = existingCount % scenario.clues.length;
        assignedData.clues = [scenario.clues[clueIndex]];
      } else if (room.template_type === "ECONOMY") {
        // 개인 예산 배분
        assignedData.budget = 100000; // 10만원씩
      } else if (room.template_type === "HISTORY") {
        // 사료 조각 배분
        const fragmentIndex = existingCount % scenario.clues.length;
        assignedData.fragments = [scenario.clues[fragmentIndex]];
      }

      const participant = addParticipant(id, name, assignedData);

      if (!participant) {
        return NextResponse.json(
          { error: "참가 등록에 실패했습니다." },
          { status: 500 }
        );
      }

      return NextResponse.json(participant);
    }

    // TODO: Supabase에 저장
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party join error:", error);
    return NextResponse.json(
      { error: "참가 등록 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
