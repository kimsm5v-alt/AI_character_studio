"use client";

import { useState, useEffect, useCallback, use, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ThemeWrapper,
  ThemeBackground,
  PartyHeader,
  PartyChatArea,
  PartyInput,
} from "@/components/party";
import type { PartyRoom, PartyMessage, PartyStats, PartyParticipant } from "@/lib/party/types";
import { THEME_CONFIGS, THEME_SCENARIOS } from "@/lib/party/types";

export default function PartyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);

  // 상태
  const [room, setRoom] = useState<PartyRoom | null>(null);
  const [messages, setMessages] = useState<PartyMessage[]>([]);
  const [stats, setStats] = useState<PartyStats | null>(null);
  const [participants, setParticipants] = useState<PartyParticipant[]>([]);
  const [currentUser, setCurrentUser] = useState<PartyParticipant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [userName, setUserName] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [startTime] = useState(Date.now());
  const lastMessageCountRef = useRef(0);

  // 방 정보 로드
  const loadRoom = useCallback(async () => {
    try {
      const response = await fetch(`/api/party/rooms/${code}`);
      if (!response.ok) {
        throw new Error("파티를 찾을 수 없습니다");
      }
      const data = await response.json();
      setRoom(data);

      if (data.status === "READY") {
        setError("아직 시작되지 않은 파티입니다. 선생님이 시작할 때까지 기다려주세요.");
      } else if (data.status === "END") {
        setError("이미 종료된 파티입니다.");
      }
    } catch (err) {
      setError("파티를 찾을 수 없습니다");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [code]);

  // 데이터 폴링
  const pollData = useCallback(async () => {
    if (!room || !currentUser) return;

    try {
      const [messagesRes, statsRes, participantsRes] = await Promise.all([
        fetch(`/api/party/rooms/${room.id}/messages`),
        fetch(`/api/party/rooms/${room.id}/stats`),
        fetch(`/api/party/rooms/${room.id}/participants`),
      ]);

      if (messagesRes.ok) {
        const newMessages = await messagesRes.json();

        // 새 AI 메시지가 있으면 타이핑 애니메이션
        if (newMessages.length > lastMessageCountRef.current) {
          const newOnes = newMessages.slice(lastMessageCountRef.current);
          const hasAiMessage = newOnes.some((m: PartyMessage) => m.type === "AI");
          if (hasAiMessage) {
            setIsAiTyping(true);
            setTimeout(() => setIsAiTyping(false), 500);
          }
        }
        lastMessageCountRef.current = newMessages.length;
        setMessages(newMessages);
      }
      if (statsRes.ok) setStats(await statsRes.json());
      if (participantsRes.ok) setParticipants(await participantsRes.json());
    } catch (error) {
      console.error("Poll error:", error);
    }
  }, [room, currentUser]);

  // 초기 로드
  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  // 폴링 시작
  useEffect(() => {
    if (!room || !currentUser) return;

    pollData();
    const interval = setInterval(pollData, 1500);
    return () => clearInterval(interval);
  }, [room, currentUser, pollData]);

  // 저장된 유저 확인
  useEffect(() => {
    const savedUser = sessionStorage.getItem(`party-user-${code}`);
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    } else if (room && room.status === "PROGRESS") {
      setShowJoinModal(true);
    }
  }, [room, code]);

  // 참가하기
  const handleJoin = async () => {
    if (!userName.trim() || !room) return;

    setIsJoining(true);
    try {
      const response = await fetch(`/api/party/rooms/${room.id}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: userName }),
      });

      if (response.ok) {
        const participant = await response.json();
        setCurrentUser(participant);
        sessionStorage.setItem(`party-user-${code}`, JSON.stringify(participant));
        setShowJoinModal(false);

        // 시스템 메시지 추가
        await fetch(`/api/party/rooms/${room.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sender_id: "system",
            sender_name: "시스템",
            content: `${userName}님이 참가했습니다!`,
            type: "SYSTEM",
          }),
        });
      }
    } catch (error) {
      console.error("Join error:", error);
    } finally {
      setIsJoining(false);
    }
  };

  // 메시지 전송
  const handleSendMessage = async (content: string) => {
    if (!room || !currentUser) return;

    try {
      await fetch(`/api/party/rooms/${room.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: currentUser.id,
          sender_name: currentUser.name,
          content,
          type: "USER",
        }),
      });

      // 메시지 분석 트리거
      await fetch("/api/party/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_id: room.id,
          trigger: "message",
        }),
      });

      pollData();
    } catch (error) {
      console.error("Send error:", error);
    }
  };

  // 액션 실행
  const handleAction = async (actionId: string) => {
    if (!room || !currentUser) return;

    try {
      // 시스템 메시지로 액션 알림
      const config = THEME_CONFIGS[room.template_type];
      const action = config.actions.find((a) => a.id === actionId);

      if (action) {
        await fetch(`/api/party/rooms/${room.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sender_id: "system",
            sender_name: "시스템",
            content: `${currentUser.name}님이 [${action.label}]을(를) 실행했습니다`,
            type: "SYSTEM",
          }),
        });
      }

      // 액션 분석 트리거
      await fetch("/api/party/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_id: room.id,
          trigger: "action",
          action_type: actionId,
        }),
      });

      pollData();
    } catch (error) {
      console.error("Action error:", error);
    }
  };

  // 로딩 중
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <motion.div
            className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <p className="text-gray-500">파티를 찾는 중...</p>
        </motion.div>
      </div>
    );
  }

  // 에러
  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md"
        >
          <div className="w-20 h-20 bg-gray-200 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">🎮</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {error || "파티를 찾을 수 없습니다"}
          </h1>
          <p className="text-gray-500 mb-6">
            접근 코드를 다시 확인해주세요
          </p>
          <a
            href="/"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            홈으로 돌아가기
          </a>
        </motion.div>
      </div>
    );
  }

  const config = THEME_CONFIGS[room.template_type];
  const scenario = THEME_SCENARIOS[room.template_type];
  const timeElapsed = Math.floor((Date.now() - startTime) / 60000);

  return (
    <ThemeWrapper theme={room.template_type}>
      <ThemeBackground>
        <div className="min-h-screen flex flex-col">
          {/* Header */}
          <PartyHeader
            title={room.title}
            participantCount={participants.length}
            stats={stats}
            timeElapsed={timeElapsed}
          />

          {/* Chat Area */}
          {currentUser ? (
            <>
              <PartyChatArea
                messages={messages}
                currentUserId={currentUser.id}
                isLoading={isAiTyping}
              />

              <PartyInput
                onSendMessage={handleSendMessage}
                onAction={handleAction}
                disabled={room.status !== "PROGRESS"}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <p className="text-gray-500">참가 대기 중...</p>
              </div>
            </div>
          )}
        </div>

        {/* Join Modal */}
        <AnimatePresence>
          {showJoinModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              >
                {/* Theme Badge */}
                <div className="flex justify-center mb-6">
                  <div
                    className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`,
                    }}
                  >
                    {config.icon}
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
                  {room.title}
                </h2>
                <p className="text-gray-500 text-center mb-6">
                  {config.name}에 오신 것을 환영합니다!
                </p>

                {/* Scenario Introduction */}
                <div
                  className="p-4 rounded-2xl mb-6"
                  style={{ background: config.colors.background }}
                >
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: config.colors.text }}
                  >
                    {scenario.introduction}
                  </p>
                </div>

                {/* Name Input */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    이름을 입력하세요
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="예: 김민수"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:outline-none focus:border-blue-500 transition-colors"
                    onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                    autoFocus
                  />
                </div>

                {/* Join Button */}
                <motion.button
                  onClick={handleJoin}
                  disabled={!userName.trim() || isJoining}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 rounded-xl font-semibold text-white disabled:opacity-50 transition-all"
                  style={{
                    background: `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`,
                    boxShadow: `0 4px 20px ${config.colors.primary}40`,
                  }}
                >
                  {isJoining ? "참가 중..." : "퀘스트 시작하기"}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </ThemeBackground>
    </ThemeWrapper>
  );
}
