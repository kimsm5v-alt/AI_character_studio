/**
 * 인메모리 캐릭터 스토어
 * Supabase 없이도 캐릭터를 임시 저장할 수 있게 함
 * 주의: 서버 재시작 시 데이터가 사라짐
 */

export interface StoredCharacter {
  id: string;
  created_at: string;
  updated_at: string;
  teacher_id: string | null;
  name: string;
  category: string;
  topic: string;
  persona: {
    name: string;
    role: string;
    personality: string;
    speech_style?: string;
    speechStyle?: string;
  };
  prologue: {
    scene_number: number;
    text: string;
    visual_prompt: string;
    scene_type?: string;
    text_position?: string;
    mood?: string;
  }[];
  missions: {
    step: number;
    title: string;
    description: string;
    goal: string;
  }[];
  first_greeting: string;
  is_published: boolean;
  access_code: string | null;
  settings: Record<string, unknown>;
}

// globalThis를 사용하여 HMR에서도 스토어 유지
const globalForStore = globalThis as unknown as {
  characterStore: Map<string, StoredCharacter> | undefined;
  accessCodeIndex: Map<string, string> | undefined;
};

// 인메모리 스토어 (globalThis로 유지)
const characterStore = globalForStore.characterStore ?? new Map<string, StoredCharacter>();
const accessCodeIndex = globalForStore.accessCodeIndex ?? new Map<string, string>(); // accessCode -> characterId

if (process.env.NODE_ENV !== "production") {
  globalForStore.characterStore = characterStore;
  globalForStore.accessCodeIndex = accessCodeIndex;
}

/**
 * 캐릭터 저장
 */
export function saveCharacter(character: StoredCharacter): StoredCharacter {
  characterStore.set(character.id, character);
  if (character.access_code) {
    accessCodeIndex.set(character.access_code, character.id);
  }
  return character;
}

/**
 * ID로 캐릭터 조회
 */
export function getCharacterById(id: string): StoredCharacter | undefined {
  return characterStore.get(id);
}

/**
 * 접근 코드로 캐릭터 조회
 */
export function getCharacterByAccessCode(accessCode: string): StoredCharacter | undefined {
  console.log("[Store] Looking up access code:", accessCode.toUpperCase());
  console.log("[Store] Access code index:", Array.from(accessCodeIndex.entries()));
  const characterId = accessCodeIndex.get(accessCode.toUpperCase());
  console.log("[Store] Found character ID:", characterId);
  if (characterId) {
    const char = characterStore.get(characterId);
    console.log("[Store] Character found:", char?.persona?.name, "is_published:", char?.is_published);
    if (char && char.is_published) {
      return char;
    }
  }
  return undefined;
}

/**
 * 캐릭터 업데이트
 */
export function updateCharacter(id: string, updates: Partial<StoredCharacter>): StoredCharacter | undefined {
  console.log("[Store] Updating character:", id, "with:", updates);
  const existing = characterStore.get(id);
  if (!existing) {
    console.log("[Store] Character not found for update:", id);
    return undefined;
  }

  // 기존 접근 코드 제거
  if (existing.access_code) {
    accessCodeIndex.delete(existing.access_code);
  }

  const updated = { ...existing, ...updates, updated_at: new Date().toISOString() };
  characterStore.set(id, updated);

  // 새 접근 코드 등록
  if (updated.access_code) {
    console.log("[Store] Registering access code:", updated.access_code, "->", id);
    accessCodeIndex.set(updated.access_code, id);
  }

  console.log("[Store] Character updated successfully. is_published:", updated.is_published);
  return updated;
}

/**
 * 캐릭터 삭제
 */
export function deleteCharacter(id: string): boolean {
  const existing = characterStore.get(id);
  if (!existing) return false;

  if (existing.access_code) {
    accessCodeIndex.delete(existing.access_code);
  }
  characterStore.delete(id);
  return true;
}

/**
 * 모든 캐릭터 조회
 */
export function getAllCharacters(): StoredCharacter[] {
  return Array.from(characterStore.values());
}

/**
 * 교사별 캐릭터 조회
 */
export function getCharactersByTeacher(teacherId: string): StoredCharacter[] {
  return Array.from(characterStore.values()).filter(c => c.teacher_id === teacherId);
}
