"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Brain,
  Heart,
  TrendingUp,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Send,
  RotateCcw,
  Flag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Student } from "./StudentTable";

interface ChatMessage {
  id: string;
  role: "student" | "ai";
  content: string;
  timestamp: Date;
}

interface StudentDetailDrawerProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
  chatHistory: ChatMessage[];
  aiAnalysis: {
    emotionalState: string;
    engagementLevel: number;
    learningProgress: string;
    recommendations: string[];
  } | null;
  onForceMissionComplete: () => void;
  onResetConversation: () => void;
  onSendFeedback: (message: string) => void;
}

export function StudentDetailDrawer({
  student,
  isOpen,
  onClose,
  chatHistory,
  aiAnalysis,
  onForceMissionComplete,
  onResetConversation,
  onSendFeedback,
}: StudentDetailDrawerProps) {
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  return (
    <AnimatePresence>
      {isOpen && student && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-lg">
                  {student.name.charAt(0)}
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">{student.name}</h2>
                  <p className="text-sm text-gray-500">{student.characterName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {/* AI Insight Card */}
              {aiAnalysis && (
                <div className="p-6 border-b border-gray-100">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 rounded-xl bg-violet-100">
                      <Brain className="w-5 h-5 text-violet-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">AI 분석 인사이트</h3>
                  </div>

                  <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl p-5 mb-4">
                    <p className="text-gray-700 leading-relaxed">
                      {student.aiInsight}
                    </p>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <Heart className="w-5 h-5 text-rose-500 mx-auto mb-2" />
                      <p className="text-xs text-gray-500 mb-1">감정 상태</p>
                      <p className="text-sm font-medium text-gray-900">
                        {aiAnalysis.emotionalState}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <TrendingUp className="w-5 h-5 text-emerald-500 mx-auto mb-2" />
                      <p className="text-xs text-gray-500 mb-1">몰입도</p>
                      <p className="text-sm font-medium text-gray-900">
                        {aiAnalysis.engagementLevel}%
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <Sparkles className="w-5 h-5 text-amber-500 mx-auto mb-2" />
                      <p className="text-xs text-gray-500 mb-1">학습 진행</p>
                      <p className="text-sm font-medium text-gray-900">
                        {aiAnalysis.learningProgress}
                      </p>
                    </div>
                  </div>

                  {/* Recommendations */}
                  {aiAnalysis.recommendations.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                        추천 행동
                      </p>
                      <ul className="space-y-2">
                        {aiAnalysis.recommendations.map((rec, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-2 text-sm text-gray-600"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Chat History */}
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 rounded-xl bg-blue-100">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900">대화 기록</h3>
                </div>

                <div
                  ref={chatContainerRef}
                  className="space-y-4 max-h-80 overflow-y-auto pr-2"
                >
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
                        <MessageSquare className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500">아직 대화 기록이 없어요</p>
                    </div>
                  ) : (
                    chatHistory.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.role === "student" ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                            message.role === "student"
                              ? "bg-blue-600 text-white rounded-tr-md"
                              : "bg-gray-100 text-gray-800 rounded-tl-md"
                          }`}
                        >
                          <p className="text-sm leading-relaxed">{message.content}</p>
                          <p
                            className={`text-xs mt-1 ${
                              message.role === "student"
                                ? "text-blue-200"
                                : "text-gray-400"
                            }`}
                          >
                            {message.timestamp.toLocaleTimeString("ko-KR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-5 border-t border-gray-100 shrink-0">
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-xl gap-2"
                  onClick={onForceMissionComplete}
                >
                  <Flag className="w-4 h-4" />
                  미션 완료
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-xl gap-2"
                  onClick={onResetConversation}
                >
                  <RotateCcw className="w-4 h-4" />
                  대화 초기화
                </Button>
                <Button
                  size="sm"
                  className="flex-1 rounded-xl gap-2 bg-blue-600 hover:bg-blue-700"
                  onClick={() => onSendFeedback("격려 메시지")}
                >
                  <Send className="w-4 h-4" />
                  피드백 전송
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
