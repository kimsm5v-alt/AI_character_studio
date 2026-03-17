import { NextRequest, NextResponse } from "next/server";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { getCharacterById, getCharacterByAccessCode, updateCharacter, deleteCharacter as deleteCharacterFromStore } from "@/lib/store";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * 캐릭터 상세 조회 API
 * GET /api/characters/:id
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어에서 조회
      console.log("[Character API] Looking up character by ID:", id);
      let character = getCharacterById(id);

      // ID로 못 찾으면 접근 코드로 시도
      if (!character) {
        console.log("[Character API] ID not found, trying access code:", id);
        character = getCharacterByAccessCode(id);
      }

      if (!character) {
        console.log("[Character API] Character not found for:", id);
        return NextResponse.json(
          { error: "캐릭터를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      console.log("[Character API] Found character:", character.persona?.name);
      return NextResponse.json(character);
    }

    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      // 접근 코드로 조회 시도
      if (error.code === "PGRST116") {
        const { data: codeData, error: codeError } = await supabase
          .from("characters")
          .select("*")
          .eq("access_code", id.toUpperCase())
          .eq("is_published", true)
          .single();

        if (codeError) {
          return NextResponse.json(
            { error: "캐릭터를 찾을 수 없습니다." },
            { status: 404 }
          );
        }

        return NextResponse.json(codeData);
      }

      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Character fetch error:", error);
    return NextResponse.json(
      { error: "캐릭터 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 캐릭터 수정 API
 * PATCH /api/characters/:id
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      const updated = updateCharacter(id, body);
      if (!updated) {
        return NextResponse.json(
          { error: "캐릭터를 찾을 수 없습니다." },
          { status: 404 }
        );
      }
      return NextResponse.json(updated);
    }

    const { data, error } = await supabase
      .from("characters")
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Character update error:", error);
    return NextResponse.json(
      { error: "캐릭터 수정 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 캐릭터 삭제 API
 * DELETE /api/characters/:id
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      const deleted = deleteCharacterFromStore(id);
      return NextResponse.json({ success: deleted });
    }

    const { error } = await supabase.from("characters").delete().eq("id", id);

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Character delete error:", error);
    return NextResponse.json(
      { error: "캐릭터 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
