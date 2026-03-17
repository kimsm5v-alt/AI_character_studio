/**
 * 파티챗 인메모리 스토어
 * Supabase 없이도 파티챗 기능 테스트 가능
 */

import type {
  PartyRoom,
  PartyMessage,
  PartyStats,
  PartyParticipant,
  PartyTheme,
  RoomStatus,
  AIModerator,
  TeamMission,
  PartyWebtoonScene,
} from "./types";

// globalThis를 사용하여 HMR에서도 스토어 유지
const globalForPartyStore = globalThis as unknown as {
  partyRooms: Map<string, PartyRoom> | undefined;
  partyMessages: Map<string, PartyMessage[]> | undefined;
  partyStats: Map<string, PartyStats> | undefined;
  partyParticipants: Map<string, PartyParticipant[]> | undefined;
  partyAccessCodes: Map<string, string> | undefined;
};

// 인메모리 스토어
const partyRooms = globalForPartyStore.partyRooms ?? new Map<string, PartyRoom>();
const partyMessages = globalForPartyStore.partyMessages ?? new Map<string, PartyMessage[]>();
const partyStats = globalForPartyStore.partyStats ?? new Map<string, PartyStats>();
const partyParticipants = globalForPartyStore.partyParticipants ?? new Map<string, PartyParticipant[]>();
const partyAccessCodes = globalForPartyStore.partyAccessCodes ?? new Map<string, string>();

if (process.env.NODE_ENV !== "production") {
  globalForPartyStore.partyRooms = partyRooms;
  globalForPartyStore.partyMessages = partyMessages;
  globalForPartyStore.partyStats = partyStats;
  globalForPartyStore.partyParticipants = partyParticipants;
  globalForPartyStore.partyAccessCodes = partyAccessCodes;
}

/**
 * 6자리 접근 코드 생성
 */
function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * 고유 ID 생성
 */
function generateId(): string {
  return "party-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
}

// ==================== Room 관련 ====================

// AI 생성 콘텐츠 옵션 인터페이스
export interface CreatePartyRoomOptions {
  teacherId?: string;
  questDescription?: string;
  aiModerator?: AIModerator;
  teamMissions?: TeamMission[];
  firstGreeting?: string;
  webtoonScenes?: PartyWebtoonScene[];
}

/**
 * 파티 방 생성
 */
export function createPartyRoom(
  title: string,
  templateType: PartyTheme,
  teacherIdOrOptions?: string | CreatePartyRoomOptions
): PartyRoom {
  const id = generateId();
  const accessCode = generateAccessCode();

  // 옵션 처리 (하위 호환성 유지)
  const options: CreatePartyRoomOptions = typeof teacherIdOrOptions === "string"
    ? { teacherId: teacherIdOrOptions }
    : teacherIdOrOptions || {};

  const room: PartyRoom = {
    id,
    title,
    template_type: templateType,
    status: "READY",
    access_code: accessCode,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    teacher_id: options.teacherId || null,
    settings: {
      maxParticipants: 30,
      aiAutoIntervene: true,
    },
    // AI 생성 콘텐츠
    quest_description: options.questDescription,
    ai_moderator: options.aiModerator,
    team_missions: options.teamMissions,
    first_greeting: options.firstGreeting,
    webtoon_scenes: options.webtoonScenes,
  };

  partyRooms.set(id, room);
  partyAccessCodes.set(accessCode, id);
  partyMessages.set(id, []);
  partyParticipants.set(id, []);

  // 초기 통계 설정
  const initialStats: PartyStats = {
    room_id: id,
    current_progress: 0,
  };

  if (templateType === "SCIENCE") {
    initialStats.solved_clues = 0;
    initialStats.total_clues = 5;
  } else if (templateType === "ECONOMY") {
    initialStats.total_budget = 1000000;
    initialStats.current_balance = 1000000;
    initialStats.profit_rate = 0;
  } else if (templateType === "HISTORY") {
    initialStats.restored_sentences = 0;
    initialStats.total_sentences = 5;
  }

  partyStats.set(id, initialStats);

  console.log("[PartyStore] Room created:", id, "with access code:", accessCode);
  return room;
}

/**
 * ID로 방 조회
 */
export function getPartyRoomById(id: string): PartyRoom | undefined {
  return partyRooms.get(id);
}

/**
 * 접근 코드로 방 조회
 */
export function getPartyRoomByAccessCode(accessCode: string): PartyRoom | undefined {
  const roomId = partyAccessCodes.get(accessCode.toUpperCase());
  if (roomId) {
    return partyRooms.get(roomId);
  }
  return undefined;
}

/**
 * 방 상태 업데이트
 */
export function updateRoomStatus(roomId: string, status: RoomStatus): PartyRoom | undefined {
  const room = partyRooms.get(roomId);
  if (!room) return undefined;

  room.status = status;
  room.updated_at = new Date().toISOString();
  partyRooms.set(roomId, room);

  return room;
}

/**
 * 모든 방 조회
 */
export function getAllPartyRooms(): PartyRoom[] {
  return Array.from(partyRooms.values());
}

/**
 * 교사별 방 조회
 */
export function getPartyRoomsByTeacher(teacherId: string): PartyRoom[] {
  return Array.from(partyRooms.values()).filter((r) => r.teacher_id === teacherId);
}

/**
 * 방 삭제
 */
export function deletePartyRoom(roomId: string): boolean {
  const room = partyRooms.get(roomId);
  if (!room) return false;

  partyAccessCodes.delete(room.access_code);
  partyRooms.delete(roomId);
  partyMessages.delete(roomId);
  partyStats.delete(roomId);
  partyParticipants.delete(roomId);

  return true;
}

// ==================== Message 관련 ====================

/**
 * 메시지 추가
 */
export function addPartyMessage(
  roomId: string,
  senderId: string,
  senderName: string,
  content: string,
  type: "USER" | "AI" | "SYSTEM",
  metadata?: Record<string, unknown>
): PartyMessage | undefined {
  const messages = partyMessages.get(roomId);
  if (!messages) return undefined;

  const message: PartyMessage = {
    id: "msg-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
    room_id: roomId,
    sender_id: senderId,
    sender_name: senderName,
    content,
    type,
    created_at: new Date().toISOString(),
    metadata,
  };

  messages.push(message);
  partyMessages.set(roomId, messages);

  return message;
}

/**
 * 방의 모든 메시지 조회
 */
export function getPartyMessages(roomId: string): PartyMessage[] {
  return partyMessages.get(roomId) || [];
}

// ==================== Stats 관련 ====================

/**
 * 통계 조회
 */
export function getPartyStats(roomId: string): PartyStats | undefined {
  return partyStats.get(roomId);
}

/**
 * 통계 업데이트
 */
export function updatePartyStats(
  roomId: string,
  updates: Partial<PartyStats>
): PartyStats | undefined {
  const stats = partyStats.get(roomId);
  if (!stats) return undefined;

  const updated = { ...stats, ...updates };
  partyStats.set(roomId, updated);

  return updated;
}

// ==================== Participant 관련 ====================

/**
 * 참가자 추가
 */
export function addParticipant(
  roomId: string,
  name: string,
  assignedData?: { clues?: string[]; budget?: number; fragments?: string[] }
): PartyParticipant | undefined {
  const participants = partyParticipants.get(roomId);
  if (!participants) return undefined;

  const participant: PartyParticipant = {
    id: "user-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
    room_id: roomId,
    name,
    joined_at: new Date().toISOString(),
    is_online: true,
    assigned_clues: assignedData?.clues,
    personal_budget: assignedData?.budget,
    assigned_fragments: assignedData?.fragments,
  };

  participants.push(participant);
  partyParticipants.set(roomId, participants);

  return participant;
}

/**
 * 방의 참가자 목록 조회
 */
export function getParticipants(roomId: string): PartyParticipant[] {
  return partyParticipants.get(roomId) || [];
}

/**
 * 참가자 온라인 상태 업데이트
 */
export function updateParticipantStatus(
  roomId: string,
  participantId: string,
  isOnline: boolean
): void {
  const participants = partyParticipants.get(roomId);
  if (!participants) return;

  const index = participants.findIndex((p) => p.id === participantId);
  if (index !== -1) {
    participants[index].is_online = isOnline;
    partyParticipants.set(roomId, participants);
  }
}
