"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Users,
  Send,
  Zap,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ThemeWrapper,
  ThemeBackground,
  ThemeBadge,
  ThemeProgress,
  ThemeCard,
} from "@/components/party";
import type { PartyRoom, PartyMessage, PartyStats, PartyParticipant } from "@/lib/party/types";
import { THEME_CONFIGS } from "@/lib/party/types";

export default function AdminPartyWatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [room, setRoom] = useState<PartyRoom | null>(null);
  const [messages, setMessages] = useState<PartyMessage[]>([]);
  const [stats, setStats] = useState<PartyStats | null>(null);
  const [participants, setParticipants] = useState<PartyParticipant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [aiMessage, setAiMessage] = useState("");

  // 데이터 로드
  const loadData = useCallback(async () => {
    try {
      const [roomRes, messagesRes, statsRes, participantsRes] = await Promise.all([
        fetch(`/api/party/rooms/${id}`),
        fetch(`/api/party/rooms/${id}/messages`),
        fetch(`/api/party/rooms/${id}/stats`),
        fetch(`/api/party/rooms/${id}/participants`),
      ]);

      if (roomRes.ok) setRoom(await roomRes.json());
      if (messagesRes.ok) setMessages(await messagesRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
      if (participantsRes.ok) setParticipants(await participantsRes.json());
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();

    // 폴링으로 실시간 업데이트
    const interval = setInterval(loadData, 2000);
    return () => clearInterval(interval);
  }, [loadData]);

  // AI 메시지 전송
  const sendAiMessage = async () => {
    if (!aiMessage.trim() || !room) return;

    try {
      await fetch(`/api/party/rooms/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: "teacher",
          sender_name: THEME_CONFIGS[room.template_type].aiPersona,
          content: aiMessage,
          type: "AI",
        }),
      });

      setAiMessage("");
      loadData();
    } catch (error) {
      console.error("Failed to send AI message:", error);
    }
  };

  // AI 자동 개입 트리거
  const triggerAiIntervention = async () => {
    try {
      await fetch("/api/party/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_id: id,
          trigger: "timer",
        }),
      });
      loadData();
    } catch (error) {
      console.error("Failed to trigger AI:", error);
    }
  };

  if (isLoading || !room) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="animate-pulse text-gray-500">로딩 중...</div>
      </div>
    );
  }

  const config = THEME_CONFIGS[room.template_type];

  return (
    <ThemeWrapper theme={room.template_type}>
      <ThemeBackground>
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/admin/party"
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </Link>
              <div className="flex items-center gap-3">
                <ThemeBadge size="sm" />
                <div>
                  <h1 className="font-semibold text-gray-900">{room.title}</h1>
                  <p className="text-xs text-gray-500">{config.name} · 관전 모드</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm">
                <Users className="w-4 h-4" />
                <span className="font-medium">{participants.length}명 참가</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-2"
                onClick={loadData}
              >
                <RefreshCw className="w-4 h-4" />
                새로고침
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="pt-20 pb-6 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-12 gap-6">
            {/* Left: Chat Monitor */}
            <div className="col-span-8">
              <ThemeCard className="h-[calc(100vh-180px)] flex flex-col">
                {/* Progress */}
                <div className="p-4 border-b border-gray-100">
                  <ThemeProgress
                    value={stats?.current_progress || 0}
                    label="퀘스트 진행도"
                  />
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${
                        msg.type === "SYSTEM" ? "justify-center" : ""
                      }`}
                    >
                      {msg.type === "SYSTEM" ? (
                        <div
                          className="px-4 py-2 rounded-full text-sm"
                          style={{
                            background: `${config.colors.primary}15`,
                            color: config.colors.text,
                          }}
                        >
                          {msg.content}
                        </div>
                      ) : (
                        <>
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-medium shrink-0 ${
                              msg.type === "AI"
                                ? ""
                                : ""
                            }`}
                            style={{
                              background:
                                msg.type === "AI"
                                  ? `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`
                                  : getAvatarColor(msg.sender_name),
                            }}
                          >
                            {msg.sender_name.charAt(0)}
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-gray-500 mb-1">
                              {msg.sender_name}
                              {msg.type === "AI" && (
                                <span
                                  className="ml-2 px-1.5 py-0.5 rounded text-xs"
                                  style={{
                                    background: `${config.colors.primary}20`,
                                    color: config.colors.primary,
                                  }}
                                >
                                  AI
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-gray-800">{msg.content}</p>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))}

                  {messages.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      아직 대화가 없습니다
                    </div>
                  )}
                </div>

                {/* AI Control */}
                <div className="p-4 border-t border-gray-100">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={aiMessage}
                      onChange={(e) => setAiMessage(e.target.value)}
                      placeholder="AI로 메시지 보내기..."
                      className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      onKeyDown={(e) => e.key === "Enter" && sendAiMessage()}
                    />
                    <Button
                      onClick={sendAiMessage}
                      disabled={!aiMessage.trim()}
                      className="rounded-xl gap-2"
                      style={{
                        background: `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`,
                      }}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      onClick={triggerAiIntervention}
                      className="rounded-xl gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      돌발 이벤트
                    </Button>
                  </div>
                </div>
              </ThemeCard>
            </div>

            {/* Right: Sidebar */}
            <div className="col-span-4 space-y-6">
              {/* Participants */}
              <ThemeCard>
                <h3 className="font-semibold text-gray-900 mb-4">참가자 목록</h3>
                <div className="space-y-2">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50"
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-medium"
                        style={{ background: getAvatarColor(p.name) }}
                      >
                        {p.name.charAt(0)}
                      </div>
                      <span className="text-sm text-gray-700">{p.name}</span>
                      <span
                        className={`ml-auto w-2 h-2 rounded-full ${
                          p.is_online ? "bg-emerald-500" : "bg-gray-300"
                        }`}
                      />
                    </div>
                  ))}
                  {participants.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">
                      참가자 대기 중
                    </p>
                  )}
                </div>
              </ThemeCard>

              {/* Stats */}
              <ThemeCard>
                <h3 className="font-semibold text-gray-900 mb-4">진행 현황</h3>
                <div className="space-y-3">
                  {room.template_type === "SCIENCE" && (
                    <>
                      <StatItem
                        label="발견한 단서"
                        value={`${stats?.solved_clues || 0}/${stats?.total_clues || 5}`}
                        color={config.colors.primary}
                      />
                    </>
                  )}
                  {room.template_type === "ECONOMY" && (
                    <>
                      <StatItem
                        label="현재 잔액"
                        value={`${((stats?.current_balance || 0) / 10000).toFixed(0)}만원`}
                        color={config.colors.primary}
                      />
                      <StatItem
                        label="수익률"
                        value={`${stats?.profit_rate || 0}%`}
                        color={
                          (stats?.profit_rate || 0) >= 0 ? "#10B981" : "#EF4444"
                        }
                      />
                    </>
                  )}
                  {room.template_type === "HISTORY" && (
                    <>
                      <StatItem
                        label="복원된 사료"
                        value={`${stats?.restored_sentences || 0}/${stats?.total_sentences || 5}`}
                        color={config.colors.primary}
                      />
                    </>
                  )}
                  <StatItem
                    label="총 대화 수"
                    value={`${messages.length}개`}
                    color="#6B7280"
                  />
                </div>
              </ThemeCard>

              {/* Access Code */}
              <ThemeCard highlighted>
                <h3 className="font-semibold mb-2" style={{ color: config.colors.text }}>
                  학생 접근 코드
                </h3>
                <p
                  className="text-3xl font-bold font-mono tracking-wider text-center py-4"
                  style={{ color: config.colors.primary }}
                >
                  {room.access_code}
                </p>
                <p className="text-xs text-center opacity-60" style={{ color: config.colors.text }}>
                  학생들에게 이 코드를 공유하세요
                </p>
              </ThemeCard>
            </div>
          </div>
        </main>
      </ThemeBackground>
    </ThemeWrapper>
  );
}

function StatItem({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="font-semibold" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function getAvatarColor(name: string): string {
  const colors = [
    "#EF4444", "#F97316", "#EAB308", "#22C55E",
    "#14B8A6", "#3B82F6", "#8B5CF6", "#EC4899",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}
