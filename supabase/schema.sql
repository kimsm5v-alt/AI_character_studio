-- =============================================================================
-- 에듀크랙 (Edu-Crack) Supabase 스키마
-- AI 캐릭터 스튜디오 데이터베이스
-- =============================================================================

-- 교사 테이블
CREATE TABLE IF NOT EXISTS teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  school TEXT,
  grade TEXT,
  settings JSONB DEFAULT '{}'::jsonb
);

-- 캐릭터 테이블
CREATE TABLE IF NOT EXISTS characters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,

  -- 기본 정보
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- subject, sel, speech, booktalk, career, mate
  topic TEXT NOT NULL,

  -- AI 생성 콘텐츠
  persona JSONB NOT NULL,
  -- {
  --   name: string,
  --   role: string,
  --   personality: string,
  --   speech_style: string,
  --   background_story?: string
  -- }

  prologue JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- [{
  --   scene_number: 1 | 2 | 3,
  --   scene_type: "background" | "conflict" | "summon",
  --   text: string,
  --   visual_prompt: string,
  --   image_url?: string,
  --   text_position: "top" | "center" | "bottom",
  --   mood: "calm" | "tense" | "hopeful" | "mysterious"
  -- }]

  missions JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- [{
  --   step: 1 | 2 | 3,
  --   title: string,
  --   description: string,
  --   goal: string,
  --   completion_hint?: string
  -- }]

  first_greeting TEXT NOT NULL,

  -- 배포 설정
  is_published BOOLEAN DEFAULT FALSE,
  access_code TEXT UNIQUE, -- 6자리 접근 코드

  -- 캐릭터 설정
  settings JSONB DEFAULT '{}'::jsonb
  -- {
  --   temperature?: number,
  --   max_tokens?: number,
  --   show_mission_hints?: boolean,
  --   allow_skip_prologue?: boolean,
  --   custom_system_prompt?: string
  -- }
);

-- =============================================================================
-- 파티 룸 테이블 (파티챗/공동 미션용)
-- =============================================================================
CREATE TABLE IF NOT EXISTS party_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,

  -- 퀘스트 정보
  quest_title TEXT NOT NULL,
  quest_description TEXT,
  theme TEXT NOT NULL, -- 'SCIENCE' | 'ECONOMY' | 'HISTORY'
  learning_concepts TEXT[] DEFAULT ARRAY[]::TEXT[],

  -- AI 모더레이터 설정
  ai_moderator JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- {
  --   name: string,
  --   role: string,
  --   personality: string,
  --   speech_style: string
  -- }

  -- 방 상태
  status TEXT DEFAULT 'waiting', -- 'waiting' | 'active' | 'completed'
  access_code TEXT UNIQUE, -- 6자리 참여 코드
  max_participants INTEGER DEFAULT 30,

  -- 결과 통계
  stats JSONB DEFAULT '{}'::jsonb,
  -- {
  --   collaboration_score: number,
  --   mission_completion_rate: number,
  --   total_messages: number,
  --   average_participation_time: number
  -- }

  -- 게이미피케이션 데이터
  gamification JSONB DEFAULT '{}'::jsonb
  -- {
  --   carbon_reduced: number,
  --   group_progress: number,
  --   achievements: string[]
  -- }
);

-- =============================================================================
-- 학생 세션 테이블 (솔로챗/개인 학습용)
-- =============================================================================
CREATE TABLE IF NOT EXISTS student_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE NOT NULL,

  -- 학생 정보
  student_name TEXT NOT NULL,
  student_id TEXT, -- 선택적 학번/ID

  -- 미션 진행
  current_phase INTEGER DEFAULT 1,
  total_phases INTEGER DEFAULT 3,
  mission_progress INTEGER[] DEFAULT ARRAY[0, 0, 0],
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,

  -- AI 분석 결과
  achievement_grade TEXT, -- 'S' | 'A' | 'B' | 'C'
  has_misconception BOOLEAN DEFAULT FALSE,
  participation_time INTEGER DEFAULT 0, -- 분 단위

  -- AI 피드백
  ai_feedback JSONB DEFAULT '{}'::jsonb
  -- {
  --   summary: string,
  --   strengths: string[],
  --   improvements: string[],
  --   suggested_feedback: string
  -- }
);

-- =============================================================================
-- 파티 참가자 테이블
-- =============================================================================
CREATE TABLE IF NOT EXISTS party_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  room_id UUID REFERENCES party_rooms(id) ON DELETE CASCADE NOT NULL,

  -- 참가자 정보
  student_name TEXT NOT NULL,
  student_id TEXT,

  -- 참여 상태
  is_active BOOLEAN DEFAULT TRUE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  left_at TIMESTAMPTZ,

  -- 기여도 분석
  contribution_score INTEGER DEFAULT 0,
  message_count INTEGER DEFAULT 0,
  role_tag TEXT, -- '아이디어 뱅크', '논리왕', '분위기 메이커' 등
  highlights TEXT[] DEFAULT ARRAY[]::TEXT[],

  UNIQUE(room_id, student_name)
);

-- =============================================================================
-- 통합 채팅 메시지 테이블 (솔로챗 + 파티챗 공용)
-- =============================================================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- ⚡ 핵심: 두 가지 참조 중 하나만 사용
  session_id UUID REFERENCES student_sessions(id) ON DELETE CASCADE, -- 솔로챗용
  room_id UUID REFERENCES party_rooms(id) ON DELETE CASCADE,         -- 파티챗용

  -- 메시지 순서 (네트워크 지연으로 인한 순서 꼬임 방지)
  sequence SERIAL NOT NULL, -- 자동 증가

  -- 발신자 정보
  sender_type TEXT NOT NULL, -- 'student' | 'ai' | 'system'
  sender_name TEXT,          -- 학생 이름 또는 AI 캐릭터 이름
  sender_id TEXT,            -- 학생 ID (선택적)

  -- 메시지 내용
  content TEXT NOT NULL,

  -- AI 분석 메타데이터
  metadata JSONB DEFAULT '{}'::jsonb,
  -- {
  --   sentiment: 'positive' | 'neutral' | 'negative',
  --   analysis_tag: {
  --     type: 'understanding' | 'misconception' | 'breakthrough' | 'collaboration' | 'mediation',
  --     label: string
  --   },
  --   speaker_tag: string, -- '아이디어 뱅크', '논리왕' 등
  --   mission_contribution: number,
  --   keywords: string[]
  -- }

  -- 제약 조건: session_id 또는 room_id 중 하나는 반드시 있어야 함
  CONSTRAINT message_has_parent CHECK (
    (session_id IS NOT NULL AND room_id IS NULL) OR
    (session_id IS NULL AND room_id IS NOT NULL)
  )
);

-- 레거시 호환용 (기존 chat_sessions 유지)
CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE NOT NULL,

  -- 학생 정보
  student_name TEXT,

  -- 대화 내용 (레거시 - 새 구조에서는 chat_messages 사용)
  messages JSONB DEFAULT '[]'::jsonb,

  -- 미션 진행
  current_mission INTEGER DEFAULT 1,
  mission_progress INTEGER[] DEFAULT ARRAY[0, 0, 0],
  is_completed BOOLEAN DEFAULT FALSE
);

-- =============================================================================
-- 인덱스
-- =============================================================================

-- 캐릭터 인덱스
CREATE INDEX IF NOT EXISTS idx_characters_teacher ON characters(teacher_id);
CREATE INDEX IF NOT EXISTS idx_characters_access_code ON characters(access_code);
CREATE INDEX IF NOT EXISTS idx_characters_category ON characters(category);
CREATE INDEX IF NOT EXISTS idx_characters_published ON characters(is_published);

-- 레거시 chat_sessions 인덱스
CREATE INDEX IF NOT EXISTS idx_chat_sessions_character ON chat_sessions(character_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_created ON chat_sessions(created_at);

-- 파티 룸 인덱스
CREATE INDEX IF NOT EXISTS idx_party_rooms_teacher ON party_rooms(teacher_id);
CREATE INDEX IF NOT EXISTS idx_party_rooms_access_code ON party_rooms(access_code);
CREATE INDEX IF NOT EXISTS idx_party_rooms_status ON party_rooms(status);
CREATE INDEX IF NOT EXISTS idx_party_rooms_created ON party_rooms(created_at);

-- 학생 세션 인덱스
CREATE INDEX IF NOT EXISTS idx_student_sessions_character ON student_sessions(character_id);
CREATE INDEX IF NOT EXISTS idx_student_sessions_created ON student_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_student_sessions_student ON student_sessions(student_name);

-- 파티 참가자 인덱스
CREATE INDEX IF NOT EXISTS idx_party_participants_room ON party_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_party_participants_student ON party_participants(student_name);

-- ⚡ 채팅 메시지 인덱스 (성능 최적화 핵심)
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sequence ON chat_messages(sequence);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_type ON chat_messages(sender_type);
-- 복합 인덱스: 파티챗 대화 조회 최적화
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_sequence ON chat_messages(room_id, sequence ASC);
-- 복합 인덱스: 솔로챗 대화 조회 최적화
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_sequence ON chat_messages(session_id, sequence ASC);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 교사: 자신의 데이터만 접근
CREATE POLICY "Teachers can view own data" ON teachers
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Teachers can update own data" ON teachers
  FOR UPDATE USING (auth.uid() = id);

-- 캐릭터: 교사는 자신의 캐릭터, 학생은 배포된 캐릭터 접근
CREATE POLICY "Teachers can manage own characters" ON characters
  FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Anyone can view published characters" ON characters
  FOR SELECT USING (is_published = TRUE);

-- 채팅 세션 (레거시): 누구나 생성 가능
CREATE POLICY "Anyone can create chat sessions" ON chat_sessions
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Anyone can view and update own sessions" ON chat_sessions
  FOR ALL USING (TRUE);

-- 파티 룸: 교사는 자신의 방 관리, 학생은 활성 방 접근
CREATE POLICY "Teachers can manage own party rooms" ON party_rooms
  FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Anyone can view active party rooms" ON party_rooms
  FOR SELECT USING (status IN ('waiting', 'active'));

-- 학생 세션: 누구나 생성 및 자신의 세션 접근
CREATE POLICY "Anyone can manage student sessions" ON student_sessions
  FOR ALL USING (TRUE);

-- 파티 참가자: 누구나 참여 가능
CREATE POLICY "Anyone can manage party participants" ON party_participants
  FOR ALL USING (TRUE);

-- 채팅 메시지: 누구나 생성 및 조회
CREATE POLICY "Anyone can manage chat messages" ON chat_messages
  FOR ALL USING (TRUE);

-- =============================================================================
-- 함수 및 트리거
-- =============================================================================

-- updated_at 자동 업데이트
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER characters_updated_at
  BEFORE UPDATE ON characters
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER chat_sessions_updated_at
  BEFORE UPDATE ON chat_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER party_rooms_updated_at
  BEFORE UPDATE ON party_rooms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER student_sessions_updated_at
  BEFORE UPDATE ON student_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 헬퍼 함수: 파티챗 대화 조회 (sequence 기준 정렬)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_party_messages(p_room_id UUID)
RETURNS TABLE (
  id UUID,
  sequence INTEGER,
  sender_type TEXT,
  sender_name TEXT,
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cm.id,
    cm.sequence,
    cm.sender_type,
    cm.sender_name,
    cm.content,
    cm.metadata,
    cm.created_at
  FROM chat_messages cm
  WHERE cm.room_id = p_room_id
  ORDER BY cm.sequence ASC;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 헬퍼 함수: 솔로챗 대화 조회 (sequence 기준 정렬)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_session_messages(p_session_id UUID)
RETURNS TABLE (
  id UUID,
  sequence INTEGER,
  sender_type TEXT,
  sender_name TEXT,
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cm.id,
    cm.sequence,
    cm.sender_type,
    cm.sender_name,
    cm.content,
    cm.metadata,
    cm.created_at
  FROM chat_messages cm
  WHERE cm.session_id = p_session_id
  ORDER BY cm.sequence ASC;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 헬퍼 함수: 특정 학생의 파티챗 대화만 조회
-- =============================================================================
CREATE OR REPLACE FUNCTION get_student_party_messages(p_room_id UUID, p_student_name TEXT)
RETURNS TABLE (
  id UUID,
  sequence INTEGER,
  sender_type TEXT,
  sender_name TEXT,
  content TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cm.id,
    cm.sequence,
    cm.sender_type,
    cm.sender_name,
    cm.content,
    cm.metadata,
    cm.created_at
  FROM chat_messages cm
  WHERE cm.room_id = p_room_id
    AND (
      cm.sender_type IN ('ai', 'system') OR
      (cm.sender_type = 'student' AND cm.sender_name = p_student_name)
    )
  ORDER BY cm.sequence ASC;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 샘플 데이터 (테스트용)
-- =============================================================================

-- 테스트 캐릭터 삽입 (선택적)
-- INSERT INTO characters (name, category, topic, persona, prologue, missions, first_greeting, is_published, access_code)
-- VALUES (
--   '세종대왕',
--   'subject',
--   '한글 창제',
--   '{"name": "세종대왕", "role": "조선의 위대한 왕", "personality": "따뜻하고 지혜로운", "speech_style": "고풍스러운 존댓말"}'::jsonb,
--   '[]'::jsonb,
--   '[{"step": 1, "title": "첫 만남", "description": "세종대왕과 인사", "goal": "목표 확인"}]'::jsonb,
--   '반갑구나, 먼 훗날에서 온 그대여.',
--   TRUE,
--   'SEJONG'
-- );
