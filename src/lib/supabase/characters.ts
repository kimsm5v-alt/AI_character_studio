/**
 * 캐릭터 CRUD 함수들
 */

import { supabase, createServerClient } from "./client";
import type {
  Character,
  CharacterInsert,
  CharacterUpdate,
  CharacterPersona,
  PrologueScene,
  Mission,
} from "./types";

/**
 * 새 캐릭터 생성
 */
export async function createCharacter(
  data: CharacterInsert
): Promise<{ data: Character | null; error: Error | null }> {
  try {
    const { data: character, error } = await supabase
      .from("characters")
      .insert(data)
      .select()
      .single();

    if (error) throw error;
    return { data: character, error: null };
  } catch (error) {
    console.error("Error creating character:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 캐릭터 조회 (ID)
 */
export async function getCharacterById(
  id: string
): Promise<{ data: Character | null; error: Error | null }> {
  try {
    const { data: character, error } = await supabase
      .from("characters")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return { data: character, error: null };
  } catch (error) {
    console.error("Error fetching character:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 캐릭터 조회 (접근 코드)
 */
export async function getCharacterByAccessCode(
  accessCode: string
): Promise<{ data: Character | null; error: Error | null }> {
  try {
    const { data: character, error } = await supabase
      .from("characters")
      .select("*")
      .eq("access_code", accessCode)
      .eq("is_published", true)
      .single();

    if (error) throw error;
    return { data: character, error: null };
  } catch (error) {
    console.error("Error fetching character by access code:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 교사의 캐릭터 목록 조회
 */
export async function getCharactersByTeacher(
  teacherId: string
): Promise<{ data: Character[] | null; error: Error | null }> {
  try {
    const { data: characters, error } = await supabase
      .from("characters")
      .select("*")
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { data: characters, error: null };
  } catch (error) {
    console.error("Error fetching characters:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 캐릭터 업데이트
 */
export async function updateCharacter(
  id: string,
  data: CharacterUpdate
): Promise<{ data: Character | null; error: Error | null }> {
  try {
    const { data: character, error } = await supabase
      .from("characters")
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return { data: character, error: null };
  } catch (error) {
    console.error("Error updating character:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 캐릭터 삭제
 */
export async function deleteCharacter(
  id: string
): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase.from("characters").delete().eq("id", id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error("Error deleting character:", error);
    return { error: error as Error };
  }
}

/**
 * 캐릭터 배포 (접근 코드 생성)
 */
export async function publishCharacter(
  id: string
): Promise<{ data: { accessCode: string } | null; error: Error | null }> {
  try {
    // 6자리 접근 코드 생성
    const accessCode = generateAccessCode();

    const { data: character, error } = await supabase
      .from("characters")
      .update({
        is_published: true,
        access_code: accessCode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return { data: { accessCode }, error: null };
  } catch (error) {
    console.error("Error publishing character:", error);
    return { data: null, error: error as Error };
  }
}

/**
 * 캐릭터 배포 취소
 */
export async function unpublishCharacter(
  id: string
): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase
      .from("characters")
      .update({
        is_published: false,
        access_code: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error("Error unpublishing character:", error);
    return { error: error as Error };
  }
}

/**
 * 6자리 접근 코드 생성
 */
function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 혼동 가능한 문자 제외
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * 빌더 폼 데이터를 DB 형식으로 변환
 */
export function transformBuilderToCharacter(
  builderData: {
    category: string;
    topic: string;
    persona: {
      name: string;
      role: string;
      personality: string;
      speechStyle: string;
    };
    webtoonScenes?: {
      scene_number: number;
      text: string;
      visual_prompt: string;
    }[];
    missions: {
      step: number;
      title: string;
      description: string;
      goal: string;
    }[];
    firstGreeting?: string;
  },
  teacherId?: string
): CharacterInsert {
  const persona: CharacterPersona = {
    name: builderData.persona.name,
    role: builderData.persona.role,
    personality: builderData.persona.personality,
    speech_style: builderData.persona.speechStyle,
  };

  const prologue: PrologueScene[] = (builderData.webtoonScenes || []).map(
    (scene) => ({
      scene_number: scene.scene_number as 1 | 2 | 3,
      scene_type:
        scene.scene_number === 1
          ? "background"
          : scene.scene_number === 2
          ? "conflict"
          : "summon",
      text: scene.text,
      visual_prompt: scene.visual_prompt,
      text_position: "bottom" as const,
      mood: "mysterious" as const,
    })
  );

  const missions: Mission[] = builderData.missions.map((mission) => ({
    step: mission.step as 1 | 2 | 3,
    title: mission.title,
    description: mission.description,
    goal: mission.goal,
  }));

  return {
    teacher_id: teacherId || null,
    name: builderData.persona.name,
    category: builderData.category,
    topic: builderData.topic,
    persona,
    prologue,
    missions,
    first_greeting:
      builderData.firstGreeting ||
      `안녕하세요! 저는 ${builderData.persona.name}입니다.`,
    is_published: false,
    settings: {},
  };
}
