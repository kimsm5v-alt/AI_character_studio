"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Users,
  Clock,
  Play,
  Pause,
  Trash2,
  Copy,
  Eye,
  Beaker,
  Coins,
  Scroll,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GNB } from "@/components/layout/GNB";
import type { PartyRoom, PartyTheme, PartyStats } from "@/lib/party/types";
import { THEME_CONFIGS, THEME_SCENARIOS } from "@/lib/party/types";

export default function AdminPartyPage() {
  const [rooms, setRooms] = useState<PartyRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<PartyTheme | null>(null);
  const [roomTitle, setRoomTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // 방 목록 로드
  const loadRooms = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/party/rooms");
      const data = await response.json();
      setRooms(data || []);
    } catch (error) {
      console.error("Failed to load rooms:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // 방 생성
  const handleCreateRoom = async () => {
    if (!selectedTheme || !roomTitle.trim()) return;

    setIsCreating(true);
    try {
      const response = await fetch("/api/party/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: roomTitle,
          template_type: selectedTheme,
        }),
      });

      if (response.ok) {
        setShowCreateModal(false);
        setSelectedTheme(null);
        setRoomTitle("");
        loadRooms();
      }
    } catch (error) {
      console.error("Failed to create room:", error);
    } finally {
      setIsCreating(false);
    }
  };

  // 방 상태 변경
  const handleStatusChange = async (roomId: string, status: "READY" | "PROGRESS" | "END") => {
    try {
      await fetch(`/api/party/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      loadRooms();
    } catch (error) {
      console.error("Failed to update room:", error);
    }
  };

  // 방 삭제
  const handleDeleteRoom = async (roomId: string) => {
    if (!confirm("정말 이 방을 삭제하시겠습니까?")) return;

    try {
      await fetch(`/api/party/rooms/${roomId}`, { method: "DELETE" });
      loadRooms();
    } catch (error) {
      console.error("Failed to delete room:", error);
    }
  };

  // 링크 복사
  const copyAccessLink = (accessCode: string) => {
    const url = `${window.location.origin}/party/${accessCode}`;
    navigator.clipboard.writeText(url);
    alert("링크가 복사되었습니다!");
  };

  const themeIcons: Record<PartyTheme, React.ReactNode> = {
    SCIENCE: <Beaker className="w-6 h-6" />,
    ECONOMY: <Coins className="w-6 h-6" />,
    HISTORY: <Scroll className="w-6 h-6" />,
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <GNB />

      {/* Main Content */}
      <main className="pt-24 pb-12 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto mb-8">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-2xl font-bold text-gray-900">파티챗 관리</h1>
              <p className="text-gray-500 mt-1">협동 학습 퀘스트를 개설하고 관리하세요</p>
            </div>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2"
            >
              <Plus className="w-4 h-4" />
              새 퀘스트 개설
            </Button>
          </motion.div>
        </div>
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 animate-pulse">
                  <div className="h-12 w-12 bg-gray-200 rounded-2xl mb-4" />
                  <div className="h-5 w-32 bg-gray-200 rounded mb-2" />
                  <div className="h-4 w-48 bg-gray-100 rounded" />
                </div>
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="w-24 h-24 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Users className="w-12 h-12 text-gray-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                아직 파티챗이 없어요
              </h2>
              <p className="text-gray-500 mb-8">
                새로운 퀘스트를 개설해서 학생들과 함께 시작해보세요
              </p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2"
              >
                <Plus className="w-4 h-4" />
                첫 퀘스트 만들기
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {rooms.map((room, index) => {
                  const config = THEME_CONFIGS[room.template_type];
                  return (
                    <motion.div
                      key={room.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all"
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
                          style={{
                            background: `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`,
                          }}
                        >
                          {themeIcons[room.template_type]}
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            room.status === "PROGRESS"
                              ? "bg-emerald-100 text-emerald-700"
                              : room.status === "END"
                              ? "bg-gray-100 text-gray-600"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {room.status === "PROGRESS"
                            ? "진행 중"
                            : room.status === "END"
                            ? "종료됨"
                            : "대기 중"}
                        </span>
                      </div>

                      {/* Info */}
                      <h3 className="font-semibold text-gray-900 mb-1">
                        {room.title}
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">{config.name}</p>

                      {/* Access Code */}
                      <div className="flex items-center gap-2 mb-4 p-3 bg-gray-50 rounded-xl">
                        <span className="text-sm text-gray-500">접근 코드:</span>
                        <span className="font-mono font-bold text-gray-900">
                          {room.access_code}
                        </span>
                        <button
                          onClick={() => copyAccessLink(room.access_code)}
                          className="ml-auto p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                          <Copy className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        {room.status === "READY" && (
                          <Button
                            size="sm"
                            className="flex-1 rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => handleStatusChange(room.id, "PROGRESS")}
                          >
                            <Play className="w-4 h-4" />
                            시작
                          </Button>
                        )}
                        {room.status === "PROGRESS" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1 rounded-xl gap-1.5"
                              onClick={() => handleStatusChange(room.id, "END")}
                            >
                              <Pause className="w-4 h-4" />
                              종료
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1 rounded-xl gap-1.5 bg-blue-600 hover:bg-blue-700"
                              asChild
                            >
                              <Link href={`/admin/party/${room.id}`}>
                                <Eye className="w-4 h-4" />
                                관전
                              </Link>
                            </Button>
                          </>
                        )}
                        {room.status === "END" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 rounded-xl gap-1.5 text-red-600 hover:bg-red-50"
                            onClick={() => handleDeleteRoom(room.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                            삭제
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                새 퀘스트 개설
              </h2>

              {/* Theme Selection */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-3">
                  테마 선택
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {(["SCIENCE", "ECONOMY", "HISTORY"] as PartyTheme[]).map(
                    (theme) => {
                      const config = THEME_CONFIGS[theme];
                      const isSelected = selectedTheme === theme;
                      return (
                        <button
                          key={theme}
                          onClick={() => {
                            setSelectedTheme(theme);
                            setRoomTitle(THEME_SCENARIOS[theme].title);
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all text-center ${
                            isSelected
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div
                            className="w-12 h-12 rounded-xl mx-auto mb-2 flex items-center justify-center text-2xl"
                            style={{
                              background: config.colors.background,
                            }}
                          >
                            {config.icon}
                          </div>
                          <p className="font-medium text-gray-900 text-sm">
                            {config.name}
                          </p>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Title Input */}
              {selectedTheme && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6"
                >
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    퀘스트 제목
                  </label>
                  <input
                    type="text"
                    value={roomTitle}
                    onChange={(e) => setRoomTitle(e.target.value)}
                    placeholder="예: 화학 수사대 미션"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    {THEME_CONFIGS[selectedTheme].description}
                  </p>
                </motion.div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 rounded-xl"
                  onClick={() => setShowCreateModal(false)}
                >
                  취소
                </Button>
                <Button
                  className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700"
                  disabled={!selectedTheme || !roomTitle.trim() || isCreating}
                  onClick={handleCreateRoom}
                >
                  {isCreating ? "생성 중..." : "퀘스트 개설"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
