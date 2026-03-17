"use client";

import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

interface DashboardSummaryProps {
  missionCompletionRate: number;
  averageParticipationTime: number; // 분 단위
  totalStudents: number;
  aiSummary: string;
  isLoading?: boolean;
  comparisonData?: {
    completionChange: number; // 이전 대비 변화율
    timeChange: number;
  };
}

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

function TrendIndicator({ value, suffix = "%" }: { value: number; suffix?: string }) {
  if (value === 0) {
    return (
      <span className="flex items-center gap-1 text-xs text-gray-500">
        <Minus className="w-3 h-3" />
        변동 없음
      </span>
    );
  }

  const isPositive = value > 0;
  return (
    <span
      className={`flex items-center gap-1 text-xs font-medium ${
        isPositive ? "text-emerald-600" : "text-red-500"
      }`}
    >
      {isPositive ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      {isPositive ? "+" : ""}
      {value}
      {suffix}
    </span>
  );
}

function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}시간 ${mins}분` : `${hours}시간`;
}

export function DashboardSummary({
  missionCompletionRate,
  averageParticipationTime,
  totalStudents,
  aiSummary,
  isLoading = false,
  comparisonData,
}: DashboardSummaryProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 animate-pulse"
          >
            <div className="h-4 w-24 bg-gray-200 rounded mb-4" />
            <div className="h-10 w-32 bg-gray-100 rounded mb-2" />
            <div className="h-3 w-16 bg-gray-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 mb-8">
      {/* 수치 카드 섹션 */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        initial="initial"
        animate="animate"
        variants={{
          animate: {
            transition: { staggerChildren: 0.1 },
          },
        }}
      >
        {/* 미션 완료율 카드 */}
        <motion.div
          variants={cardVariants}
          className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-sm font-medium text-gray-500">미션 완료율</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-gray-900">
              {missionCompletionRate}
            </span>
            <span className="text-lg text-gray-400">%</span>
          </div>
          {comparisonData && (
            <div className="mt-2">
              <TrendIndicator value={comparisonData.completionChange} />
            </div>
          )}
        </motion.div>

        {/* 평균 참여 시간 카드 */}
        <motion.div
          variants={cardVariants}
          className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-gray-500">평균 참여 시간</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-gray-900">
              {formatTime(averageParticipationTime)}
            </span>
          </div>
          {comparisonData && (
            <div className="mt-2">
              <TrendIndicator value={comparisonData.timeChange} suffix="분" />
            </div>
          )}
        </motion.div>

        {/* 참여 학생 수 카드 */}
        <motion.div
          variants={cardVariants}
          className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-violet-100 flex items-center justify-center">
              <span className="text-lg">👥</span>
            </div>
            <span className="text-sm font-medium text-gray-500">참여 학생</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-gray-900">{totalStudents}</span>
            <span className="text-lg text-gray-400">명</span>
          </div>
        </motion.div>
      </motion.div>

      {/* AI 총평 카드 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-3xl p-6 border border-violet-100"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-gray-900">AI 학급 분석</h3>
              <span className="text-xs px-2 py-0.5 bg-violet-200 text-violet-700 rounded-full font-medium">
                GPT-4o
              </span>
            </div>
            <p className="text-gray-700 leading-relaxed">{aiSummary}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
