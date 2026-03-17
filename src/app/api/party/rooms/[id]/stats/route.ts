import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getPartyStats, updatePartyStats } from "@/lib/party/store";
import type { PartyStats } from "@/lib/party/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 파티 통계 조회 API
 * GET /api/party/rooms/:id/stats
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      const stats = getPartyStats(id);

      if (!stats) {
        return NextResponse.json(
          { error: "통계를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      return NextResponse.json(stats);
    }

    // TODO: Supabase에서 조회
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party stats fetch error:", error);
    return NextResponse.json(
      { error: "통계 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 파티 통계 업데이트 API
 * PATCH /api/party/rooms/:id/stats
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updates = body as Partial<PartyStats>;

    if (!isSupabaseConfigured()) {
      const stats = updatePartyStats(id, updates);

      if (!stats) {
        return NextResponse.json(
          { error: "통계를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      return NextResponse.json(stats);
    }

    // TODO: Supabase에서 업데이트
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party stats update error:", error);
    return NextResponse.json(
      { error: "통계 업데이트 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
