import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getPartyMessages, addPartyMessage, getPartyRoomById } from "@/lib/party/store";
import type { MessageType } from "@/lib/party/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 메시지 목록 조회 API
 * GET /api/party/rooms/:id/messages
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!isSupabaseConfigured()) {
      const messages = getPartyMessages(id);
      return NextResponse.json(messages);
    }

    // TODO: Supabase에서 조회
    return NextResponse.json([]);
  } catch (error) {
    console.error("Party messages fetch error:", error);
    return NextResponse.json(
      { error: "메시지 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 메시지 전송 API
 * POST /api/party/rooms/:id/messages
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { sender_id, sender_name, content, type, metadata } = body as {
      sender_id: string;
      sender_name: string;
      content: string;
      type: MessageType;
      metadata?: Record<string, unknown>;
    };

    if (!sender_id || !sender_name || !content) {
      return NextResponse.json(
        { error: "필수 정보가 누락되었습니다." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      // 방 존재 확인
      const room = getPartyRoomById(id);
      if (!room) {
        return NextResponse.json(
          { error: "파티 방을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const message = addPartyMessage(
        id,
        sender_id,
        sender_name,
        content,
        type || "USER",
        metadata
      );

      if (!message) {
        return NextResponse.json(
          { error: "메시지 전송에 실패했습니다." },
          { status: 500 }
        );
      }

      return NextResponse.json(message);
    }

    // TODO: Supabase에 저장
    return NextResponse.json({ error: "Supabase 미구현" }, { status: 501 });
  } catch (error) {
    console.error("Party message send error:", error);
    return NextResponse.json(
      { error: "메시지 전송 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
