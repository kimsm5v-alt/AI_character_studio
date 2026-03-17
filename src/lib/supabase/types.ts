/**
 * Supabase Database Types
 * 에듀크랙 AI 캐릭터 스튜디오용 데이터베이스 스키마
 */

export interface Database {
  public: {
    Tables: {
      characters: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          teacher_id: string | null;
          name: string;
          category: string;
          topic: string;
          persona: CharacterPersona;
          prologue: PrologueScene[];
          missions: Mission[];
          first_greeting: string;
          is_published: boolean;
          access_code: string | null;
          settings: CharacterSettings;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          teacher_id?: string | null;
          name: string;
          category: string;
          topic: string;
          persona: CharacterPersona;
          prologue: PrologueScene[];
          missions: Mission[];
          first_greeting: string;
          is_published?: boolean;
          access_code?: string | null;
          settings?: CharacterSettings;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          teacher_id?: string | null;
          name?: string;
          category?: string;
          topic?: string;
          persona?: CharacterPersona;
          prologue?: PrologueScene[];
          missions?: Mission[];
          first_greeting?: string;
          is_published?: boolean;
          access_code?: string | null;
          settings?: CharacterSettings;
        };
      };
      chat_sessions: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          character_id: string;
          student_name: string | null;
          messages: ChatMessage[];
          current_mission: number;
          mission_progress: number[];
          is_completed: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          character_id: string;
          student_name?: string | null;
          messages?: ChatMessage[];
          current_mission?: number;
          mission_progress?: number[];
          is_completed?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          character_id?: string;
          student_name?: string | null;
          messages?: ChatMessage[];
          current_mission?: number;
          mission_progress?: number[];
          is_completed?: boolean;
        };
      };
      teachers: {
        Row: {
          id: string;
          created_at: string;
          email: string;
          name: string;
          school: string | null;
          grade: string | null;
          settings: TeacherSettings;
        };
        Insert: {
          id?: string;
          created_at?: string;
          email: string;
          name: string;
          school?: string | null;
          grade?: string | null;
          settings?: TeacherSettings;
        };
        Update: {
          id?: string;
          created_at?: string;
          email?: string;
          name?: string;
          school?: string | null;
          grade?: string | null;
          settings?: TeacherSettings;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}

// 캐릭터 페르소나
export interface CharacterPersona {
  name: string;
  role: string;
  personality: string;
  speech_style: string;
  background_story?: string;
}

// 프롤로그 장면
export interface PrologueScene {
  scene_number: 1 | 2 | 3;
  scene_type: "background" | "conflict" | "summon";
  text: string;
  visual_prompt: string;
  image_url?: string; // 생성된 이미지 URL
  text_position: "top" | "center" | "bottom";
  mood: "calm" | "tense" | "hopeful" | "mysterious";
}

// 학습 미션
export interface Mission {
  step: 1 | 2 | 3;
  title: string;
  description: string;
  goal: string;
  completion_hint?: string;
}

// 채팅 메시지
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

// 캐릭터 설정
export interface CharacterSettings {
  temperature?: number;
  max_tokens?: number;
  show_mission_hints?: boolean;
  allow_skip_prologue?: boolean;
  custom_system_prompt?: string;
}

// 교사 설정
export interface TeacherSettings {
  default_category?: string;
  notification_email?: boolean;
  theme?: "light" | "dark" | "system";
}

// 헬퍼 타입
export type Character = Database["public"]["Tables"]["characters"]["Row"];
export type CharacterInsert = Database["public"]["Tables"]["characters"]["Insert"];
export type CharacterUpdate = Database["public"]["Tables"]["characters"]["Update"];

export type ChatSession = Database["public"]["Tables"]["chat_sessions"]["Row"];
export type ChatSessionInsert = Database["public"]["Tables"]["chat_sessions"]["Insert"];
export type ChatSessionUpdate = Database["public"]["Tables"]["chat_sessions"]["Update"];

export type Teacher = Database["public"]["Tables"]["teachers"]["Row"];
export type TeacherInsert = Database["public"]["Tables"]["teachers"]["Insert"];
export type TeacherUpdate = Database["public"]["Tables"]["teachers"]["Update"];
