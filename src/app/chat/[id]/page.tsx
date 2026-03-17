"use client";

import { useState, useRef, useEffect, useCallback, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProloguePlayer } from "@/components/chat/ProloguePlayer";
import { generateMockPrologue, type PrologueScene } from "@/lib/expansion";
import { TEMPLATES, type TemplateCategory } from "@/lib/templates";

// 채팅 메시지 타입
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

// 캐릭터 데이터 타입
interface CharacterData {
  id: string;
  name: string;
  category: TemplateCategory;
  topic: string;
  persona: {
    name: string;
    role: string;
    personality: string;
    speech_style?: string;
    speechStyle?: string;
  };
  prologue?: PrologueScene[];
  missions?: {
    step: number;
    title: string;
    description: string;
    goal: string;
  }[];
  first_greeting?: string;
  firstGreeting?: string;
}

// Mock 캐릭터 데이터 (DB 연결 실패 시 사용)
const getMockCharacterData = (id: string): CharacterData => ({
  id,
  name: "세종대왕",
  category: "subject",
  topic: "한글 창제",
  persona: {
    name: "세종대왕",
    role: "조선의 위대한 왕으로서 학생들에게 역사의 지혜를 전합니다",
    personality: "따뜻하고 지혜로우며, 학생의 이야기를 경청하는",
    speech_style: "고풍스러운 존댓말, 너라 호칭",
  },
  first_greeting:
    "반갑구나, 먼 훗날에서 온 그대여.\n나는 세종이니라.\n오늘 내가 들려줄 이야기가 있는데, 들어보겠느냐?",
  missions: [
    {
      step: 1,
      title: "첫 만남",
      description: "캐릭터와 인사를 나누고 오늘의 학습 주제를 확인합니다.",
      goal: "학습 목표를 자신의 말로 설명할 수 있다",
    },
    {
      step: 2,
      title: "깊이 탐구하기",
      description: "핵심 개념에 대해 캐릭터와 대화하며 이해를 넓힙니다.",
      goal: "핵심 개념 3가지를 파악하고 질문할 수 있다",
    },
    {
      step: 3,
      title: "나만의 정리",
      description: "배운 내용을 자신만의 언어로 정리합니다.",
      goal: "오늘 배운 내용을 한 문장으로 요약할 수 있다",
    },
  ],
});

export default function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  // 캐릭터 데이터 상태
  const [character, setCharacter] = useState<CharacterData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 프롤로그 상태
  const [showPrologue, setShowPrologue] = useState(true);
  const [prologueScenes, setPrologueScenes] = useState<PrologueScene[]>([]);

  // 채팅 상태
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 미션 상태
  const [currentMission, setCurrentMission] = useState(1);
  const [missionProgress, setMissionProgress] = useState(0);

  // 캐릭터 데이터 로드
  useEffect(() => {
    async function loadCharacter() {
      try {
        setIsLoading(true);

        // API에서 캐릭터 데이터 로드
        const response = await fetch("/api/characters/" + id);

        if (!response.ok) {
          throw new Error("캐릭터를 찾을 수 없습니다");
        }

        const data = await response.json();

        // API 응답을 CharacterData 형식으로 변환
        const charData: CharacterData = {
          id: data.id,
          name: data.persona?.name || data.name,
          category: data.category as TemplateCategory,
          topic: data.topic,
          persona: data.persona,
          prologue: data.prologue,
          missions: data.missions,
          first_greeting: data.first_greeting,
          firstGreeting: data.first_greeting,
        };

        setCharacter(charData);

        // 프롤로그 설정
        if (data.prologue && data.prologue.length > 0) {
          // DB에서 가져온 프롤로그 사용
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const scenes: PrologueScene[] = data.prologue.map((scene: any) => ({
            sceneNumber: scene.scene_number || scene.sceneNumber,
            sceneType: scene.scene_type || scene.sceneType || "background",
            text: scene.text,
            visualPrompt: scene.visual_prompt || scene.visualPrompt || "",
            textPosition: scene.text_position || scene.textPosition || "bottom",
            mood: scene.mood || "mysterious",
          }));
          setPrologueScenes(scenes);
        } else {
          // Mock 프롤로그 생성
          const scenes = generateMockPrologue(
            charData.category,
            charData.topic,
            charData.name
          );
          setPrologueScenes(scenes);
        }
      } catch (err) {
        console.error("Error loading character:", err);

        // Mock 데이터로 폴백
        const mockData = getMockCharacterData(id);
        setCharacter(mockData);

        const scenes = generateMockPrologue(
          mockData.category,
          mockData.topic,
          mockData.name
        );
        setPrologueScenes(scenes);
      } finally {
        setIsLoading(false);
      }
    }

    loadCharacter();
  }, [id]);

  // 프롤로그 완료 핸들러
  const handlePrologueComplete = useCallback(() => {
    if (!character) return;

    setShowPrologue(false);

    // 첫 인사 메시지 추가
    const greeting =
      character.first_greeting ||
      character.firstGreeting ||
      "안녕하세요! 저는 " + character.persona.name + "입니다.";

    setMessages([
      {
        id: "greeting",
        role: "assistant",
        content: greeting,
        timestamp: new Date(),
      },
    ]);
  }, [character]);

  // 메시지 전송 핸들러
  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || !character) return;

    const userMessage: ChatMessage = {
      id: "user-" + Date.now(),
      role: "user",
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsTyping(true);

    try {
      // AI 채팅 API 호출
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: character.id,
          character: {
            name: character.name,
            category: character.category,
            persona: character.persona,
            missions: character.missions,
          },
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          currentMission,
        }),
      });

      const data = await response.json();

      const aiMessage: ChatMessage = {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: data.content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);

      // 미션 진행도 업데이트
      setMissionProgress((prev) => {
        const newProgress = Math.min(prev + 15, 100);
        if (newProgress === 100 && currentMission < 3) {
          setTimeout(() => {
            setCurrentMission((m) => m + 1);
            setMissionProgress(0);
          }, 1000);
        }
        return newProgress;
      });
    } catch (error) {
      console.error("Chat error:", error);

      // 에러 시 기본 응답
      const aiMessage: ChatMessage = {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: "잠시 생각을 정리하고 있어요. 다시 한번 말씀해주시겠어요?",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } finally {
      setIsTyping(false);
    }
  }, [inputValue, character, messages, currentMission]);

  // 스크롤 자동 이동
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full mx-auto mb-6"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <p className="text-white/60">캐릭터를 불러오는 중...</p>
        </motion.div>
      </div>
    );
  }

  // 캐릭터 없음
  if (!character) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/60 text-lg mb-4">
            {error || "캐릭터를 찾을 수 없습니다"}
          </p>
          <a
            href="/"
            className="text-blue-400 hover:text-blue-300 transition-colors"
          >
            홈으로 돌아가기
          </a>
        </div>
      </div>
    );
  }

  const template = TEMPLATES[character.category];

  // 프롤로그 표시
  if (showPrologue && prologueScenes.length > 0) {
    return (
      <ProloguePlayer scenes={prologueScenes} onComplete={handlePrologueComplete} />
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Header with Mission Progress */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-100 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                <span className="text-xl">{template?.icon || "📚"}</span>
              </div>
              <div>
                <h1 className="font-bold text-gray-900">{character.name}</h1>
                <p className="text-xs text-gray-500">
                  {template?.name || character.category} · 학습 세션 진행 중
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full font-medium">
                미션 {currentMission}/3
              </span>
            </div>
          </div>

          {/* Mission Progress Bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: missionProgress + "%" }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
            <span className="text-xs text-gray-500 w-10 text-right font-medium">
              {missionProgress}%
            </span>
          </div>

          {/* Current Mission */}
          {character.missions && character.missions[currentMission - 1] && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 p-3 bg-blue-50 rounded-xl"
            >
              <p className="text-sm text-blue-800">
                <span className="font-semibold">
                  미션 {currentMission}:{" "}
                  {character.missions[currentMission - 1].title}
                </span>
                {" - "}
                {character.missions[currentMission - 1].description}
              </p>
            </motion.div>
          )}
        </div>
      </header>

      {/* Chat Messages */}
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={"flex gap-3 " + (message.role === "user" ? "justify-end" : "")}
              >
                {message.role === "assistant" && (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-md">
                    <span className="text-sm">{template?.icon || "📚"}</span>
                  </div>
                )}
                <div
                  className={"rounded-2xl p-4 max-w-[80%] " + (
                    message.role === "user"
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-tr-md shadow-lg"
                      : "bg-white shadow-md rounded-tl-md border border-gray-100"
                  )}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing Indicator */}
          <AnimatePresence>
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-md">
                  <span className="text-sm">{template?.icon || "📚"}</span>
                </div>
                <div className="bg-white shadow-md rounded-2xl rounded-tl-md p-4 border border-gray-100">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 bg-blue-400 rounded-full"
                        animate={{ y: [0, -6, 0] }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: i * 0.15,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Chat Input */}
      <footer className="bg-white/80 backdrop-blur-xl border-t border-gray-100 px-6 py-4 sticky bottom-0">
        <div className="max-w-3xl mx-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="메시지를 입력하세요..."
              className="flex-1 h-12 px-5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all text-gray-900 placeholder:text-gray-400"
              disabled={isTyping}
            />
            <motion.button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="h-12 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium disabled:opacity-50 transition-all shadow-lg shadow-blue-500/25"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              전송
            </motion.button>
          </form>
        </div>
      </footer>
    </div>
  );
}
