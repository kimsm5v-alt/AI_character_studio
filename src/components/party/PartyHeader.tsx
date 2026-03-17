"use client";

import { motion } from "framer-motion";
import { Users, Clock, Zap } from "lucide-react";
import {
  ThemeBadge,
  ThemeTitle,
  ThemeProgress,
  usePartyTheme,
} from "./ThemeWrapper";
import type { PartyTheme, PartyStats } from "@/lib/party/types";

interface PartyHeaderProps {
  title: string;
  participantCount: number;
  stats: PartyStats | null;
  timeElapsed?: number; // 분 단위
}

export function PartyHeader({
  title,
  participantCount,
  stats,
  timeElapsed = 0,
}: PartyHeaderProps) {
  const { theme, config, colors } = usePartyTheme();

  // 테마별 상태 대시보드 렌더링
  const renderThemeStats = () => {
    if (!stats) return null;

    switch (theme) {
      case "SCIENCE":
        return (
          <div className="grid grid-cols-2 gap-4">
            <StatBox
              icon="🔍"
              label="발견한 단서"
              value={`${stats.solved_clues || 0}/${stats.total_clues || 5}`}
              colors={colors}
            />
            <StatBox
              icon="🧪"
              label="분석 완료"
              value={`${stats.current_progress}%`}
              colors={colors}
            />
          </div>
        );

      case "ECONOMY":
        const profitRate = stats.profit_rate || 0;
        const profitColor = profitRate >= 0 ? "#10B981" : "#EF4444";
        return (
          <div className="grid grid-cols-3 gap-3">
            <StatBox
              icon="💰"
              label="보유 자금"
              value={`${((stats.current_balance || 0) / 10000).toFixed(0)}만원`}
              colors={colors}
            />
            <StatBox
              icon="📈"
              label="수익률"
              value={`${profitRate >= 0 ? "+" : ""}${profitRate}%`}
              valueColor={profitColor}
              colors={colors}
            />
            <StatBox
              icon="🎯"
              label="목표 달성"
              value={`${stats.current_progress}%`}
              colors={colors}
            />
          </div>
        );

      case "HISTORY":
        return (
          <div className="grid grid-cols-2 gap-4">
            <StatBox
              icon="📜"
              label="복원된 사료"
              value={`${stats.restored_sentences || 0}/${stats.total_sentences || 5}`}
              colors={colors}
            />
            <StatBox
              icon="✨"
              label="역사 복원도"
              value={`${stats.current_progress}%`}
              colors={colors}
            />
          </div>
        );
    }
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-40"
    >
      {/* 메인 헤더 */}
      <div
        className="px-6 py-4 backdrop-blur-xl border-b"
        style={{
          background: `${colors.background}E6`,
          borderColor: `${colors.primary}20`,
        }}
      >
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <ThemeBadge size="md" />
              <ThemeTitle title={title} subtitle={config.name} />
            </div>

            {/* 메타 정보 */}
            <div className="flex items-center gap-4">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm"
                style={{ background: `${colors.primary}15`, color: colors.text }}
              >
                <Users className="w-4 h-4" />
                <span className="font-medium">{participantCount}명</span>
              </div>
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm"
                style={{ background: `${colors.primary}15`, color: colors.text }}
              >
                <Clock className="w-4 h-4" />
                <span className="font-medium">{timeElapsed}분</span>
              </div>
            </div>
          </div>

          {/* 테마별 통계 대시보드 */}
          {renderThemeStats()}

          {/* 전체 진행도 */}
          <div className="mt-4">
            <ThemeProgress
              value={stats?.current_progress || 0}
              label="퀘스트 진행도"
            />
          </div>
        </div>
      </div>
    </motion.header>
  );
}

// 통계 박스 컴포넌트
function StatBox({
  icon,
  label,
  value,
  valueColor,
  colors,
}: {
  icon: string;
  label: string;
  value: string;
  valueColor?: string;
  colors: { primary: string; background: string; text: string };
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="rounded-xl p-3 text-center"
      style={{ background: "#FFFFFF", border: `1px solid ${colors.primary}20` }}
    >
      <span className="text-xl">{icon}</span>
      <p className="text-xs mt-1 opacity-70" style={{ color: colors.text }}>
        {label}
      </p>
      <p
        className="text-lg font-bold"
        style={{ color: valueColor || colors.primary }}
      >
        {value}
      </p>
    </motion.div>
  );
}
