"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  ChevronRight,
  Search,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// 성취도 등급
type AchievementGrade = "S" | "A" | "B" | "C";

// 학생 정보
export interface StudentSession {
  id: string;
  name: string;
  currentPhase: 1 | 2 | 3;
  totalPhases: 3;
  achievementGrade: AchievementGrade;
  hasMisconception: boolean;
  messageCount: number;
  participationTime: number; // 분
  completedAt?: string;
}

// 채팅 메시지
export interface ChatMessage {
  id: string;
  role: "student" | "ai";
  content: string;
  timestamp: Date;
  // AI 분석 태그
  analysisTag?: {
    type: "understanding" | "misconception" | "breakthrough";
    label: string;
  };
}

// AI 피드백 가이드
export interface FeedbackGuide {
  summary: string;
  strengths: string[];
  improvements: string[];
  suggestedFeedback: string;
}

interface StudentLogViewProps {
  students: StudentSession[];
  selectedStudentId?: string;
  onSelectStudent: (student: StudentSession) => void;
  chatMessages: ChatMessage[];
  feedbackGuide?: FeedbackGuide;
  isLoadingMessages?: boolean;
}

// 등급별 스타일
const gradeStyles: Record<AchievementGrade, { bg: string; text: string; label: string }> = {
  S: { bg: "bg-violet-100", text: "text-violet-700", label: "탁월" },
  A: { bg: "bg-blue-100", text: "text-blue-700", label: "우수" },
  B: { bg: "bg-emerald-100", text: "text-emerald-700", label: "양호" },
  C: { bg: "bg-amber-100", text: "text-amber-700", label: "노력필요" },
};

// 분석 태그 스타일
const analysisTagStyles = {
  understanding: {
    bg: "bg-emerald-100",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
  misconception: {
    bg: "bg-red-100",
    text: "text-red-700",
    icon: AlertCircle,
  },
  breakthrough: {
    bg: "bg-violet-100",
    text: "text-violet-700",
    icon: Lightbulb,
  },
};

export function StudentLogView({
  students,
  selectedStudentId,
  onSelectStudent,
  chatMessages,
  feedbackGuide,
  isLoadingMessages = false,
}: StudentLogViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<AchievementGrade | "all">("all");

  // 필터링된 학생 목록
  const filteredStudents = students.filter((student) => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGrade = gradeFilter === "all" || student.achievementGrade === gradeFilter;
    return matchesSearch && matchesGrade;
  });

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  return (
    <div className="grid grid-cols-12 gap-6 min-h-[600px]">
      {/* 좌측: 학생 리스트 */}
      <div className="col-span-12 lg:col-span-4">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 h-full flex flex-col">
          {/* 헤더 */}
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">학생 목록</h3>

            {/* 검색 */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="학생 이름 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* 등급 필터 */}
            <div className="flex gap-2 flex-wrap">
              {(["all", "S", "A", "B", "C"] as const).map((grade) => (
                <button
                  key={grade}
                  onClick={() => setGradeFilter(grade)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    gradeFilter === grade
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {grade === "all" ? "전체" : grade}
                </button>
              ))}
            </div>
          </div>

          {/* 학생 리스트 */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-2">
              <AnimatePresence>
                {filteredStudents.map((student, index) => {
                  const isSelected = selectedStudentId === student.id;
                  const gradeStyle = gradeStyles[student.achievementGrade];

                  return (
                    <motion.button
                      key={student.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                      onClick={() => onSelectStudent(student)}
                      className={`w-full p-4 rounded-2xl text-left transition-all ${
                        isSelected
                          ? "bg-blue-50 border-2 border-blue-500"
                          : "bg-gray-50 border-2 border-transparent hover:bg-gray-100"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-medium">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">
                                {student.name}
                              </span>
                              {student.hasMisconception && (
                                <AlertCircle className="w-4 h-4 text-red-500" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              {/* 진행 단계 */}
                              <div className="flex items-center gap-0.5">
                                {Array.from({ length: student.totalPhases }).map((_, i) => (
                                  <div
                                    key={i}
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      i < student.currentPhase
                                        ? "bg-blue-500"
                                        : "bg-gray-300"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-gray-500">
                                {student.currentPhase}/{student.totalPhases}단계
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* 성취도 등급 */}
                          <span
                            className={`px-2 py-1 rounded-lg text-xs font-bold ${gradeStyle.bg} ${gradeStyle.text}`}
                          >
                            {student.achievementGrade}
                          </span>
                          <ChevronRight
                            className={`w-4 h-4 transition-colors ${
                              isSelected ? "text-blue-500" : "text-gray-400"
                            }`}
                          />
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </AnimatePresence>

              {filteredStudents.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">조건에 맞는 학생이 없습니다</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 우측: 대화 로그 */}
      <div className="col-span-12 lg:col-span-8">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 h-full flex flex-col">
          {selectedStudent ? (
            <>
              {/* 학생 정보 헤더 */}
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xl font-bold">
                      {selectedStudent.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {selectedStudent.name}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-4 h-4" />
                          {selectedStudent.messageCount}개 메시지
                        </span>
                        <span>•</span>
                        <span>{selectedStudent.participationTime}분 참여</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-4 py-2 rounded-xl text-sm font-bold ${
                        gradeStyles[selectedStudent.achievementGrade].bg
                      } ${gradeStyles[selectedStudent.achievementGrade].text}`}
                    >
                      {selectedStudent.achievementGrade}등급 -{" "}
                      {gradeStyles[selectedStudent.achievementGrade].label}
                    </span>
                  </div>
                </div>
              </div>

              {/* 대화 로그 */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {isLoadingMessages ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`w-3/4 h-20 rounded-2xl animate-pulse ${
                            i % 2 === 0 ? "bg-blue-100" : "bg-gray-100"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <AnimatePresence>
                    {chatMessages.map((message, index) => {
                      const isAI = message.role === "ai";

                      return (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.03 }}
                          className={`flex ${isAI ? "justify-start" : "justify-end"}`}
                        >
                          <div
                            className={`max-w-[80%] ${isAI ? "" : "order-1"}`}
                          >
                            {/* 분석 태그 */}
                            {message.analysisTag && (
                              <div className="mb-2">
                                {(() => {
                                  const tagStyle =
                                    analysisTagStyles[message.analysisTag.type];
                                  const Icon = tagStyle.icon;
                                  return (
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${tagStyle.bg} ${tagStyle.text}`}
                                    >
                                      <Icon className="w-3 h-3" />
                                      {message.analysisTag.label}
                                    </span>
                                  );
                                })()}
                              </div>
                            )}

                            {/* 메시지 버블 */}
                            <div
                              className={`p-4 rounded-2xl ${
                                isAI
                                  ? "bg-gray-100 text-gray-900 rounded-tl-md"
                                  : "bg-blue-600 text-white rounded-tr-md"
                              }`}
                            >
                              <p className="leading-relaxed whitespace-pre-wrap">
                                {message.content}
                              </p>
                            </div>

                            {/* 타임스탬프 */}
                            <p
                              className={`text-xs text-gray-400 mt-1.5 ${
                                isAI ? "text-left" : "text-right"
                              }`}
                            >
                              {message.timestamp.toLocaleTimeString("ko-KR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>

              {/* 피드백 가이드 */}
              {feedbackGuide && (
                <div className="p-6 border-t border-gray-100 bg-amber-50/50">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                      <Lightbulb className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-2">
                        선생님 피드백 가이드
                      </h4>
                      <p className="text-sm text-gray-700 mb-3">
                        {feedbackGuide.summary}
                      </p>

                      <div className="grid md:grid-cols-2 gap-4 mb-4">
                        {/* 강점 */}
                        <div className="bg-white rounded-xl p-3">
                          <p className="text-xs font-medium text-emerald-600 mb-2">
                            잘한 점
                          </p>
                          <ul className="space-y-1">
                            {feedbackGuide.strengths.map((item, i) => (
                              <li
                                key={i}
                                className="text-sm text-gray-600 flex items-start gap-1.5"
                              >
                                <span className="text-emerald-500 mt-1">•</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 개선점 */}
                        <div className="bg-white rounded-xl p-3">
                          <p className="text-xs font-medium text-amber-600 mb-2">
                            보완할 점
                          </p>
                          <ul className="space-y-1">
                            {feedbackGuide.improvements.map((item, i) => (
                              <li
                                key={i}
                                className="text-sm text-gray-600 flex items-start gap-1.5"
                              >
                                <span className="text-amber-500 mt-1">•</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* 추천 피드백 */}
                      <div className="bg-white rounded-xl p-4 border border-amber-200">
                        <p className="text-xs font-medium text-gray-500 mb-2">
                          추천 피드백 메시지
                        </p>
                        <p className="text-sm text-gray-900 italic">
                          &quot;{feedbackGuide.suggestedFeedback}&quot;
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* 선택되지 않은 상태 */
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  학생을 선택하세요
                </h3>
                <p className="text-gray-500 text-sm">
                  좌측 목록에서 학생을 선택하면
                  <br />
                  전체 대화 내역을 확인할 수 있습니다
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
