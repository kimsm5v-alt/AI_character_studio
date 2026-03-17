"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Circle, ChevronRight, Clock, MessageSquare, Zap } from "lucide-react";

export interface Student {
  id: string;
  name: string;
  characterId: string;
  characterName: string;
  currentMission: number;
  totalMissions: number;
  status: "active" | "idle" | "offline";
  aiInsight: string;
  lastActivity: Date;
  messageCount: number;
}

interface StudentTableProps {
  students: Student[];
  isLoading?: boolean;
  onSelectStudent: (student: Student) => void;
  selectedStudentId?: string;
}

const statusConfig = {
  active: {
    color: "text-emerald-600",
    bgColor: "bg-emerald-500",
    label: "활성",
    animate: true,
  },
  idle: {
    color: "text-amber-600",
    bgColor: "bg-amber-500",
    label: "정체",
    animate: false,
  },
  offline: {
    color: "text-gray-400",
    bgColor: "bg-gray-400",
    label: "오프라인",
    animate: false,
  },
};

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  return `${Math.floor(diff / 86400)}일 전`;
}

export function StudentTable({
  students,
  isLoading = false,
  onSelectStudent,
  selectedStudentId,
}: StudentTableProps) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <div className="h-6 w-40 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="divide-y divide-gray-100">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-200" />
                <div className="flex-1">
                  <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                  <div className="h-3 w-48 bg-gray-100 rounded" />
                </div>
                <div className="h-6 w-16 bg-gray-100 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center"
      >
        <div className="w-20 h-20 rounded-3xl bg-gray-100 flex items-center justify-center mx-auto mb-6">
          <Circle className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          아직 접속한 학생이 없어요
        </h3>
        <p className="text-gray-500">
          학생들에게 캐릭터 접근 코드를 공유해보세요
        </p>
      </motion.div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">학생 실시간 모니터링</h3>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {students.filter((s) => s.status === "active").length}명 활성
          </span>
        </div>
      </div>

      {/* Table Header */}
      <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
        <div className="col-span-3">학생</div>
        <div className="col-span-3">현재 미션</div>
        <div className="col-span-4">AI 분석</div>
        <div className="col-span-2 text-right">상태</div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-gray-100">
        <AnimatePresence>
          {students.map((student, index) => {
            const status = statusConfig[student.status];
            const isSelected = selectedStudentId === student.id;

            return (
              <motion.button
                key={student.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => onSelectStudent(student)}
                className={`w-full grid grid-cols-12 gap-4 px-6 py-4 text-left hover:bg-blue-50/50 transition-colors group ${
                  isSelected ? "bg-blue-50" : ""
                }`}
              >
                {/* Student Info */}
                <div className="col-span-3 flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-medium">
                      {student.name.charAt(0)}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${status.bgColor} ${
                        status.animate ? "animate-pulse" : ""
                      }`}
                    />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{student.name}</p>
                    <p className="text-xs text-gray-500">{student.characterName}</p>
                  </div>
                </div>

                {/* Current Mission */}
                <div className="col-span-3 flex items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: student.totalMissions }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-2 h-2 rounded-full ${
                            i < student.currentMission
                              ? "bg-blue-500"
                              : "bg-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-600">
                      Step {student.currentMission}/{student.totalMissions}
                    </span>
                  </div>
                </div>

                {/* AI Insight */}
                <div className="col-span-4 flex items-center">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-violet-500 shrink-0" />
                    <p className="text-sm text-gray-600 truncate">
                      {student.aiInsight}
                    </p>
                  </div>
                </div>

                {/* Status */}
                <div className="col-span-2 flex items-center justify-end gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatTimeAgo(student.lastActivity)}</span>
                  </div>
                  <span
                    className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                      student.status === "active"
                        ? "text-emerald-700 bg-emerald-100"
                        : student.status === "idle"
                        ? "text-amber-700 bg-amber-100"
                        : "text-gray-500 bg-gray-100"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${status.bgColor} ${
                        status.animate ? "animate-pulse" : ""
                      }`}
                    />
                    {status.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
                </div>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
