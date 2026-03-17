"use client";

import { motion } from "framer-motion";
import { Users, Sparkles, Target, TrendingUp } from "lucide-react";

interface StatCardsProps {
  activeCharacters: number;
  onlineStudents: number;
  missionCompletionRate: number;
  isLoading?: boolean;
}

export function StatCards({
  activeCharacters,
  onlineStudents,
  missionCompletionRate,
  isLoading = false,
}: StatCardsProps) {
  const stats = [
    {
      label: "진행 중인 캐릭터",
      value: activeCharacters,
      suffix: "개",
      icon: Sparkles,
      color: "from-blue-500 to-indigo-600",
      bgColor: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      label: "현재 접속 학생",
      value: onlineStudents,
      suffix: "명",
      icon: Users,
      color: "from-emerald-500 to-teal-600",
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-600",
    },
    {
      label: "미션 완료율",
      value: missionCompletionRate,
      suffix: "%",
      icon: Target,
      color: "from-violet-500 to-purple-600",
      bgColor: "bg-violet-50",
      textColor: "text-violet-600",
      showProgress: true,
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100"
          >
            <div className="animate-pulse">
              <div className="h-4 w-24 bg-gray-200 rounded mb-4" />
              <div className="h-12 w-32 bg-gray-200 rounded mb-2" />
              <div className="h-2 w-full bg-gray-100 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 hover:shadow-lg hover:border-gray-200 transition-all duration-300"
        >
          <div className="flex items-start justify-between mb-4">
            <p className="text-sm font-medium text-gray-500">{stat.label}</p>
            <div className={`p-2.5 rounded-xl ${stat.bgColor}`}>
              <stat.icon className={`w-5 h-5 ${stat.textColor}`} />
            </div>
          </div>

          <div className="flex items-baseline gap-1 mb-3">
            <motion.span
              className="text-4xl font-bold text-gray-900 tracking-tight"
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.1 + 0.2, type: "spring" }}
            >
              {stat.value.toLocaleString()}
            </motion.span>
            <span className="text-lg font-medium text-gray-400">
              {stat.suffix}
            </span>
          </div>

          {stat.showProgress && (
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className={`h-full bg-gradient-to-r ${stat.color} rounded-full`}
                initial={{ width: 0 }}
                animate={{ width: `${stat.value}%` }}
                transition={{ delay: index * 0.1 + 0.3, duration: 0.8, ease: "easeOut" }}
              />
            </div>
          )}

          {!stat.showProgress && (
            <div className="flex items-center gap-1.5 text-sm text-emerald-600">
              <TrendingUp className="w-4 h-4" />
              <span>정상 운영 중</span>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
