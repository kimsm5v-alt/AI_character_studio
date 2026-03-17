import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  getPartyRoomById,
  getPartyRoomByAccessCode,
  updateRoomStatus,
  deletePartyRoom,
} from "@/lib/party/store";
import type { RoomStatus } from "@/lib/party/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 파티 방 상세 조회 API
 * GET /api/party/rooms/:id
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      // ID로 조회 시도
      let room = getPartyRoomById(id);

      // 없으면 접근 코드로 시도
      if (!room) {
        room = getPartyRoomByAccessCode(id);
      }

      if (!room) {
        return NextResponse.json(
          { error: "파티 방을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      return NextResponse.json(room);
    }

    // TODO: Supabase에서 조회
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party room fetch error:", error);
    return NextResponse.json(
      { error: "파티 방 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 파티 방 상태 업데이트 API
 * PATCH /api/party/rooms/:id
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body as { status: RoomStatus };

    if (!isSupabaseConfigured()) {
      const room = updateRoomStatus(id, status);

      if (!room) {
        return NextResponse.json(
          { error: "파티 방을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      return NextResponse.json(room);
    }

    // TODO: Supabase에서 업데이트
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party room update error:", error);
    return NextResponse.json(
      { error: "파티 방 업데이트 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 파티 방 삭제 API
 * DELETE /api/party/rooms/:id
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      const deleted = deletePartyRoom(id);

      return NextResponse.json({ success: deleted });
    }

    // TODO: Supabase에서 삭제
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party room delete error:", error);
    return NextResponse.json(
      { error: "파티 방 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
