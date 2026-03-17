"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Plus,
  RefreshCw,
  Gamepad2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GNB } from "@/components/layout/GNB";
import { StatCards } from "@/components/admin/StatCards";
import { CharacterGrid } from "@/components/admin/CharacterGrid";
import { StudentTable, type Student } from "@/components/admin/StudentTable";
import { StudentDetailDrawer } from "@/components/admin/StudentDetailDrawer";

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
  totalSessions?: number;
  activeStudents?: number;
}

interface Stats {
  activeCharacters: number;
  onlineStudents: number;
  missionCompletionRate: number;
}

interface ChatMessage {
  id: string;
  role: "student" | "ai";
  content: string;
  timestamp: Date;
}

interface AIAnalysis {
  emotionalState: string;
  engagementLevel: number;
  learningProgress: string;
  recommendations: string[];
}

type TabType = "overview" | "characters" | "students";

export default function AdminPage() {
  // 탭 상태
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // 데이터 상태
  const [stats, setStats] = useState<Stats | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // 로딩 상태
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingCharacters, setIsLoadingCharacters] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);

  // 학생 상세 상태
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [aiAnalysis, setAIAnalysis] = useState<AIAnalysis | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // 통계 로드
  const loadStats = useCallback(async () => {
    try {
      setIsLoadingStats(true);
      const response = await fetch("/api/admin/stats");
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  // 캐릭터 로드
  const loadCharacters = useCallback(async () => {
    try {
      setIsLoadingCharacters(true);
      const response = await fetch("/api/characters");
      const data = await response.json();

      // Mock 통계 추가
      const withStats = (data || []).map((char: Character) => ({
        ...char,
        totalSessions: Math.floor(Math.random() * 50) + 10,
        activeStudents: Math.floor(Math.random() * 10),
      }));

      setCharacters(withStats);
    } catch (error) {
      console.error("Failed to load characters:", error);
    } finally {
      setIsLoadingCharacters(false);
    }
  }, []);

  // 학생 로드
  const loadStudents = useCallback(async () => {
    try {
      setIsLoadingStudents(true);
      const response = await fetch("/api/admin/students");
      const data = await response.json();

      // Date 변환
      const withDates = (data || []).map((student: Student & { lastActivity: string }) => ({
        ...student,
        lastActivity: new Date(student.lastActivity),
      }));

      setStudents(withDates);
    } catch (error) {
      console.error("Failed to load students:", error);
    } finally {
      setIsLoadingStudents(false);
    }
  }, []);

  // 초기 로드
  useEffect(() => {
    loadStats();
    loadCharacters();
    loadStudents();
  }, [loadStats, loadCharacters, loadStudents]);

  // 새로고침
  const handleRefresh = () => {
    loadStats();
    loadCharacters();
    loadStudents();
  };

  // 캐릭터 배포 토글
  const handleTogglePublish = async (id: string, publish: boolean) => {
    try {
      if (publish) {
        await fetch(`/api/characters/${id}/publish`, { method: "POST" });
      } else {
        await fetch(`/api/characters/${id}/publish`, { method: "DELETE" });
      }
      loadCharacters();
      loadStats();
    } catch (error) {
      console.error("Failed to toggle publish:", error);
    }
  };

  // 캐릭터 삭제
  const handleDeleteCharacter = async (id: string) => {
    if (!confirm("정말 이 캐릭터를 삭제하시겠습니까?")) return;

    try {
      await fetch(`/api/characters/${id}`, { method: "DELETE" });
      loadCharacters();
      loadStats();
    } catch (error) {
      console.error("Failed to delete character:", error);
    }
  };

  // 링크 복사
  const handleCopyLink = (accessCode: string) => {
    const url = `${window.location.origin}/chat/${accessCode}`;
    navigator.clipboard.writeText(url);
  };

  // 학생 선택
  const handleSelectStudent = async (student: Student) => {
    setSelectedStudent(student);
    setIsDrawerOpen(true);

    try {
      const response = await fetch(`/api/admin/students/${student.id}`);
      const data = await response.json();

      setChatHistory(
        data.chatHistory.map((msg: ChatMessage & { timestamp: string }) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }))
      );
      setAIAnalysis(data.aiAnalysis);
    } catch (error) {
      console.error("Failed to load student detail:", error);
    }
  };

  // 학생 액션
  const handleStudentAction = async (action: string, data?: Record<string, unknown>) => {
    if (!selectedStudent) return;

    try {
      await fetch(`/api/admin/students/${selectedStudent.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, data }),
      });

      // 성공 알림 (나중에 toast로 변경 가능)
      alert("작업이 완료되었습니다.");
    } catch (error) {
      console.error("Failed to perform action:", error);
    }
  };

  const tabs = [
    { id: "overview" as const, label: "개요", icon: LayoutDashboard },
    { id: "characters" as const, label: "캐릭터 관리", icon: Sparkles },
    { id: "students" as const, label: "학생 모니터링", icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <GNB />

      {/* Main */}
      <main className="pt-24 pb-12 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <h1 className="text-2xl font-bold text-gray-900">프로젝트 관리</h1>
              <p className="text-gray-500 mt-1">
                내 캐릭터와 학생 활동을 관리하세요
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="rounded-xl gap-2"
                onClick={handleRefresh}
              >
                <RefreshCw className="w-4 h-4" />
                새로고침
              </Button>
              <Button
                variant="outline"
                className="rounded-xl gap-2"
                onClick={() => (window.location.href = "/admin/party")}
              >
                <Gamepad2 className="w-4 h-4" />
                파티챗
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 rounded-xl gap-2"
                onClick={() => (window.location.href = "/builder")}
              >
                <Plus className="w-4 h-4" />
                새 캐릭터
              </Button>
            </div>
          </motion.div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "overview" && (
              <div className="space-y-8">
                {/* Stats */}
                <StatCards
                  activeCharacters={stats?.activeCharacters || 0}
                  onlineStudents={stats?.onlineStudents || 0}
                  missionCompletionRate={stats?.missionCompletionRate || 0}
                  isLoading={isLoadingStats}
                />

                {/* Characters Preview */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">내 캐릭터</h2>
                    <button
                      onClick={() => setActiveTab("characters")}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      전체 보기
                    </button>
                  </div>
                  <CharacterGrid
                    characters={characters.slice(0, 3)}
                    isLoading={isLoadingCharacters}
                    onTogglePublish={handleTogglePublish}
                    onEdit={(id) => console.log("Edit", id)}
                    onDelete={handleDeleteCharacter}
                    onCopyLink={handleCopyLink}
                  />
                </div>

                {/* Students Preview */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">실시간 학생 활동</h2>
                    <button
                      onClick={() => setActiveTab("students")}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      전체 보기
                    </button>
                  </div>
                  <StudentTable
                    students={students.slice(0, 5)}
                    isLoading={isLoadingStudents}
                    onSelectStudent={handleSelectStudent}
                    selectedStudentId={selectedStudent?.id}
                  />
                </div>
              </div>
            )}

            {activeTab === "characters" && (
              <CharacterGrid
                characters={characters}
                isLoading={isLoadingCharacters}
                onTogglePublish={handleTogglePublish}
                onEdit={(id) => console.log("Edit", id)}
                onDelete={handleDeleteCharacter}
                onCopyLink={handleCopyLink}
              />
            )}

            {activeTab === "students" && (
              <StudentTable
                students={students}
                isLoading={isLoadingStudents}
                onSelectStudent={handleSelectStudent}
                selectedStudentId={selectedStudent?.id}
              />
            )}
          </motion.div>
        </div>
      </main>

      {/* Student Detail Drawer */}
      <StudentDetailDrawer
        student={selectedStudent}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedStudent(null);
        }}
        chatHistory={chatHistory}
        aiAnalysis={aiAnalysis}
        onForceMissionComplete={() => handleStudentAction("complete_mission")}
        onResetConversation={() => handleStudentAction("reset_conversation")}
        onSendFeedback={(message) =>
          handleStudentAction("send_feedback", { message })
        }
      />
    </div>
  );
}
