"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  BarChart3,
  Link2,
  Users,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface Character {
  id: string;
  name: string;
  category: string;
  topic: string;
  persona: {
    name: string;
    role: string;
  };
  is_published: boolean;
  access_code: string | null;
  created_at: string;
  // Mock stats
  totalSessions?: number;
  activeStudents?: number;
}

interface CharacterGridProps {
  characters: Character[];
  isLoading?: boolean;
  onTogglePublish: (id: string, publish: boolean) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCopyLink: (accessCode: string) => void;
}

const categoryIcons: Record<string, string> = {
  subject: "📚",
  sel: "💝",
  speech: "🎤",
  booktalk: "📖",
  career: "🚀",
  mate: "🤝",
};

const categoryNames: Record<string, string> = {
  subject: "교과 학습",
  sel: "사회정서학습",
  speech: "수행평가/스피치",
  booktalk: "독서/서사",
  career: "진로 탐색",
  mate: "학습 메이트",
};

export function CharacterGrid({
  characters,
  isLoading = false,
  onTogglePublish,
  onEdit,
  onDelete,
  onCopyLink,
}: CharacterGridProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
          >
            <div className="animate-pulse">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-gray-200" />
                <div className="flex-1">
                  <div className="h-5 w-24 bg-gray-200 rounded mb-2" />
                  <div className="h-3 w-32 bg-gray-100 rounded" />
                </div>
              </div>
              <div className="h-4 w-full bg-gray-100 rounded mb-4" />
              <div className="flex justify-between">
                <div className="h-8 w-20 bg-gray-100 rounded-full" />
                <div className="h-8 w-8 bg-gray-100 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (characters.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center"
      >
        <div className="w-20 h-20 rounded-3xl bg-gray-100 flex items-center justify-center mx-auto mb-6">
          <MessageCircle className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          아직 캐릭터가 없어요
        </h3>
        <p className="text-gray-500 mb-6">
          AI 캐릭터를 만들어 학생들과 대화를 시작해보세요
        </p>
        <Button
          className="bg-blue-600 hover:bg-blue-700 rounded-xl px-6"
          onClick={() => (window.location.href = "/builder")}
        >
          캐릭터 만들기
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <AnimatePresence>
        {characters.map((character, index) => (
          <motion.div
            key={character.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:border-gray-200 transition-all duration-300 group"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl shadow-lg shadow-blue-500/20">
                  {categoryIcons[character.category] || "📚"}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {character.persona?.name || character.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {categoryNames[character.category] || character.category}
                  </p>
                </div>
              </div>

              {/* Menu Button */}
              <div className="relative">
                <button
                  onClick={() =>
                    setOpenMenuId(openMenuId === character.id ? null : character.id)
                  }
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <MoreHorizontal className="w-5 h-5 text-gray-400" />
                </button>

                <AnimatePresence>
                  {openMenuId === character.id && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-10"
                    >
                      <button
                        onClick={() => {
                          onEdit(character.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left text-sm text-gray-700"
                      >
                        <Pencil className="w-4 h-4" />
                        수정하기
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left text-sm text-gray-700"
                      >
                        <BarChart3 className="w-4 h-4" />
                        통계 보기
                      </button>
                      {character.access_code && (
                        <button
                          onClick={() => {
                            onCopyLink(character.access_code!);
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left text-sm text-gray-700"
                        >
                          <Link2 className="w-4 h-4" />
                          링크 복사
                        </button>
                      )}
                      <div className="h-px bg-gray-100 my-2" />
                      <button
                        onClick={() => {
                          onDelete(character.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 text-left text-sm text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                        삭제하기
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Topic */}
            <p className="text-sm text-gray-600 mb-4 line-clamp-2">
              {character.topic}
            </p>

            {/* Stats */}
            <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>{character.activeStudents || 0}명 활성</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" />
                <span>{character.totalSessions || 0}회 대화</span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {character.is_published ? (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                    Draft
                  </span>
                )}
                {character.access_code && (
                  <button
                    onClick={() => onCopyLink(character.access_code!)}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {character.access_code}
                  </button>
                )}
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => onTogglePublish(character.id, !character.is_published)}
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  character.is_published ? "bg-emerald-500" : "bg-gray-200"
                }`}
              >
                <motion.div
                  className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ left: character.is_published ? 26 : 4 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
