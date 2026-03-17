-- =============================================================================
-- 마이그레이션: 파티챗 테이블 추가
-- 날짜: 2025-03-17
-- 설명: 파티 룸, 학생 세션, 파티 참가자, 통합 채팅 메시지 테이블 추가
-- =============================================================================

-- =============================================================================
-- 1. 파티 룸 테이블 (파티챗/공동 미션용)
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

  -- 방 상태
  status TEXT DEFAULT 'waiting', -- 'waiting' | 'active' | 'completed'
  access_code TEXT UNIQUE,
  max_participants INTEGER DEFAULT 30,

  -- 결과 통계
  stats JSONB DEFAULT '{}'::jsonb,

  -- 게이미피케이션 데이터
  gamification JSONB DEFAULT '{}'::jsonb
);

-- =============================================================================
-- 2. 학생 세션 테이블 (솔로챗/개인 학습용)
-- =============================================================================
CREATE TABLE IF NOT EXISTS student_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE NOT NULL,

  -- 학생 정보
  student_name TEXT NOT NULL,
  student_id TEXT,

  -- 미션 진행
  current_phase INTEGER DEFAULT 1,
  total_phases INTEGER DEFAULT 3,
  mission_progress INTEGER[] DEFAULT ARRAY[0, 0, 0],
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,

  -- AI 분석 결과
  achievement_grade TEXT,
  has_misconception BOOLEAN DEFAULT FALSE,
  participation_time INTEGER DEFAULT 0,

  -- AI 피드백
  ai_feedback JSONB DEFAULT '{}'::jsonb
);

-- =============================================================================
-- 3. 파티 참가자 테이블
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
  role_tag TEXT,
  highlights TEXT[] DEFAULT ARRAY[]::TEXT[],

  UNIQUE(room_id, student_name)
);

-- =============================================================================
-- 4. 통합 채팅 메시지 테이블 (솔로챗 + 파티챗 공용)
-- =============================================================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- 두 가지 참조 중 하나만 사용
  session_id UUID REFERENCES student_sessions(id) ON DELETE CASCADE,
  room_id UUID REFERENCES party_rooms(id) ON DELETE CASCADE,

  -- 메시지 순서 (네트워크 지연 대비)
  sequence SERIAL NOT NULL,

  -- 발신자 정보
  sender_type TEXT NOT NULL,
  sender_name TEXT,
  sender_id TEXT,

  -- 메시지 내용
  content TEXT NOT NULL,

  -- AI 분석 메타데이터
  metadata JSONB DEFAULT '{}'::jsonb,

  -- 제약 조건
  CONSTRAINT message_has_parent CHECK (
    (session_id IS NOT NULL AND room_id IS NULL) OR
    (session_id IS NULL AND room_id IS NOT NULL)
  )
);

-- =============================================================================
-- 5. 인덱스
-- =============================================================================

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

-- 채팅 메시지 인덱스 (성능 최적화 핵심)
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sequence ON chat_messages(sequence);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_type ON chat_messages(sender_type);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_sequence ON chat_messages(room_id, sequence ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_sequence ON chat_messages(session_id, sequence ASC);

-- =============================================================================
-- 6. RLS (Row Level Security)
-- =============================================================================

ALTER TABLE party_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 파티 룸 정책
CREATE POLICY "Teachers can manage own party rooms" ON party_rooms
  FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Anyone can view active party rooms" ON party_rooms
  FOR SELECT USING (status IN ('waiting', 'active'));

-- 학생 세션 정책
CREATE POLICY "Anyone can manage student sessions" ON student_sessions
  FOR ALL USING (TRUE);

-- 파티 참가자 정책
CREATE POLICY "Anyone can manage party participants" ON party_participants
  FOR ALL USING (TRUE);

-- 채팅 메시지 정책
CREATE POLICY "Anyone can manage chat messages" ON chat_messages
  FOR ALL USING (TRUE);

-- =============================================================================
-- 7. 트리거
-- =============================================================================

CREATE TRIGGER party_rooms_updated_at
  BEFORE UPDATE ON party_rooms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER student_sessions_updated_at
  BEFORE UPDATE ON student_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 8. 헬퍼 함수
-- =============================================================================

-- 파티챗 대화 조회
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

-- 솔로챗 대화 조회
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

-- 특정 학생의 파티챗 대화만 조회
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
