"use client";

import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Sparkles } from "lucide-react";
import { usePartyTheme } from "./ThemeWrapper";
import type { PartyMessage } from "@/lib/party/types";

interface PartyChatAreaProps {
  messages: PartyMessage[];
  currentUserId: string;
  isLoading?: boolean;
}

export function PartyChatArea({
  messages,
  currentUserId,
  isLoading = false,
}: PartyChatAreaProps) {
  const { colors, config } = usePartyTheme();
  const containerRef = useRef<HTMLDivElement>(null);

  // 새 메시지 시 스크롤
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
    >
      <AnimatePresence initial={false}>
        {messages.map((message, index) => {
          const isOwn = message.sender_id === currentUserId;
          const isAI = message.type === "AI";
          const isSystem = message.type === "SYSTEM";

          if (isSystem) {
            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex justify-center"
              >
                <div
                  className="px-4 py-2 rounded-full text-sm flex items-center gap-2"
                  style={{
                    background: `${colors.primary}15`,
                    color: colors.text,
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  {message.content}
                </div>
              </motion.div>
            );
          }

          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className={`flex gap-3 ${isOwn ? "justify-end" : "justify-start"}`}
            >
              {/* AI 아바타 */}
              {isAI && (
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                >
                  <Bot className="w-5 h-5 text-white" />
                </div>
              )}

              {/* 다른 유저 아바타 */}
              {!isAI && !isOwn && (
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white font-semibold"
                  style={{ background: getAvatarColor(message.sender_name) }}
                >
                  {message.sender_name.charAt(0)}
                </div>
              )}

              {/* 메시지 버블 */}
              <div className={`max-w-[70%] ${isOwn ? "order-first" : ""}`}>
                {/* 발신자 이름 (AI나 다른 유저) */}
                {!isOwn && (
                  <p
                    className="text-xs mb-1 ml-1 font-medium"
                    style={{ color: isAI ? colors.primary : "#6B7280" }}
                  >
                    {isAI ? `${config.icon} ${config.aiPersona}` : message.sender_name}
                  </p>
                )}

                <motion.div
                  whileHover={{ scale: 1.01 }}
                  className={`rounded-2xl px-4 py-3 ${
                    isOwn
                      ? "rounded-tr-md"
                      : isAI
                      ? "rounded-tl-md"
                      : "rounded-tl-md"
                  }`}
                  style={
                    isOwn
                      ? {
                          background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                          color: "#FFFFFF",
                          boxShadow: `0 4px 12px ${colors.primary}30`,
                        }
                      : isAI
                      ? {
                          background: colors.background,
                          border: `2px solid ${colors.primary}40`,
                          color: colors.text,
                        }
                      : {
                          background: "#FFFFFF",
                          border: "1px solid #E5E7EB",
                          color: "#1F2937",
                        }
                  }
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </motion.div>

                {/* 시간 */}
                <p
                  className={`text-xs mt-1 ${
                    isOwn ? "text-right mr-1" : "ml-1"
                  } opacity-50`}
                >
                  {formatTime(message.created_at)}
                </p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* AI 타이핑 인디케이터 */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-3"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
            }}
          >
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div
            className="rounded-2xl rounded-tl-md px-4 py-3"
            style={{
              background: colors.background,
              border: `2px solid ${colors.primary}40`,
            }}
          >
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full"
                  style={{ background: colors.primary }}
                  animate={{ y: [0, -6, 0] }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: i * 0.15,
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// 이름 기반 아바타 색상 생성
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
