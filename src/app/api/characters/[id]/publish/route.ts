import { NextRequest, NextResponse } from "next/server";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { getCharacterById, updateCharacter } from "@/lib/store";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 6자리 접근 코드 생성
 */
function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 혼동 가능한 문자 제외 (O,0,I,1)
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * 캐릭터 배포 API
 * POST /api/characters/:id/publish
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // 접근 코드 생성
    const accessCode = generateAccessCode();

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어에서 캐릭터 조회 및 업데이트
      console.log("[Publish API] Looking up character by ID:", id);
      const character = getCharacterById(id);
      if (!character) {
        console.log("[Publish API] Character not found for ID:", id);
        return NextResponse.json(
          { error: "캐릭터를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      console.log("[Publish API] Publishing character:", character.persona?.name, "with code:", accessCode);
      const updated = updateCharacter(id, {
        is_published: true,
        access_code: accessCode,
      });

      console.log("[Publish API] Character published successfully");
      return NextResponse.json({
        success: true,
        accessCode,
        shareUrl: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/chat/${accessCode}`,
        character: updated,
      });
    }

    const { data, error } = await supabase
      .from("characters")
      .update({
        is_published: true,
        access_code: accessCode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      accessCode,
      shareUrl: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/chat/${accessCode}`,
      character: data,
    });
  } catch (error) {
    console.error("Character publish error:", error);
    return NextResponse.json(
      { error: "캐릭터 배포 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 캐릭터 배포 취소 API
 * DELETE /api/characters/:id/publish
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      const character = getCharacterById(id);
      if (!character) {
        return NextResponse.json(
          { error: "캐릭터를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const updated = updateCharacter(id, {
        is_published: false,
        access_code: null,
      });

      return NextResponse.json({ success: true, character: updated });
    }

    const { data, error } = await supabase
      .from("characters")
      .update({
        is_published: false,
        access_code: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, character: data });
  } catch (error) {
    console.error("Character unpublish error:", error);
    return NextResponse.json(
      { error: "캐릭터 배포 취소 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
