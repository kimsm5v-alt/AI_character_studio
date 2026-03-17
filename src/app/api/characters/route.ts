import { NextRequest, NextResponse } from "next/server";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { transformBuilderToCharacter } from "@/lib/supabase/characters";
import { saveCharacter, getAllCharacters, getCharactersByTeacher, type StoredCharacter } from "@/lib/store";

/**
 * 캐릭터 생성 API
 * POST /api/characters
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { category, topic, persona, webtoonScenes, missions, firstGreeting, teacherId } = body;

    // 유효성 검사
    if (!category || !persona?.name) {
      return NextResponse.json(
        { error: "필수 필드가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 빌더 데이터를 DB 형식으로 변환
    const characterData = transformBuilderToCharacter(
      { category, topic, persona, webtoonScenes, missions, firstGreeting },
      teacherId
    );

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어에 저장
      const mockId = "char-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
      const storedChar: StoredCharacter = {
        id: mockId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        teacher_id: teacherId || null,
        name: characterData.name,
        category: characterData.category,
        topic: characterData.topic,
        persona: characterData.persona as StoredCharacter["persona"],
        prologue: (characterData.prologue || []).map(p => ({
          scene_number: p.scene_number,
          text: p.text,
          visual_prompt: p.visual_prompt,
          scene_type: p.scene_type,
          text_position: p.text_position,
          mood: p.mood,
        })),
        missions: (characterData.missions || []).map(m => ({
          step: m.step,
          title: m.title,
          description: m.description,
          goal: m.goal,
        })),
        first_greeting: characterData.first_greeting,
        is_published: false,
        access_code: null,
        settings: {},
      };

      saveCharacter(storedChar);
      console.log("Character saved to memory store:", mockId);

      return NextResponse.json(storedChar);
    }

    // Supabase에 저장
    const { data, error } = await supabase
      .from("characters")
      .insert(characterData)
      .select()
      .single();

    if (error) {
      console.error("Supabase error:", error);
      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Character creation error:", error);
    return NextResponse.json(
      { error: "캐릭터 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 캐릭터 목록 조회 API
 * GET /api/characters
 * Query params: teacherId
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get("teacherId");

    // Supabase 설정 확인
    if (!isSupabaseConfigured()) {
      // 인메모리 스토어에서 조회
      const characters = teacherId
        ? getCharactersByTeacher(teacherId)
        : getAllCharacters();
      return NextResponse.json(characters);
    }

    let query = supabase.from("characters").select("*");

    if (teacherId) {
      query = query.eq("teacher_id", teacherId);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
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
