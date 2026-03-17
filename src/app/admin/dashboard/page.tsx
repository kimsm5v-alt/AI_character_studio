"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  ChevronRight,
  Search,
  BarChart3,
  Plus,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GNB } from "@/components/layout/GNB";

// 수업 세션 타입
interface ClassSession {
  id: string;
  characterName: string;
  characterCategory: string;
  topic: string;
  createdAt: string;
  completedAt: string;
  studentCount: number;
  completionRate: number;
  averageTime: number; // 분
  status: "completed" | "in_progress" | "scheduled";
  mode: "solo" | "party"; // 솔로챗 vs 파티챗
  collaborationScore?: number; // 파티챗 협동 지수
}

// 상태별 스타일
const statusStyles = {
  completed: {
    bg: "bg-emerald-100",
    text: "text-emerald-700",
    label: "완료됨",
  },
  in_progress: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    label: "진행 중",
  },
  scheduled: {
    bg: "bg-gray-100",
    text: "text-gray-600",
    label: "예정됨",
  },
};

// Mock 데이터 생성
function generateMockSessions(): ClassSession[] {
  return [
    // 파티챗 (공동 미션)
    {
      id: "party-climate",
      characterName: "기후 위기 수사대",
      characterCategory: "공동 미션",
      topic: "사라진 북극곰을 구해라!",
      createdAt: "2025-03-17T10:00:00",
      completedAt: "2025-03-17T11:30:00",
      studentCount: 25,
      completionRate: 92,
      averageTime: 25,
      status: "completed",
      mode: "party",
      collaborationScore: 94,
    },
    // 솔로챗
    {
      id: "session-1",
      characterName: "세종대왕",
      characterCategory: "교과 학습",
      topic: "한글 창제의 배경과 원리",
      createdAt: "2025-03-17T13:00:00",
      completedAt: "2025-03-17T14:45:00",
      studentCount: 28,
      completionRate: 85,
      averageTime: 18,
      status: "completed",
      mode: "solo",
    },
    {
      id: "session-2",
      characterName: "아인슈타인",
      characterCategory: "교과 학습",
      topic: "상대성 이론의 기초",
      createdAt: "2025-03-16T10:00:00",
      completedAt: "2025-03-16T11:30:00",
      studentCount: 24,
      completionRate: 72,
      averageTime: 22,
      status: "completed",
      mode: "solo",
    },
    {
      id: "session-3",
      characterName: "마음이",
      characterCategory: "사회정서학습",
      topic: "감정 표현하기",
      createdAt: "2025-03-15T14:00:00",
      completedAt: "2025-03-15T15:00:00",
      studentCount: 30,
      completionRate: 93,
      averageTime: 15,
      status: "completed",
      mode: "solo",
    },
    {
      id: "session-4",
      characterName: "미래박사",
      characterCategory: "진로 탐색",
      topic: "AI 시대의 직업 탐색",
      createdAt: "2025-03-14T09:00:00",
      completedAt: "2025-03-14T10:20:00",
      studentCount: 26,
      completionRate: 78,
      averageTime: 20,
      status: "completed",
      mode: "solo",
    },
    {
      id: "session-5",
      characterName: "토론 코치",
      characterCategory: "수행평가/스피치",
      topic: "설득력 있는 발표하기",
      createdAt: "2025-03-18T10:00:00",
      completedAt: "",
      studentCount: 15,
      completionRate: 45,
      averageTime: 12,
      status: "in_progress",
      mode: "solo",
    },
  ];
}

export default function DashboardListPage() {
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClassSession["status"]>("all");

  // 데이터 로드
  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      // TODO: 실제 API 호출
      // const response = await fetch("/api/admin/sessions");
      // const data = await response.json();

      // Mock 데이터 사용
      await new Promise((resolve) => setTimeout(resolve, 500));
      const mockData = generateMockSessions();
      setSessions(mockData);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // 필터링
  const filteredSessions = sessions.filter((session) => {
    const matchesSearch =
      session.characterName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.topic.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || session.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // 통계 계산
  const totalSessions = sessions.filter((s) => s.status === "completed").length;
  const totalStudents = sessions
    .filter((s) => s.status === "completed")
    .reduce((acc, s) => acc + s.studentCount, 0);
  const averageCompletion =
    sessions.filter((s) => s.status === "completed").length > 0
      ? Math.round(
          sessions
            .filter((s) => s.status === "completed")
            .reduce((acc, s) => acc + s.completionRate, 0) /
            sessions.filter((s) => s.status === "completed").length
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <GNB />

      <main className="pt-24 pb-12 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* 페이지 헤더 */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">수업 대시보드</h1>
                <p className="text-gray-500">
                  완료된 수업의 결과 리포트와 학생별 학습 분석을 확인하세요
                </p>
              </div>
              <Button
                className="rounded-xl gap-2 bg-blue-600 hover:bg-blue-700"
                onClick={() => (window.location.href = "/builder")}
              >
                <Plus className="w-4 h-4" />
                새 수업 만들기
              </Button>
            </div>
          </motion.div>

          {/* 요약 통계 */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
          >
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">완료된 수업</p>
                  <p className="text-2xl font-bold text-gray-900">{totalSessions}회</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">누적 참여 학생</p>
                  <p className="text-2xl font-bold text-gray-900">{totalStudents}명</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">평균 완료율</p>
                  <p className="text-2xl font-bold text-gray-900">{averageCompletion}%</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 필터 및 검색 */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6"
          >
            <div className="flex flex-col md:flex-row gap-4">
              {/* 검색 */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="캐릭터명 또는 주제로 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* 상태 필터 */}
              <div className="flex gap-2">
                {(["all", "completed", "in_progress"] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      statusFilter === status
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {status === "all"
                      ? "전체"
                      : status === "completed"
                      ? "완료됨"
                      : "진행 중"}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* 세션 리스트 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-pulse"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-gray-200 rounded-2xl" />
                        <div>
                          <div className="h-5 w-32 bg-gray-200 rounded mb-2" />
                          <div className="h-4 w-48 bg-gray-100 rounded" />
                        </div>
                      </div>
                      <div className="h-8 w-24 bg-gray-100 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  수업 기록이 없습니다
                </h3>
                <p className="text-gray-500 mb-6">
                  새로운 수업을 만들어 학생들과 학습을 시작하세요
                </p>
                <Button
                  className="rounded-xl gap-2 bg-blue-600 hover:bg-blue-700"
                  onClick={() => (window.location.href = "/builder")}
                >
                  <Plus className="w-4 h-4" />
                  새 수업 만들기
                </Button>
              </div>
            ) : (
              <AnimatePresence>
                {filteredSessions.map((session, index) => {
                  const statusStyle = statusStyles[session.status];

                  return (
                    <motion.div
                      key={session.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Link href={`/admin/dashboard/${session.id}`}>
                        <div className={`bg-white rounded-2xl p-6 shadow-sm border hover:shadow-md transition-all group cursor-pointer ${
                          session.mode === "party"
                            ? "border-amber-200 hover:border-amber-300"
                            : "border-gray-100 hover:border-gray-200"
                        }`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-5">
                              {/* 캐릭터 아바타 */}
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl shrink-0 ${
                                session.mode === "party"
                                  ? "bg-gradient-to-br from-amber-500 to-orange-600"
                                  : "bg-gradient-to-br from-blue-500 to-indigo-600"
                              }`}>
                                {session.mode === "party" ? (
                                  <UsersRound className="w-7 h-7" />
                                ) : (
                                  session.characterName.charAt(0)
                                )}
                              </div>

                              <div>
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  {session.mode === "party" && (
                                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium flex items-center gap-1">
                                      <Sparkles className="w-3 h-3" />
                                      파티챗
                                    </span>
                                  )}
                                  <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                                    {session.characterName}
                                  </h3>
                                  <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                    {session.characterCategory}
                                  </span>
                                  <span
                                    className={`text-xs px-2 py-0.5 rounded-full ${statusStyle.bg} ${statusStyle.text}`}
                                  >
                                    {statusStyle.label}
                                  </span>
                                </div>
                                <p className="text-gray-500 text-sm mb-2">
                                  {session.topic}
                                </p>
                                <div className="flex items-center gap-4 text-xs text-gray-400">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {new Date(session.createdAt).toLocaleDateString("ko-KR")}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5" />
                                    {session.studentCount}명
                                  </span>
                                  {session.status === "completed" && (
                                    <>
                                      <span className="flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        {session.completionRate}%
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5" />
                                        평균 {session.averageTime}분
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* 화살표 */}
                            <div className="flex items-center gap-6">
                              {session.status === "completed" && (
                                <>
                                  {session.mode === "party" && session.collaborationScore && (
                                    <div className="text-right">
                                      <p className="text-2xl font-bold text-amber-600">
                                        {session.collaborationScore}
                                      </p>
                                      <p className="text-xs text-gray-500">협동 지수</p>
                                    </div>
                                  )}
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-gray-900">
                                      {session.completionRate}%
                                    </p>
                                    <p className="text-xs text-gray-500">미션 완료율</p>
                                  </div>
                                </>
                              )}
                              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                            </div>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
