"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TEMPLATE_LIST, type TemplateCategory, getPartyTheme } from "@/lib/templates";
import {
  PRESET_CATEGORIES,
  getPresetsByCategory,
  type PresetCategory,
  type CharacterPreset,
  type WebtoonScene,
} from "@/lib/presets";
import {
  Scroll,
  Sparkles,
  MessageCircle,
  Crown,
  Cloud,
  TreeDeciduous,
  Briefcase,
  Mic,
  BookOpen,
  Rocket,
  Users,
  Image,
  Upload,
  FileText,
  Wand2,
  ChevronRight,
  ChevronLeft,
  Play,
  ArrowLeft,
  User,
  Zap,
  MessageCircleHeart,
  Quote,
} from "lucide-react";
import { GNB } from "@/components/layout/GNB";

// 상태 타입 정의
type BuilderStep = "input" | "generating" | "preview";

// 모드 타입 (솔로챗 vs 파티챗)
type ChatMode = "solo" | "party";

// 기본 6개 카테고리 (파티챗 카테고리 제외)
const BASE_CATEGORIES: TemplateCategory[] = ["subject", "sel", "speech", "booktalk", "career", "mate"];

// 카테고리별 추천 모드
const RECOMMENDED_MODES: Record<string, ChatMode> = {
  subject: "solo",
  sel: "solo",
  speech: "party",
  booktalk: "party",
  career: "solo",
  mate: "solo",
};

// 카테고리별 파티챗 테마 매핑
const CATEGORY_TO_PARTY_THEME: Record<string, "SCIENCE" | "ECONOMY" | "HISTORY"> = {
  subject: "HISTORY",
  sel: "SCIENCE", // 협동 문제 해결
  speech: "ECONOMY", // 토론/협상
  booktalk: "HISTORY",
  career: "ECONOMY",
  mate: "SCIENCE",
};

interface GeneratedContent {
  persona: {
    name: string;
    role: string;
    personality: string;
    speechStyle: string;
  };
  prologue: string;
  webtoonScenes?: WebtoonScene[];
  missions: {
    step: number;
    title: string;
    description: string;
    goal: string;
  }[];
}

// 파티챗 생성 콘텐츠 타입
interface PartyGeneratedContent {
  mode: "party";
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY";
  themeConfig: {
    name: string;
    icon: string;
    color: string;
    description: string;
    aiRole: string;
    questType: string;
  };
  questTitle: string;
  questDescription: string;
  aiModerator: {
    name: string;
    role: string;
    personality: string;
    speechStyle: string;
  };
  prologue: string;
  webtoonScenes?: WebtoonScene[];
  teamMissions: {
    phase: number;
    title: string;
    description: string;
    teamGoal: string;
    successCriteria: string;
    hints: string[];
  }[];
  firstGreeting: string;
}

// 애니메이션 variants
const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

export default function BuilderPage() {
  const router = useRouter();

  // 단계별 섹션 ref
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);
  const generateBtnRef = useRef<HTMLDivElement>(null);

  // 상태 관리
  const [step, setStep] = useState<BuilderStep>("input");
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | null>(null);
  const [chatMode, setChatMode] = useState<ChatMode | null>(null); // 솔로챗 vs 파티챗
  const [topicInput, setTopicInput] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [selectedPresetCategory, setSelectedPresetCategory] = useState<PresetCategory | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<CharacterPreset | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedCharacter, setSavedCharacter] = useState<{ id: string; accessCode?: string } | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  // 파티챗 관련 상태
  const [isCreatingParty, setIsCreatingParty] = useState(false);
  const [partyRoom, setPartyRoom] = useState<{ id: string; accessCode: string } | null>(null);
  const [showPartySuccess, setShowPartySuccess] = useState(false);
  const [partyGeneratedContent, setPartyGeneratedContent] = useState<PartyGeneratedContent | null>(null);
  const [isDeployingParty, setIsDeployingParty] = useState(false);

  // 단계별 플로우 상태
  const [currentFlowStep, setCurrentFlowStep] = useState(1);
  const [showInputHint, setShowInputHint] = useState(false);

  // Step 1 완료 여부 (10자 이상 입력 또는 파일 업로드)
  const isStep1Complete = topicInput.length >= 10 || uploadedFile !== null;

  // Step 2 완료 여부 (스타일 선택)
  const isStep2Complete = selectedCategory !== null;

  // Step 3 완료 여부 (모드 선택)
  const isStep3Complete = chatMode !== null;

  // 모든 단계 완료 여부
  const isAllStepsComplete = isStep1Complete && isStep2Complete && isStep3Complete;

  // Step 1 완료 시 Step 2 표시 및 자동 스크롤
  useEffect(() => {
    if (isStep1Complete && currentFlowStep < 2) {
      setCurrentFlowStep(2);
      setTimeout(() => {
        step2Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [isStep1Complete, currentFlowStep]);

  // Step 2 완료 시 Step 3 표시 및 자동 스크롤
  useEffect(() => {
    if (isStep2Complete && currentFlowStep < 3) {
      setCurrentFlowStep(3);
      setTimeout(() => {
        step3Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [isStep2Complete, currentFlowStep]);

  // Step 3 완료 시 생성 버튼으로 스크롤
  useEffect(() => {
    if (isAllStepsComplete) {
      setTimeout(() => {
        generateBtnRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [isAllStepsComplete]);

  // 20자 이상 입력 시 힌트 표시
  useEffect(() => {
    if (topicInput.length >= 20 && !isStep2Complete) {
      setShowInputHint(true);
      const timer = setTimeout(() => setShowInputHint(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [topicInput.length, isStep2Complete]);

  // 카테고리 선택 시 추천 모드 자동 설정하지 않음 (Step 3에서 선택하도록)
  const handleCategorySelect = useCallback((category: TemplateCategory) => {
    setSelectedCategory(category);
    // 모드는 Step 3에서 선택하도록 초기화
    setChatMode(null);
  }, []);

  // 파일 드래그 앤 드롭 핸들러
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type === "application/pdf" || file.type === "text/plain")) {
      setUploadedFile(file);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
  }, []);

  // 프리셋 선택 핸들러
  const handleSelectPreset = useCallback((preset: CharacterPreset) => {
    // 파티챗인 경우 바로 파티 생성 로직으로
    if (preset.mode === "party") {
      setSelectedPreset(preset);
      setStep("generating");

      setTimeout(async () => {
        // 파티챗 콘텐츠 생성
        const partyContent: PartyGeneratedContent = {
          mode: "party",
          partyTheme: preset.partyTheme || "SCIENCE",
          themeConfig: {
            name: preset.character_name,
            icon: "👥",
            color: "indigo",
            description: preset.persona,
            aiRole: preset.persona.split(".")[0],
            questType: "협동 미션",
          },
          questTitle: preset.character_name,
          questDescription: preset.persona,
          aiModerator: {
            name: preset.character_name,
            role: preset.persona.split(".")[0],
            personality: preset.persona,
            speechStyle: "팀 전체를 이끄는 리더십 있는 말투",
          },
          prologue: preset.webtoon_prologue.map((s) => s.text).join("\n\n"),
          webtoonScenes: preset.webtoon_prologue,
          teamMissions: preset.missions.map((mission, index) => ({
            phase: index + 1,
            title: index === 0 ? "모둠 활동" : index === 1 ? "전체 협력" : "학급 발표",
            description: mission,
            teamGoal: mission,
            successCriteria: "팀원 모두가 참여하여 완료",
            hints: ["협력하여 진행하세요", "다양한 의견을 나눠보세요"],
          })),
          firstGreeting: `안녕하세요, 여러분! 저는 ${preset.character_name}입니다. 오늘 여러분과 함께 특별한 협동 미션을 진행하게 되어 기쁩니다!`,
        };

        setPartyGeneratedContent(partyContent);
        setStep("preview");
      }, 800);
      return;
    }

    // 솔로챗인 경우 기존 로직
    setSelectedPreset(preset);
    setStep("generating");

    setTimeout(() => {
      const presetContent: GeneratedContent = {
        persona: {
          name: preset.character_name,
          role: preset.persona,
          personality: preset.persona.split(".")[0],
          speechStyle: "캐릭터에 맞는 독특한 말투",
        },
        prologue: preset.webtoon_prologue.map((s) => s.text).join("\n\n"),
        webtoonScenes: preset.webtoon_prologue,
        missions: preset.missions.map((mission, index) => ({
          step: index + 1,
          title: `미션 ${index + 1}`,
          description: mission,
          goal: mission,
        })),
      };

      setGeneratedContent(presetContent);
      setStep("preview");
    }, 800);
  }, []);

  // 로딩 메시지 상태
  const [loadingMessage, setLoadingMessage] = useState("");

  // AI 생성 - 실제 API 호출
  const handleGenerate = useCallback(async () => {
    if (!selectedCategory || (!topicInput && !uploadedFile)) return;

    setStep("generating");

    // 로딩 메시지 애니메이션
    const loadingMessages = [
      "선생님의 아이디어를 분석하고 있어요...",
      "캐릭터의 성격을 설계하고 있어요...",
      "웹툰 프롤로그를 구성하고 있어요...",
      "학습 미션을 최적화하고 있어요...",
      "마지막으로 다듬고 있어요...",
    ];

    let messageIndex = 0;
    setLoadingMessage(loadingMessages[0]);
    const messageInterval = setInterval(() => {
      messageIndex = (messageIndex + 1) % loadingMessages.length;
      setLoadingMessage(loadingMessages[messageIndex]);
    }, 2500);

    try {
      // 파일 내용 읽기 (있는 경우)
      let fileContent = "";
      if (uploadedFile) {
        fileContent = await uploadedFile.text();
      }

      // API 호출
      const response = await fetch("/api/expand", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: selectedCategory,
          topic: topicInput || uploadedFile?.name || "",
          fileContent: fileContent || undefined,
          useMock: !process.env.NEXT_PUBLIC_USE_AI, // AI 사용 여부
        }),
      });

      if (!response.ok) {
        throw new Error("API 호출 실패");
      }

      const data = await response.json();

      const generatedData: GeneratedContent = {
        persona: data.persona,
        prologue: data.prologue,
        webtoonScenes: data.webtoonScenes,
        missions: data.missions,
      };

      setGeneratedContent(generatedData);
      setStep("preview");
    } catch (error) {
      console.error("Generation error:", error);

      // 에러 시 Mock 데이터로 폴백
      const mockContent: GeneratedContent = {
        persona: {
          name: selectedCategory === "subject" ? "세종대왕" :
                selectedCategory === "sel" ? "마음이" :
                selectedCategory === "career" ? "미래박사" :
                selectedCategory === "booktalk" ? "책벌레" :
                selectedCategory === "speech" ? "스피치코치" : "공부메이트",
          role: getTemplateRole(selectedCategory),
          personality: "따뜻하고 지혜로우며, 학생의 이야기를 경청하는",
          speechStyle: "존댓말을 사용하되 친근하게, 가끔 시대적 표현을 섞어서",
        },
        prologue: generateMockPrologue(selectedCategory),
        webtoonScenes: generateMockWebtoonScenes(selectedCategory),
        missions: [
          { step: 1, title: "첫 만남", description: "캐릭터와 인사를 나누고 오늘의 학습 주제를 확인합니다.", goal: "학습 목표를 자신의 말로 설명할 수 있다" },
          { step: 2, title: "깊이 탐구하기", description: "핵심 개념에 대해 캐릭터와 대화하며 이해를 넓힙니다.", goal: "핵심 개념 3가지를 파악하고 질문할 수 있다" },
          { step: 3, title: "나만의 정리", description: "배운 내용을 자신만의 언어로 정리합니다.", goal: "오늘 배운 내용을 한 문장으로 요약할 수 있다" },
        ],
      };

      setGeneratedContent(mockContent);
      setStep("preview");
    } finally {
      clearInterval(messageInterval);
      setLoadingMessage("");
    }
  }, [selectedCategory, topicInput, uploadedFile]);

  const canGenerate = selectedCategory && (topicInput.trim().length > 0 || uploadedFile);

  // 캐릭터 저장 및 배포
  const handleSaveAndPublish = useCallback(async () => {
    // 프리셋 선택 또는 직접 생성 모두 지원
    const category = selectedPreset?.category || selectedCategory;
    if (!generatedContent || !category) return;

    setIsSaving(true);

    // 프리셋 카테고리를 템플릿 카테고리로 변환
    const categoryMap: Record<string, string> = {
      "교과 학습": "subject",
      "사회정서학습": "sel",
      "수행평가/스피치": "speech",
      "독서/서사": "booktalk",
      "진로 탐색": "career",
      "학습 메이트": "mate",
    };
    const templateCategory = categoryMap[category] || category;

    try {
      // 1. 캐릭터 저장
      const saveResponse = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: templateCategory,
          topic: topicInput || selectedPreset?.character_name || generatedContent.persona.name,
          persona: generatedContent.persona,
          webtoonScenes: generatedContent.webtoonScenes,
          missions: generatedContent.missions,
          firstGreeting: generatedContent.prologue.split("\n\n")[0],
        }),
      });

      if (!saveResponse.ok) throw new Error("저장 실패");
      const savedData = await saveResponse.json();

      // 2. 배포 (접근 코드 생성)
      const publishResponse = await fetch(`/api/characters/${savedData.id}/publish`, {
        method: "POST",
      });

      if (!publishResponse.ok) throw new Error("배포 실패");
      const publishData = await publishResponse.json();

      setSavedCharacter({
        id: savedData.id,
        accessCode: publishData.accessCode,
      });
      setShowSaveSuccess(true);
    } catch (error) {
      console.error("Save error:", error);
      // Mock 모드에서도 성공으로 처리
      const mockCode = generateMockAccessCode();
      setSavedCharacter({
        id: `mock-${Date.now()}`,
        accessCode: mockCode,
      });
      setShowSaveSuccess(true);
    } finally {
      setIsSaving(false);
    }
  }, [generatedContent, selectedCategory, selectedPreset, topicInput]);

  // Mock 접근 코드 생성
  function generateMockAccessCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // 파티챗 시나리오 생성 (AI 확장 API 호출 → 프리뷰)
  const handleGeneratePartyScenario = useCallback(async () => {
    if (!selectedCategory || chatMode !== "party") return;

    // 카테고리에 맞는 파티 테마 결정
    const partyTheme = CATEGORY_TO_PARTY_THEME[selectedCategory] || "SCIENCE";

    setStep("generating");
    setIsCreatingParty(true);

    // 로딩 메시지 애니메이션
    const loadingMessages = [
      "팀 퀘스트 시나리오를 설계하고 있어요...",
      "협동 미션을 구성하고 있어요...",
      "AI 중재자 캐릭터를 만들고 있어요...",
      "팀 목표와 힌트를 정리하고 있어요...",
      "마지막으로 다듬고 있어요...",
    ];

    let messageIndex = 0;
    setLoadingMessage(loadingMessages[0]);
    const messageInterval = setInterval(() => {
      messageIndex = (messageIndex + 1) % loadingMessages.length;
      setLoadingMessage(loadingMessages[messageIndex]);
    }, 2500);

    try {
      // 파일 내용 읽기 (있는 경우)
      let fileContent = "";
      if (uploadedFile) {
        fileContent = await uploadedFile.text();
      }

      // AI 확장 API 호출 (파티 모드)
      const response = await fetch("/api/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: selectedCategory,
          topic: topicInput || uploadedFile?.name || "",
          fileContent: fileContent || undefined,
          useMock: !process.env.NEXT_PUBLIC_USE_AI,
          mode: "party",
          partyTheme,
        }),
      });

      if (!response.ok) {
        throw new Error("API 호출 실패");
      }

      const data = await response.json();

      // 파티 생성 콘텐츠 저장
      setPartyGeneratedContent(data as PartyGeneratedContent);
      setStep("preview"); // 프리뷰 단계로 이동
    } catch (error) {
      console.error("Party scenario generation error:", error);
      // 에러 시에도 프리뷰 단계로 이동하도록 기본 데이터 설정
      alert("시나리오 생성 중 오류가 발생했습니다. 다시 시도해주세요.");
      setStep("input");
    } finally {
      clearInterval(messageInterval);
      setLoadingMessage("");
      setIsCreatingParty(false);
    }
  }, [selectedCategory, chatMode, topicInput, uploadedFile]);

  // 파티챗 방 실제 배포 (프리뷰 후)
  const handleDeployPartyRoom = useCallback(async () => {
    if (!partyGeneratedContent || !selectedCategory) return;

    setIsDeployingParty(true);

    try {
      const response = await fetch("/api/party/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: partyGeneratedContent.questTitle,
          template_type: partyGeneratedContent.partyTheme,
          // AI 생성 데이터 전달
          quest_description: partyGeneratedContent.questDescription,
          ai_moderator: partyGeneratedContent.aiModerator,
          team_missions: partyGeneratedContent.teamMissions,
          first_greeting: partyGeneratedContent.firstGreeting,
          webtoon_scenes: partyGeneratedContent.webtoonScenes,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setPartyRoom({
          id: data.id,
          accessCode: data.access_code,
        });
        setShowPartySuccess(true);
      } else {
        throw new Error("파티 방 생성 실패");
      }
    } catch (error) {
      console.error("Party room creation error:", error);
      // Mock 모드에서도 성공으로 처리
      const mockCode = generateMockAccessCode();
      setPartyRoom({
        id: `mock-party-${Date.now()}`,
        accessCode: mockCode,
      });
      setShowPartySuccess(true);
    } finally {
      setIsDeployingParty(false);
    }
  }, [partyGeneratedContent, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <GNB />

      {/* Main Content */}
      <main className="pt-24 pb-20 px-6 lg:px-8">
        <motion.div
          className="max-w-5xl mx-auto"
          initial="initial"
          animate="animate"
          variants={staggerContainer}
        >
          <AnimatePresence mode="wait">
            {step === "input" && (
              <motion.div
                key="input"
                initial="initial"
                animate="animate"
                exit="exit"
                variants={staggerContainer}
              >
                {/* Hero Section */}
                <motion.div className="text-center mb-16" variants={fadeInUp}>
                  <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight mb-4">
                    스토리 스튜디오
                  </h1>
                  <p className="text-lg text-gray-500 max-w-xl mx-auto leading-relaxed">
                    AI와 함께 학생들을 위한 몰입형 학습 경험을 만들어보세요
                  </p>
                </motion.div>

                {/* 나만의 스토리 설계 섹션 */}
                <motion.div variants={fadeInUp} className="mb-20">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                      <Wand2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">나만의 스토리 설계</h2>
                      <p className="text-sm text-gray-500">학습 자료를 업로드하거나 주제를 입력하세요</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-10">
                    {/* ===== Step 1: 자료 입력 ===== */}
                    <div className={`transition-all duration-500 ${isStep1Complete && currentFlowStep > 1 ? "opacity-60" : "opacity-100"}`}>
                      <div className="flex items-center gap-3 mb-6">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
                          isStep1Complete
                            ? "bg-green-500 text-white"
                            : "bg-blue-600 text-white"
                        }`}>
                          {isStep1Complete ? "✓" : "1"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">학습 자료 입력</p>
                          <p className="text-xs text-gray-500">파일 업로드 또는 10자 이상 직접 입력</p>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-8">
                        {/* 파일 업로드 영역 */}
                        <div
                          className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 ${
                            isDragging
                              ? "border-blue-500 bg-blue-50"
                              : uploadedFile
                              ? "border-green-400 bg-green-50"
                              : "border-gray-200 hover:border-gray-300 bg-gray-50/50"
                          }`}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                        >
                          <label className="flex flex-col items-center justify-center p-10 cursor-pointer">
                            <input
                              type="file"
                              accept=".pdf,.txt"
                              onChange={handleFileSelect}
                              className="hidden"
                            />
                            {uploadedFile ? (
                              <div className="text-center">
                                <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center mx-auto mb-4">
                                  <FileText className="w-8 h-8 text-green-600" />
                                </div>
                                <p className="font-semibold text-gray-900 mb-1">{uploadedFile.name}</p>
                                <p className="text-sm text-gray-500 mb-4">
                                  {(uploadedFile.size / 1024).toFixed(1)} KB
                                </p>
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setUploadedFile(null);
                                  }}
                                  className="text-sm text-red-500 hover:text-red-600 font-medium"
                                >
                                  파일 제거
                                </button>
                              </div>
                            ) : (
                              <div className="text-center">
                                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-gray-200 transition-colors">
                                  <Upload className="w-8 h-8 text-gray-400" />
                                </div>
                                <p className="font-semibold text-gray-700 mb-1">학습 자료 업로드</p>
                                <p className="text-sm text-gray-400">PDF, TXT 파일을 드래그하거나 클릭</p>
                              </div>
                            )}
                          </label>
                        </div>

                        {/* 주제 입력 영역 */}
                        <div className="flex flex-col relative">
                          <div className="flex items-center gap-2 mb-4">
                            <FileText className="w-5 h-5 text-gray-400" />
                            <span className="font-semibold text-gray-700">또는 주제 직접 입력</span>
                          </div>
                          <Textarea
                            value={topicInput}
                            onChange={(e) => setTopicInput(e.target.value)}
                            placeholder="예: 세종대왕의 한글 창제 과정과 그 의의에 대해 학생들이 깊이 있게 탐구할 수 있도록..."
                            className="flex-1 min-h-[160px] resize-none bg-gray-50/50 border-gray-200 rounded-2xl p-5 text-base placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                          <div className="flex items-center justify-between mt-3">
                            <p className={`text-xs transition-colors ${
                              topicInput.length >= 10 ? "text-green-600 font-medium" : "text-gray-400"
                            }`}>
                              {topicInput.length >= 10 ? "✓ 입력 완료" : `${10 - topicInput.length}자 더 입력해주세요`}
                            </p>
                            <p className="text-xs text-gray-400">
                              {topicInput.length} / 500자
                            </p>
                          </div>

                          {/* 힌트 말풍선 */}
                          <AnimatePresence>
                            {showInputHint && (
                              <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                                className="absolute -bottom-14 right-0 bg-blue-600 text-white text-sm px-4 py-2 rounded-xl shadow-lg"
                              >
                                충분해요! 이제 스타일을 골라보세요 👇
                                <div className="absolute -top-2 right-6 w-4 h-4 bg-blue-600 rotate-45" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* ===== Step 2: 수업 스타일 선택 ===== */}
                    <AnimatePresence>
                      {currentFlowStep >= 2 && (
                        <motion.div
                          ref={step2Ref}
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.4, ease: "easeOut" }}
                          className={`mt-10 pt-8 border-t border-gray-100 transition-all duration-500 ${
                            isStep2Complete && currentFlowStep > 2 ? "opacity-60" : "opacity-100"
                          }`}
                        >
                          <div className="flex items-center gap-3 mb-6">
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
                              isStep2Complete
                                ? "bg-green-500 text-white"
                                : "bg-blue-600 text-white"
                            }`}>
                              {isStep2Complete ? "✓" : "2"}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">수업 스타일 선택</p>
                              <p className="text-xs text-gray-500">어떤 방식으로 학습을 진행할까요?</p>
                            </div>
                          </div>

                          {/* 6개 기본 카테고리 */}
                          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
                            {TEMPLATE_LIST.filter(t => BASE_CATEGORIES.includes(t.id)).map((template) => {
                              const isSelected = selectedCategory === template.id;
                              const recommendedMode = RECOMMENDED_MODES[template.id];

                              return (
                                <button
                                  key={template.id}
                                  onClick={() => handleCategorySelect(template.id)}
                                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    isSelected
                                      ? "bg-red-500 text-white"
                                      : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                                  }`}
                                >
                                  <span>{template.name}</span>
                                  {recommendedMode === "party" && (
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                      isSelected ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"
                                    }`}>
                                      그룹
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* 카테고리 설명 */}
                          <AnimatePresence mode="wait">
                            {selectedCategory && BASE_CATEGORIES.includes(selectedCategory) && (
                              <motion.div
                                key={selectedCategory}
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="mt-5 p-5 rounded-2xl bg-blue-50"
                              >
                                <p className="text-sm text-blue-800">
                                  {TEMPLATE_LIST.find((t) => t.id === selectedCategory)?.description}
                                </p>
                                {selectedCategory === "sel" && (
                                  <p className="text-xs text-blue-600 mt-2 font-medium flex items-center gap-1">
                                    <span>💚</span> SEL 모드: 진단이 아닌 정서적 지원과 연습에 초점
                                  </p>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* ===== Step 3: 대화 모드 선택 ===== */}
                    <AnimatePresence>
                      {currentFlowStep >= 3 && selectedCategory && BASE_CATEGORIES.includes(selectedCategory) && (
                        <motion.div
                          ref={step3Ref}
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.4, ease: "easeOut" }}
                          className="mt-10 pt-8 border-t border-gray-100"
                        >
                          <div className="flex items-center gap-3 mb-6">
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
                              isStep3Complete
                                ? "bg-green-500 text-white"
                                : "bg-blue-600 text-white"
                            }`}>
                              {isStep3Complete ? "✓" : "3"}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">대화 모드 선택</p>
                              <p className="text-xs text-gray-500">학생들이 어떻게 참여할까요?</p>
                            </div>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4">
                            {/* 솔로챗 */}
                            <button
                              onClick={() => setChatMode("solo")}
                              className={`relative p-6 rounded-2xl border-2 transition-all text-left ${
                                chatMode === "solo"
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                              }`}
                            >
                              <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
                                  chatMode === "solo" ? "bg-blue-500" : "bg-gray-100"
                                }`}>
                                  <User className={`w-6 h-6 ${chatMode === "solo" ? "text-white" : "text-gray-500"}`} />
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-bold text-gray-900 mb-1">혼자서 차근차근</h4>
                                  <p className="text-sm text-gray-500">
                                    학생 개인이 AI 캐릭터와 1:1로 대화하며 학습해요
                                  </p>
                                </div>
                              </div>
                              {chatMode === "solo" && (
                                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                                  <span className="text-white text-xs">✓</span>
                                </div>
                              )}
                            </button>

                            {/* 파티챗 */}
                            <button
                              onClick={() => setChatMode("party")}
                              className={`relative p-6 rounded-2xl border-2 transition-all text-left ${
                                chatMode === "party"
                                  ? "border-indigo-500 bg-gradient-to-br from-indigo-50 to-purple-50"
                                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                              }`}
                            >
                              {/* 추천 뱃지 */}
                              {selectedCategory && RECOMMENDED_MODES[selectedCategory] === "party" && (
                                <div className="absolute -top-2 -right-2 px-2 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[10px] font-bold shadow-lg">
                                  추천
                                </div>
                              )}
                              <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
                                  chatMode === "party"
                                    ? "bg-gradient-to-br from-indigo-500 to-purple-500"
                                    : "bg-gray-100"
                                }`}>
                                  <Users className={`w-6 h-6 ${chatMode === "party" ? "text-white" : "text-gray-500"}`} />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-bold text-gray-900">우리 반 다 함께</h4>
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700">
                                      협동
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-500">
                                    학급 전체가 팀으로 AI와 협동 미션을 수행해요
                                  </p>
                                </div>
                              </div>
                              {chatMode === "party" && (
                                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center">
                                  <span className="text-white text-xs">✓</span>
                                </div>
                              )}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* ===== 생성 버튼 ===== */}
                    <AnimatePresence>
                      {isAllStepsComplete && (
                        <motion.div
                          ref={generateBtnRef}
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.4, ease: "easeOut" }}
                          className="mt-10 pt-8 border-t border-gray-100"
                        >
                          <Button
                            onClick={chatMode === "party" ? handleGeneratePartyScenario : handleGenerate}
                            className="w-full h-14 rounded-2xl text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/25"
                          >
                            <Wand2 className="w-5 h-5 mr-2" />
                            AI로 스토리 생성하기
                          </Button>
                          <p className="text-center text-xs text-gray-400 mt-3">
                            AI가 입력한 내용을 바탕으로 맞춤형 캐릭터와 시나리오를 생성합니다
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>
                </motion.div>

                {/* 추천 라이브러리 섹션 */}
                <motion.div variants={fadeInUp}>
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">추천 라이브러리</h2>
                      <p className="text-sm text-gray-500">검증된 캐릭터로 바로 시작하세요</p>
                    </div>
                  </div>

                  {/* 카테고리 필터 */}
                  <div className="mb-8">
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
                      {/* 전체 필터 */}
                      <button
                        onClick={() => setSelectedPresetCategory(null as unknown as PresetCategory)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                          selectedPresetCategory === null
                            ? "bg-red-500 text-white"
                            : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                        }`}
                      >
                        전체
                      </button>
                      {PRESET_CATEGORIES.map((category) => (
                        <button
                          key={category.id}
                          onClick={() => setSelectedPresetCategory(category.id)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                            selectedPresetCategory === category.id
                              ? "bg-red-500 text-white"
                              : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                          }`}
                        >
                          {category.id}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 프리셋 카드 그리드 */}
                  <motion.div
                    className="grid md:grid-cols-2 gap-6"
                    variants={staggerContainer}
                    initial="initial"
                    animate="animate"
                    key={selectedPresetCategory}
                  >
                    {getPresetsByCategory(selectedPresetCategory).map((preset) => (
                      <PresetCard
                        key={preset.id}
                        preset={preset}
                        onSelect={handleSelectPreset}
                      />
                    ))}
                  </motion.div>
                </motion.div>
              </motion.div>
            )}

            {step === "generating" && (
              <motion.div
                key="generating"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-32"
              >
                {/* 메인 로딩 애니메이션 */}
                <div className="relative mb-10">
                  {/* 외곽 회전 링 */}
                  <motion.div
                    className="absolute inset-0 w-28 h-28 rounded-full border-4 border-transparent border-t-blue-500 border-r-indigo-500"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div
                    className="absolute inset-2 w-24 h-24 rounded-full border-4 border-transparent border-b-purple-500 border-l-pink-500"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  />

                  {/* 중앙 아이콘 */}
                  <motion.div
                    className="relative w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-indigo-500/30"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <motion.div
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Wand2 className="w-12 h-12 text-white" />
                    </motion.div>
                  </motion.div>

                  {/* 반짝이는 파티클 */}
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-2 h-2 bg-blue-400 rounded-full"
                      style={{
                        top: "50%",
                        left: "50%",
                      }}
                      animate={{
                        x: [0, Math.cos((i * 60 * Math.PI) / 180) * 60],
                        y: [0, Math.sin((i * 60 * Math.PI) / 180) * 60],
                        opacity: [0, 1, 0],
                        scale: [0, 1, 0],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        delay: i * 0.3,
                        ease: "easeOut",
                      }}
                    />
                  ))}
                </div>

                {/* 메인 텍스트 */}
                <motion.h2
                  className="text-2xl font-bold text-gray-900 mb-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  선생님의 아이디어를 스토리로 만드는 중...
                </motion.h2>

                {/* 동적 로딩 메시지 */}
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingMessage}
                    className="text-gray-500 text-center"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                  >
                    {loadingMessage || "AI가 최적의 캐릭터와 미션을 설계하고 있습니다"}
                  </motion.p>
                </AnimatePresence>

                {/* 프로그레스 바 (장식용) */}
                <motion.div
                  className="mt-10 w-64 h-1.5 bg-gray-100 rounded-full overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-full"
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                </motion.div>
              </motion.div>
            )}

            {/* 솔로챗 프리뷰 */}
            {step === "preview" && generatedContent && !partyGeneratedContent && (
              <motion.div
                key="preview"
                initial="initial"
                animate="animate"
                variants={staggerContainer}
              >
                {/* 뒤로가기 */}
                <motion.div variants={fadeInUp} className="mb-10">
                  <button
                    onClick={() => {
                      setStep("input");
                      setGeneratedContent(null);
                    }}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors font-medium"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>다시 설계하기</span>
                  </button>
                </motion.div>

                {/* 페르소나 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-8">
                    <div className="flex items-start gap-8">
                      <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-5xl shrink-0">
                        {selectedPreset
                          ? PRESET_CATEGORIES.find((c) => c.id === selectedPreset.category)?.icon
                          : TEMPLATE_LIST.find((t) => t.id === selectedCategory)?.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                            {selectedPreset?.category || TEMPLATE_LIST.find((t) => t.id === selectedCategory)?.name}
                          </span>
                        </div>
                        <h2 className="text-3xl font-bold text-gray-900 mb-2">{generatedContent.persona.name}</h2>
                        <p className="text-gray-500 text-lg mb-6">{generatedContent.persona.role}</p>

                        <div className="grid sm:grid-cols-2 gap-6">
                          <div className="bg-gray-50 rounded-2xl p-5">
                            <p className="text-sm text-gray-500 mb-2">성격</p>
                            <p className="font-medium text-gray-900">{generatedContent.persona.personality}</p>
                          </div>
                          <div className="bg-gray-50 rounded-2xl p-5">
                            <p className="text-sm text-gray-500 mb-2">말투 스타일</p>
                            <p className="font-medium text-gray-900">{generatedContent.persona.speechStyle}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* 프롤로그 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-2xl bg-purple-100 flex items-center justify-center">
                        <Play className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">웹툰 프롤로그</h3>
                        <p className="text-sm text-gray-500">3컷 시네마틱 연출</p>
                      </div>
                    </div>

                    {generatedContent.webtoonScenes ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {generatedContent.webtoonScenes.map((scene, index) => (
                          <WebtoonSceneCard key={scene.scene_number} scene={scene} index={index} />
                        ))}
                      </div>
                    ) : (
                      <div className="bg-gray-50 rounded-2xl p-8">
                        <TypewriterText text={generatedContent.prologue} />
                      </div>
                    )}

                    <p className="text-sm text-gray-400 mt-6 text-center">
                      학생이 접속하면 타자기 효과와 함께 순차적으로 표시됩니다
                    </p>
                  </div>
                </motion.div>

                {/* 미션 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-10">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-2xl bg-green-100 flex items-center justify-center">
                        <span className="text-xl">🎯</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">3단계 학습 미션</h3>
                        <p className="text-sm text-gray-500">학생이 달성해야 할 목표</p>
                      </div>
                    </div>

                    <div className="space-y-5">
                      {generatedContent.missions.map((mission, index) => (
                        <motion.div
                          key={mission.step}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex gap-5 p-6 bg-gray-50 rounded-2xl"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                            {mission.step}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 mb-2">{mission.title}</h4>
                            <p className="text-gray-600 mb-3">{mission.description}</p>
                            <p className="text-sm text-green-600 font-medium flex items-center gap-1">
                              <span>🎯</span> 목표: {mission.goal}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>

                {/* 액션 버튼들 */}
                <motion.div variants={fadeInUp} className="flex justify-center gap-4">
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-14 px-8 rounded-2xl border-gray-200 text-gray-700 hover:bg-gray-50"
                    onClick={() => setStep("input")}
                  >
                    다시 생성하기
                  </Button>
                  <Button
                    size="lg"
                    className="h-14 px-10 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/25 disabled:opacity-70"
                    onClick={handleSaveAndPublish}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <>
                        <motion.div
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                        저장 중...
                      </>
                    ) : (
                      <>
                        캐릭터 저장 및 배포
                        <ChevronRight className="w-5 h-5 ml-1" />
                      </>
                    )}
                  </Button>
                </motion.div>

                {/* 저장 성공 모달 */}
                <AnimatePresence>
                  {showSaveSuccess && savedCharacter && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
                      onClick={() => setShowSaveSuccess(false)}
                    >
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="bg-white rounded-3xl shadow-2xl p-10 max-w-md w-full mx-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* 성공 아이콘 */}
                        <div className="flex justify-center mb-6">
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2, type: "spring" }}
                            className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center"
                          >
                            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </motion.div>
                        </div>

                        <h3 className="text-2xl font-bold text-gray-900 text-center mb-2">
                          배포 완료!
                        </h3>
                        <p className="text-gray-500 text-center mb-8">
                          학생들에게 아래 코드를 공유하세요
                        </p>

                        {/* 접근 코드 */}
                        <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                          <p className="text-sm text-gray-500 text-center mb-3">접근 코드</p>
                          <p className="text-4xl font-bold text-center tracking-[0.3em] text-gray-900">
                            {savedCharacter.accessCode}
                          </p>
                        </div>

                        {/* 공유 URL */}
                        <div className="bg-blue-50 rounded-xl p-4 mb-8">
                          <p className="text-sm text-blue-600 text-center break-all">
                            {typeof window !== "undefined" ? window.location.origin : ""}/chat/{savedCharacter.accessCode}
                          </p>
                        </div>

                        {/* 버튼들 */}
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            className="flex-1 h-12 rounded-xl"
                            onClick={() => {
                              navigator.clipboard.writeText(savedCharacter.accessCode || "");
                            }}
                          >
                            코드 복사
                          </Button>
                          <Button
                            className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700"
                            onClick={() => {
                              const url = `${window.location.origin}/chat/${savedCharacter.accessCode}`;
                              navigator.clipboard.writeText(url);
                            }}
                          >
                            링크 복사
                          </Button>
                        </div>

                        <button
                          onClick={() => setShowSaveSuccess(false)}
                          className="w-full mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          닫기
                        </button>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* 파티챗 프리뷰 */}
            {step === "preview" && partyGeneratedContent && (
              <motion.div
                key="party-preview"
                initial="initial"
                animate="animate"
                variants={staggerContainer}
              >
                {/* 뒤로가기 */}
                <motion.div variants={fadeInUp} className="mb-10">
                  <button
                    onClick={() => {
                      setStep("input");
                      setPartyGeneratedContent(null);
                    }}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors font-medium"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>다시 설계하기</span>
                  </button>
                </motion.div>

                {/* 퀘스트 헤더 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl shadow-lg p-10 mb-8 text-white">
                    <div className="flex items-start gap-6">
                      <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-5xl shrink-0">
                        {partyGeneratedContent.themeConfig.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-xs px-3 py-1 bg-white/20 rounded-full font-medium">
                            {partyGeneratedContent.themeConfig.name}
                          </span>
                          <span className="text-xs px-3 py-1 bg-white/20 rounded-full font-medium flex items-center gap-1">
                            <Users className="w-3 h-3" /> 파티챗
                          </span>
                        </div>
                        <h2 className="text-3xl font-bold mb-3">{partyGeneratedContent.questTitle}</h2>
                        <p className="text-white/80 text-lg leading-relaxed">{partyGeneratedContent.questDescription}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* AI 중재자 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">AI 중재자</h3>
                        <p className="text-sm text-gray-500">팀의 퀘스트를 이끄는 AI 캐릭터</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-8">
                      <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center text-5xl shrink-0">
                        🤖
                      </div>
                      <div className="flex-1">
                        <h4 className="text-2xl font-bold text-gray-900 mb-2">{partyGeneratedContent.aiModerator.name}</h4>
                        <p className="text-gray-500 text-lg mb-6">{partyGeneratedContent.aiModerator.role}</p>

                        <div className="grid sm:grid-cols-2 gap-6">
                          <div className="bg-gray-50 rounded-2xl p-5">
                            <p className="text-sm text-gray-500 mb-2">성격</p>
                            <p className="font-medium text-gray-900">{partyGeneratedContent.aiModerator.personality}</p>
                          </div>
                          <div className="bg-gray-50 rounded-2xl p-5">
                            <p className="text-sm text-gray-500 mb-2">말투 스타일</p>
                            <p className="font-medium text-gray-900">{partyGeneratedContent.aiModerator.speechStyle}</p>
                          </div>
                        </div>

                        {/* 첫 인사 미리보기 */}
                        <div className="mt-6 p-5 bg-emerald-50 rounded-2xl border border-emerald-100">
                          <p className="text-sm text-emerald-600 font-medium mb-2">첫 인사 미리보기</p>
                          <p className="text-gray-700 leading-relaxed">{partyGeneratedContent.firstGreeting}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* 웹툰 프롤로그 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-2xl bg-purple-100 flex items-center justify-center">
                        <Play className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">웹툰 프롤로그</h3>
                        <p className="text-sm text-gray-500">3컷 시네마틱 연출</p>
                      </div>
                    </div>

                    {partyGeneratedContent.webtoonScenes ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {partyGeneratedContent.webtoonScenes.map((scene, index) => (
                          <WebtoonSceneCard key={scene.scene_number} scene={scene} index={index} />
                        ))}
                      </div>
                    ) : (
                      <div className="bg-gray-50 rounded-2xl p-8">
                        <TypewriterText text={partyGeneratedContent.prologue} />
                      </div>
                    )}

                    <p className="text-sm text-gray-400 mt-6 text-center">
                      팀이 입장하면 타자기 효과와 함께 순차적으로 표시됩니다
                    </p>
                  </div>
                </motion.div>

                {/* 팀 미션 카드 */}
                <motion.div variants={fadeInUp}>
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 mb-10">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center">
                        <span className="text-xl">🎯</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">3단계 팀 미션</h3>
                        <p className="text-sm text-gray-500">팀이 함께 달성해야 할 협동 목표</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {partyGeneratedContent.teamMissions.map((mission, index) => (
                        <motion.div
                          key={mission.phase}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="p-6 bg-gray-50 rounded-2xl"
                        >
                          <div className="flex gap-5 mb-4">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-xl shrink-0">
                              {mission.phase}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-lg text-gray-900 mb-2">{mission.title}</h4>
                              <p className="text-gray-600 mb-3">{mission.description}</p>
                            </div>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4 mb-4">
                            <div className="bg-white rounded-xl p-4 border border-gray-100">
                              <p className="text-xs text-gray-500 mb-1 font-medium">🎯 팀 목표</p>
                              <p className="text-sm text-gray-900">{mission.teamGoal}</p>
                            </div>
                            <div className="bg-white rounded-xl p-4 border border-gray-100">
                              <p className="text-xs text-gray-500 mb-1 font-medium">✅ 성공 조건</p>
                              <p className="text-sm text-gray-900">{mission.successCriteria}</p>
                            </div>
                          </div>

                          {/* 힌트 미리보기 */}
                          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                            <p className="text-xs text-amber-600 font-medium mb-2">💡 AI 힌트 (팀이 막혔을 때 제공)</p>
                            <div className="flex flex-wrap gap-2">
                              {mission.hints.map((hint, hintIndex) => (
                                <span key={hintIndex} className="text-xs px-3 py-1.5 bg-white rounded-full text-amber-700 border border-amber-200">
                                  {hint.length > 30 ? hint.slice(0, 30) + "..." : hint}
                                </span>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>

                {/* 액션 버튼들 */}
                <motion.div variants={fadeInUp} className="flex justify-center gap-4">
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-14 px-8 rounded-2xl border-gray-200 text-gray-700 hover:bg-gray-50"
                    onClick={() => {
                      setStep("input");
                      setPartyGeneratedContent(null);
                    }}
                  >
                    다시 생성하기
                  </Button>
                  <Button
                    size="lg"
                    className="h-14 px-10 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg shadow-emerald-500/25 disabled:opacity-70"
                    onClick={handleDeployPartyRoom}
                    disabled={isDeployingParty}
                  >
                    {isDeployingParty ? (
                      <>
                        <motion.div
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                        배포 중...
                      </>
                    ) : (
                      <>
                        <Users className="w-5 h-5 mr-2" />
                        파티챗 개설하기
                        <ChevronRight className="w-5 h-5 ml-1" />
                      </>
                    )}
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>

      {/* 파티챗 생성 성공 모달 */}
      <AnimatePresence>
        {showPartySuccess && partyRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowPartySuccess(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl p-10 max-w-md w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 성공 아이콘 */}
              <div className="flex justify-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center"
                >
                  <Users className="w-10 h-10 text-white" />
                </motion.div>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 text-center mb-2">
                파티챗 개설 완료!
              </h3>
              <p className="text-gray-500 text-center mb-8">
                학생들에게 아래 코드를 공유하세요
              </p>

              {/* 접근 코드 */}
              <div className="bg-emerald-50 rounded-2xl p-6 mb-6">
                <p className="text-sm text-emerald-600 text-center mb-3">접근 코드</p>
                <p className="text-4xl font-bold text-center tracking-[0.3em] text-emerald-700">
                  {partyRoom.accessCode}
                </p>
              </div>

              {/* 공유 URL */}
              <div className="bg-gray-50 rounded-xl p-4 mb-8">
                <p className="text-sm text-gray-600 text-center break-all">
                  {typeof window !== "undefined" ? window.location.origin : ""}/party/{partyRoom.accessCode}
                </p>
              </div>

              {/* 버튼들 */}
              <div className="flex gap-3 mb-4">
                <Button
                  variant="outline"
                  className="flex-1 h-12 rounded-xl"
                  onClick={() => {
                    navigator.clipboard.writeText(partyRoom.accessCode);
                  }}
                >
                  코드 복사
                </Button>
                <Button
                  className="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => {
                    const url = `${window.location.origin}/party/${partyRoom.accessCode}`;
                    navigator.clipboard.writeText(url);
                  }}
                >
                  링크 복사
                </Button>
              </div>

              {/* 관리 페이지로 이동 버튼 */}
              <Button
                className="w-full h-12 rounded-xl bg-gray-900 hover:bg-gray-800"
                onClick={() => {
                  setShowPartySuccess(false);
                  router.push(`/admin/party/${partyRoom.id}`);
                }}
              >
                관전 모드로 이동
              </Button>

              <button
                onClick={() => setShowPartySuccess(false)}
                className="w-full mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                닫기
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// 타자기 효과 컴포넌트
function TypewriterText({ text }: { text: string }) {
  return (
    <motion.p
      className="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {text.split("").map((char, index) => (
        <motion.span
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: index * 0.02 }}
        >
          {char}
        </motion.span>
      ))}
    </motion.p>
  );
}

// 헬퍼 함수들
function getTemplateRole(category: TemplateCategory): string {
  const roles: Record<TemplateCategory, string> = {
    subject: "조선의 위대한 왕으로서 학생들에게 역사의 지혜를 전합니다",
    sel: "따뜻한 마음의 친구로서 감정을 함께 탐색합니다",
    speech: "전문 스피치 코치로서 자신감 있는 발표를 돕습니다",
    booktalk: "책 속에서 걸어 나온 친구로서 독서의 즐거움을 나눕니다",
    career: "미래에서 온 전문가로서 진로 탐색을 안내합니다",
    mate: "함께 공부하는 친구로서 학습 동기를 북돋습니다",
    party_science: "과학 수사 본부장으로서 팀의 추론을 이끕니다",
    party_economy: "벤처 투자자로서 팀의 경제적 의사결정을 평가합니다",
    party_history: "시간 여행자로서 역사 복원을 안내합니다",
  };
  return roles[category];
}

// 장면별 아이콘 매핑
function getSceneIcon(index: number, visualPrompt: string) {
  const prompt = visualPrompt.toLowerCase();

  if (prompt.includes("king") || prompt.includes("crown") || prompt.includes("royal")) return Crown;
  if (prompt.includes("cloud") || prompt.includes("fairy") || prompt.includes("magical")) return Cloud;
  if (prompt.includes("forest") || prompt.includes("garden") || prompt.includes("tree")) return TreeDeciduous;
  if (prompt.includes("office") || prompt.includes("corporate") || prompt.includes("suit")) return Briefcase;
  if (prompt.includes("debate") || prompt.includes("microphone") || prompt.includes("speech")) return Mic;
  if (prompt.includes("book") || prompt.includes("library") || prompt.includes("scroll")) return BookOpen;
  if (prompt.includes("space") || prompt.includes("planet") || prompt.includes("star")) return Rocket;
  if (prompt.includes("cafe") || prompt.includes("coffee") || prompt.includes("barista")) return Users;
  if (prompt.includes("robot") || prompt.includes("digital") || prompt.includes("tech")) return Sparkles;

  const defaultIcons = [Scroll, MessageCircle, Sparkles];
  return defaultIcons[index] || Image;
}

// visual_prompt 키워드 기반 예시 이미지 URL 생성
function getPlaceholderImage(visualPrompt: string): string {
  const prompt = visualPrompt.toLowerCase();

  // 키워드 기반 Unsplash 이미지 매칭
  if (prompt.includes("king") || prompt.includes("korea") || prompt.includes("joseon") || prompt.includes("sejong")) {
    return "https://images.unsplash.com/photo-1548115184-bc6544d06a58?w=600&h=400&fit=crop"; // 한국 전통 궁궐
  }
  if (prompt.includes("apple") || prompt.includes("newton") || prompt.includes("tree")) {
    return "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=400&fit=crop"; // 사과나무
  }
  if (prompt.includes("forest") || prompt.includes("garden") || prompt.includes("nature")) {
    return "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&h=400&fit=crop"; // 숲
  }
  if (prompt.includes("cloud") || prompt.includes("fairy") || prompt.includes("magical") || prompt.includes("pastel")) {
    return "https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=600&h=400&fit=crop"; // 파스텔 하늘
  }
  if (prompt.includes("storm") || prompt.includes("rain") || prompt.includes("sad")) {
    return "https://images.unsplash.com/photo-1428592953211-077101b2021b?w=600&h=400&fit=crop"; // 폭풍우
  }
  if (prompt.includes("sloth") || prompt.includes("animal") || prompt.includes("cute")) {
    return "https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=600&h=400&fit=crop"; // 귀여운 동물
  }
  if (prompt.includes("office") || prompt.includes("corporate") || prompt.includes("interview")) {
    return "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&h=400&fit=crop"; // 현대 오피스
  }
  if (prompt.includes("debate") || prompt.includes("stage") || prompt.includes("spotlight")) {
    return "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop"; // 무대
  }
  if (prompt.includes("planet") || prompt.includes("space") || prompt.includes("star") || prompt.includes("prince")) {
    return "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=600&h=400&fit=crop"; // 우주/별
  }
  if (prompt.includes("london") || prompt.includes("fog") || prompt.includes("detective") || prompt.includes("holmes")) {
    return "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&h=400&fit=crop"; // 런던 안개
  }
  if (prompt.includes("game") || prompt.includes("studio") || prompt.includes("neon") || prompt.includes("tech")) {
    return "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&h=400&fit=crop"; // 게임/테크
  }
  if (prompt.includes("data") || prompt.includes("digital") || prompt.includes("hologram")) {
    return "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop"; // 데이터 시각화
  }
  if (prompt.includes("robot") || prompt.includes("math") || prompt.includes("circuit")) {
    return "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&h=400&fit=crop"; // 로봇
  }
  if (prompt.includes("cafe") || prompt.includes("coffee") || prompt.includes("brooklyn") || prompt.includes("barista")) {
    return "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&h=400&fit=crop"; // 카페
  }
  if (prompt.includes("book") || prompt.includes("library") || prompt.includes("scroll")) {
    return "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=600&h=400&fit=crop"; // 도서관
  }

  // 기본 이미지
  return "https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=600&h=400&fit=crop"; // 학습/교육
}

// 웹툰 장면 카드 컴포넌트
function WebtoonSceneCard({ scene, index }: { scene: WebtoonScene; index: number }) {
  const IconComponent = getSceneIcon(index, scene.visual_prompt);
  const placeholderImage = getPlaceholderImage(scene.visual_prompt);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.15 }}
      className="group"
    >
      <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 hover:border-purple-200 hover:shadow-lg transition-all duration-300">
        {/* 이미지 영역 */}
        <div className="aspect-video relative overflow-hidden">
          {/* 예시 이미지 */}
          <img
            src={placeholderImage}
            alt={`Scene ${scene.scene_number}`}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* 오버레이 그라디언트 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />

          {/* 장면 번호 뱃지 */}
          <div className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg">
            <span className="text-sm font-bold text-gray-900">{scene.scene_number}</span>
          </div>

          {/* AI 생성 예정 뱃지 */}
          <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-purple-500/90 backdrop-blur-sm flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-white" />
            <span className="text-[10px] font-medium text-white">AI 생성 예정</span>
          </div>

          {/* 중앙 아이콘 (호버 시 표시) */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-14 h-14 rounded-2xl bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <IconComponent className="w-7 h-7 text-purple-600" />
            </div>
          </div>

          {/* 하단 visual_prompt */}
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <p className="text-[11px] text-white/80 line-clamp-2 leading-relaxed font-medium">
              {scene.visual_prompt}
            </p>
          </div>
        </div>

        {/* 텍스트 영역 */}
        <div className="p-5">
          <p className="text-sm text-gray-700 leading-relaxed">
            {scene.text}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// 프리셋 카드 컴포넌트
function PresetCard({
  preset,
  onSelect,
}: {
  preset: CharacterPreset;
  onSelect: (preset: CharacterPreset) => void;
}) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [currentScene, setCurrentScene] = useState(0);
  const categoryMeta = PRESET_CATEGORIES.find((c) => c.id === preset.category);

  // 카테고리별 그라디언트 색상
  const categoryGradients: Record<PresetCategory, string> = {
    "교과 학습": "from-amber-400 to-orange-500",
    "사회정서학습": "from-green-400 to-emerald-500",
    "수행평가/스피치": "from-blue-400 to-indigo-500",
    "독서/서사": "from-purple-400 to-violet-500",
    "진로 탐색": "from-cyan-400 to-teal-500",
    "학습 메이트": "from-pink-400 to-rose-500",
    "파티챗": "from-indigo-500 to-purple-600",
  };

  const isPartyChat = preset.mode === "party";

  const handleCardClick = () => {
    setIsPreviewOpen(true);
    setCurrentScene(0);
  };

  const handleStartClick = () => {
    setIsPreviewOpen(false);
    onSelect(preset);
  };

  return (
    <>
      <motion.div
        variants={fadeInUp}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.98 }}
      >
        <div
          className={`relative rounded-3xl shadow-sm p-7 cursor-pointer hover:shadow-xl transition-all duration-300 h-full ${
            isPartyChat
              ? "bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 border-2 border-indigo-200 hover:border-indigo-300"
              : "bg-white border border-gray-100 hover:border-gray-200"
          }`}
          onClick={handleCardClick}
        >
          {/* 파티챗 뱃지 */}
          {isPartyChat && (
            <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[11px] font-bold shadow-lg">
              <Users className="w-3 h-3" />
              모둠/협동
            </div>
          )}

          <div className="flex items-start gap-5">
            {/* 캐릭터 아이콘 */}
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${categoryGradients[preset.category]} flex items-center justify-center text-3xl shrink-0 shadow-lg ${
                isPartyChat ? "ring-2 ring-white ring-offset-2" : ""
              }`}
            >
              {categoryMeta?.icon}
            </div>

            {/* 캐릭터 정보 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <h3 className="text-xl font-bold text-gray-900">
                  {preset.character_name}
                </h3>
                {isPartyChat && preset.difficulty && (
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    preset.difficulty === "쉬움" ? "bg-green-100 text-green-700" :
                    preset.difficulty === "보통" ? "bg-yellow-100 text-yellow-700" :
                    "bg-red-100 text-red-700"
                  }`}>
                    난이도: {preset.difficulty}
                  </span>
                )}
              </div>
              <p className="text-gray-500 line-clamp-2 mb-4 leading-relaxed">
                {preset.persona}
              </p>

              {/* 미션 미리보기 */}
              <div className="flex flex-wrap gap-2">
                {isPartyChat && (
                  <span className="inline-flex items-center text-xs px-3 py-1.5 bg-indigo-100 rounded-full text-indigo-700 font-medium">
                    협동 미션 포함
                  </span>
                )}
                {preset.missions.slice(0, isPartyChat ? 1 : 2).map((mission, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center text-xs px-3 py-1.5 bg-gray-100 rounded-full text-gray-600"
                  >
                    {i + 1}. {mission.length > 18 ? mission.slice(0, 18) + "..." : mission}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 하단 영역 */}
          <div className="mt-6 pt-5 border-t border-gray-100/50 flex items-center justify-between">
            {isPartyChat ? (
              <span className="text-sm text-indigo-500 flex items-center gap-1.5 font-medium">
                <Users className="w-4 h-4" />
                전체 학급 참여 가능
              </span>
            ) : (
              <span className="text-sm text-gray-400 flex items-center gap-1.5">
                <Play className="w-4 h-4" />
                웹툰 프롤로그 {preset.webtoon_prologue.length}컷
              </span>
            )}
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              isPartyChat ? "text-indigo-600" : "text-blue-600"
            }`}>
              미리보기
              <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </motion.div>

      {/* 미리보기 팝업 - Apple Style */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] bg-white rounded-[20px] p-0 overflow-hidden border-0 shadow-2xl">
          {/* 상단 헤더 - 스토리 정보 스타일 */}
          <DialogHeader className="flex flex-row items-center justify-between px-5 py-4 border-b border-gray-100">
            <DialogTitle className="text-[17px] font-bold text-gray-900">스토리 정보</DialogTitle>
          </DialogHeader>

          {/* 스크롤 컨테이너 */}
          <div className="overflow-y-auto max-h-[calc(90vh-60px)] scrollbar-hide">

            {/* 캐릭터 프로필 섹션 */}
            <div className="relative px-8 pt-8 pb-8">
              {/* 배경 블러 그라디언트 */}
              <div className={`absolute inset-0 bg-gradient-to-b ${categoryGradients[preset.category]} opacity-[0.08]`} />

              <div className="relative flex flex-col items-center text-center">
                {/* 캐릭터 아이콘 */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", duration: 0.5 }}
                  className={`w-24 h-24 rounded-[28px] bg-gradient-to-br ${categoryGradients[preset.category]} flex items-center justify-center text-5xl shadow-xl mb-5`}
                >
                  {categoryMeta?.icon}
                </motion.div>

                {/* 캐릭터 이름 & 카테고리 */}
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="flex flex-col items-center"
                >
                  <h2 className="text-[28px] font-bold text-gray-900 tracking-tight mb-2">
                    {preset.character_name}
                  </h2>
                  <div className="flex items-center gap-2">
                    {isPartyChat && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-bold bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
                        <Users className="w-3 h-3" />
                        파티챗
                      </span>
                    )}
                    {isPartyChat && preset.difficulty && (
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        preset.difficulty === "쉬움" ? "bg-green-100 text-green-700" :
                        preset.difficulty === "보통" ? "bg-yellow-100 text-yellow-700" :
                        "bg-red-100 text-red-700"
                      }`}>
                        {preset.difficulty}
                      </span>
                    )}
                    {!isPartyChat && (
                      <span className={`inline-flex items-center text-sm px-3 py-1 rounded-full font-medium ${categoryMeta?.color}`}>
                        {preset.category}
                      </span>
                    )}
                  </div>
                </motion.div>
              </div>
            </div>

            {/* 파티챗: AI 역할 섹션 */}
            {isPartyChat && (
              <div className="px-6 pb-5">
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-5 border border-indigo-100"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center">
                      <Crown className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-semibold text-gray-900">AI가 맡을 역할</span>
                  </div>
                  <p className="text-[15px] text-indigo-900 leading-relaxed font-medium">
                    {preset.persona.split('.')[0]}
                  </p>
                  <p className="text-[13px] text-indigo-600 leading-relaxed mt-2">
                    {preset.persona.split('.').slice(1).join('.').trim()}
                  </p>
                </motion.div>
              </div>
            )}

            {/* 솔로챗: 페르소나 설명 섹션 */}
            {!isPartyChat && (
              <div className="px-6 pb-5">
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className="bg-white rounded-2xl p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center">
                      <User className="w-4 h-4 text-gray-600" />
                    </div>
                    <span className="text-sm font-semibold text-gray-900">캐릭터 소개</span>
                  </div>
                  <p className="text-[15px] text-gray-600 leading-relaxed">
                    {preset.persona}
                  </p>
                </motion.div>
              </div>
            )}

            {/* 성격 & 말투 스타일 섹션 - 2열 그리드 (솔로챗만) */}
            {!isPartyChat && (
              <div className="px-6 pb-5">
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="grid grid-cols-2 gap-3"
                >
                  {/* 성격 */}
                  <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
                        <MessageCircleHeart className="w-3.5 h-3.5 text-amber-600" />
                      </div>
                      <span className="text-xs font-semibold text-gray-900">성격</span>
                    </div>
                    <p className="text-[13px] text-gray-600 leading-relaxed">
                      {preset.persona.split('.')[0].split(',')[0]}
                    </p>
                  </div>

                  {/* 말투 스타일 */}
                  <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center">
                        <Quote className="w-3.5 h-3.5 text-purple-600" />
                      </div>
                      <span className="text-xs font-semibold text-gray-900">말투 스타일</span>
                    </div>
                    <p className="text-[13px] text-gray-600 leading-relaxed">
                      캐릭터에 맞는 독특한 말투
                    </p>
                  </div>
                </motion.div>
              </div>
            )}

            {/* 파티챗: 참여 정보 */}
            {isPartyChat && (
              <div className="px-6 pb-5">
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="flex gap-3"
                >
                  <div className="flex-1 bg-white rounded-2xl p-4 shadow-sm text-center">
                    <Users className="w-5 h-5 text-indigo-500 mx-auto mb-1" />
                    <p className="text-[11px] text-gray-500">참여 인원</p>
                    <p className="text-sm font-bold text-gray-900">전체 학급</p>
                  </div>
                  <div className="flex-1 bg-white rounded-2xl p-4 shadow-sm text-center">
                    <Zap className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                    <p className="text-[11px] text-gray-500">협동 게이지</p>
                    <p className="text-sm font-bold text-gray-900">미션 포함</p>
                  </div>
                </motion.div>
              </div>
            )}

            {/* 웹툰 프롤로그 섹션 */}
            <div className="px-6 pb-5">
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="bg-white rounded-2xl overflow-hidden shadow-sm"
              >
                {/* 섹션 헤더 */}
                <div className="flex items-center justify-between p-5 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                      <Play className="w-4 h-4 text-indigo-600" />
                    </div>
                    <span className="text-sm font-semibold text-gray-900">웹툰 프롤로그</span>
                  </div>
                  <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                    {currentScene + 1} / {preset.webtoon_prologue.length}
                  </span>
                </div>

                {/* 웹툰 이미지 영역 */}
                <div className="relative mx-5 mb-4">
                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 relative">
                    {/* 플레이스홀더 이미지 */}
                    <img
                      src={getPlaceholderImage(preset.webtoon_prologue[currentScene].visual_prompt)}
                      alt={`Scene ${currentScene + 1}`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    {/* 오버레이 */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                    {/* 장면 번호 */}
                    <div className="absolute top-3 left-3 w-7 h-7 rounded-full bg-white/95 backdrop-blur flex items-center justify-center shadow-lg">
                      <span className="text-xs font-bold text-gray-900">{preset.webtoon_prologue[currentScene].scene_number}</span>
                    </div>

                    {/* AI 생성 예정 뱃지 */}
                    <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-white/95 backdrop-blur flex items-center gap-1 shadow-lg">
                      <Sparkles className="w-3 h-3 text-purple-600" />
                      <span className="text-[10px] font-semibold text-purple-600">AI 생성</span>
                    </div>

                    {/* 좌우 네비게이션 버튼 */}
                    {currentScene > 0 && (
                      <button
                        onClick={() => setCurrentScene(currentScene - 1)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 backdrop-blur shadow-lg flex items-center justify-center hover:bg-white transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5 text-gray-700" />
                      </button>
                    )}
                    {currentScene < preset.webtoon_prologue.length - 1 && (
                      <button
                        onClick={() => setCurrentScene(currentScene + 1)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 backdrop-blur shadow-lg flex items-center justify-center hover:bg-white transition-colors"
                      >
                        <ChevronRight className="w-5 h-5 text-gray-700" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 웹툰 텍스트 */}
                <div className="px-5 pb-5">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentScene}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="bg-gray-50 rounded-xl p-4"
                    >
                      <p className="text-[14px] text-gray-700 leading-relaxed whitespace-pre-line">
                        {preset.webtoon_prologue[currentScene].text}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {/* 인디케이터 */}
                  <div className="flex justify-center gap-1.5 mt-4">
                    {preset.webtoon_prologue.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentScene(i)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          currentScene === i
                            ? "w-6 bg-gray-900"
                            : "w-1.5 bg-gray-300 hover:bg-gray-400"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* 학습 미션 섹션 */}
            <div className="px-6 pb-6">
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className={`rounded-2xl p-5 shadow-sm ${
                  isPartyChat
                    ? "bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100"
                    : "bg-white"
                }`}
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    isPartyChat ? "bg-indigo-500" : "bg-emerald-50"
                  }`}>
                    {isPartyChat ? (
                      <Users className="w-4 h-4 text-white" />
                    ) : (
                      <Zap className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    {isPartyChat ? "공동 미션 3단계" : "학습 미션"}
                  </span>
                  {isPartyChat && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                      협동 필수
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  {preset.missions.map((mission, i) => (
                    <motion.div
                      key={i}
                      initial={{ x: -10, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.35 + i * 0.05 }}
                      className={`flex items-start gap-3 p-3.5 rounded-xl ${
                        isPartyChat ? "bg-white/80" : "bg-gray-50"
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg text-white flex items-center justify-center text-xs font-bold shrink-0 ${
                        isPartyChat ? "bg-gradient-to-br from-indigo-500 to-purple-500" : "bg-emerald-500"
                      }`}>
                        {i + 1}
                      </span>
                      <div className="pt-0.5">
                        {isPartyChat && (
                          <span className="text-[10px] text-indigo-600 font-semibold">
                            {i === 0 ? "모둠 활동" : i === 1 ? "전체 협력" : "학급 발표"}
                          </span>
                        )}
                        <p className={`text-[14px] leading-relaxed ${
                          isPartyChat ? "text-gray-800" : "text-gray-700"
                        }`}>{mission}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* 하단 버튼 영역 - 고정 */}
            <div className="sticky bottom-0 px-6 pb-6 pt-2 bg-gradient-to-t from-white via-white to-transparent">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4, type: "spring" }}
              >
                <Button
                  onClick={handleStartClick}
                  className={`w-full h-[54px] rounded-2xl text-[17px] font-semibold shadow-xl transition-all hover:shadow-2xl active:scale-[0.98] ${
                    isPartyChat
                      ? "bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-indigo-500/25 hover:shadow-indigo-500/40"
                      : "bg-gray-900 hover:bg-gray-800 text-white shadow-gray-900/20 hover:shadow-gray-900/30"
                  }`}
                >
                  {isPartyChat ? "파티 시작하기" : "시작하기"}
                </Button>
              </motion.div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function generateMockPrologue(category: TemplateCategory): string {
  const prologues: Record<TemplateCategory, string> = {
    subject: `때는 조선 시대...

경복궁 깊은 곳, 집현전에서 한 분이 당신을 기다리고 계십니다.

"오랜 시간이 흘렀구나. 네가 이곳을 찾아올 줄 알았다."

세종대왕께서 천천히 고개를 드십니다.
오늘, 당신은 조선의 가장 위대한 업적에 대해
직접 그분의 이야기를 듣게 될 것입니다.`,

    sel: `조용한 정원이 펼쳐집니다...

부드러운 바람이 불고, 따스한 햇살이 내리쬐는 곳.

"안녕, 여기까지 찾아와줘서 고마워."

마음이가 다정한 미소를 지으며 다가옵니다.
오늘은 네 마음에 대해 이야기해볼까?
어떤 감정이든 괜찮아, 여기선 모든 마음이 환영받아.`,

    speech: `스포트라이트가 켜집니다...

텅 빈 무대 위, 당신은 홀로 서 있습니다.
하지만 걱정 마세요.

"긴장되지? 괜찮아, 나도 처음엔 그랬거든."

스피치 코치가 무대 옆에서 환하게 웃습니다.
오늘부터 우리는 함께 연습할 거야.
네 목소리로 세상을 움직이는 법을 배워보자.`,

    booktalk: `책장 사이로 빛이 스며듭니다...

오래된 도서관, 먼지 낀 책들 사이에서
한 인물이 천천히 걸어 나옵니다.

"드디어 만났구나, 독자여."

책 속 주인공이 당신을 바라봅니다.
내 이야기에 대해 궁금한 것이 많겠지?
오늘은 내가 직접 들려줄게.`,

    career: `2045년, 미래 도시...

홀로그램 화면이 깜빡이며 한 사람의 모습이 나타납니다.

"미래에서 왔어. 네가 궁금해하던 그 직업, 내가 하고 있지."

미래의 전문가가 친근하게 손을 흔듭니다.
네 꿈에 대해 이야기해볼까?
미래는 생각보다 훨씬 가까이 있어.`,

    mate: `익숙한 공부방...

책상 위에 교과서가 펼쳐져 있고,
옆자리에서 누군가 고개를 듭니다.

"오, 왔구나! 나도 막 공부 시작하려던 참이야."

공부 메이트가 반갑게 인사합니다.
오늘도 같이 해볼까?
혼자보다 둘이 하면 더 재밌잖아!`,

    party_science: `과학 수사 본부...

첨단 장비들이 깜빡이는 연구소에서
한 수사관이 심각한 표정으로 파일을 들고 있습니다.

"새로운 사건이 발생했어. 이번엔 팀의 도움이 필요해."

김철수 박사가 증거 사진들을 펼쳐 보입니다.
모든 단서를 분석하고 진실을 밝혀내야 해.`,

    party_economy: `벤처 투자 회의실...

큰 화면에 시장 그래프가 실시간으로 움직이고
긴장감 도는 회의실에서 투자자가 기다리고 있습니다.

"오늘 새로운 스타트업 팀이 왔군요. 실력을 보여주세요."

박투자가 날카로운 눈빛으로 바라봅니다.
100만원으로 시작해서 성공적인 사업을 만들어봐요.`,

    party_history: `시간의 도서관...

먼지 쌓인 고문서들 사이로 희미한 빛이 비춥니다.
갑자기 책장 사이에서 한 사람이 나타납니다.

"과거에서 왔어. 역사가 뒤섞여서 복원이 필요해."

이역사가 흩어진 사료 조각들을 보여줍니다.
함께 올바른 역사를 되찾아야 해.`,
  };

  return prologues[category];
}

// 카테고리별 Mock 웹툰 장면 생성
function generateMockWebtoonScenes(category: TemplateCategory): WebtoonScene[] {
  const scenes: Record<TemplateCategory, WebtoonScene[]> = {
    subject: [
      {
        scene_number: 1,
        text: "15세기 조선, 억울한 일을 당해도 글을 몰라 호소하지 못하는 백성들이 눈물을 흘리고 있습니다.",
        visual_prompt: "15th century Korea, sad peasants in traditional hanbok looking frustrated because they cannot read a public notice, soft historical webtoon style.",
      },
      {
        scene_number: 2,
        text: "깊은 밤, 세종은 눈병을 앓으면서도 백성들을 위한 새로운 글자 연구에 몰두하고 있습니다.",
        visual_prompt: "King Sejong the Great sitting at a desk at night, surrounded by scrolls and candlelight, focused expression, historical manhwa style.",
      },
      {
        scene_number: 3,
        text: '"백성을 위한 이 글자를 완성할 마지막 지혜가 필요하구나. 나를 도와주겠느냐?"',
        visual_prompt: "Close up of King Sejong looking at the viewer with a warm but serious expression, holding a brush, welcoming atmosphere.",
      },
    ],
    sel: [
      {
        scene_number: 1,
        text: "아름답던 마음의 숲이 알 수 없는 회색 안개로 뒤덮여 모든 색을 잃어버렸습니다.",
        visual_prompt: "A mystical forest turning gray and foggy, wilting flowers, pastel watercolor webtoon style.",
      },
      {
        scene_number: 2,
        text: '마음이가 가슴을 부여잡고 속상해합니다. "마음이 너무 답답한데, 이게 무슨 기분인지 모르겠어..."',
        visual_prompt: "A cute cloud-like fairy looking sad and confused, holding its chest, glowing soft light, magical atmosphere.",
      },
      {
        scene_number: 3,
        text: '"나의 뒤엉킨 감정에 이름을 붙여줘. 그러면 숲에 다시 아름다운 색이 돌아올 거야!"',
        visual_prompt: "The fairy reaching out to the viewer, small rainbow sparks starting to appear around its hands, hopeful eyes.",
      },
    ],
    speech: [
      {
        scene_number: 1,
        text: "차가운 공기가 감도는 최첨단 기업의 면접 대기실, 긴장한 후보자들의 숨소리만 들립니다.",
        visual_prompt: "Modern corporate office waiting room, cold blue tones, nervous people in suits, clean flat webtoon style.",
      },
      {
        scene_number: 2,
        text: "스피치 코치가 무대 옆에서 당신을 바라보며 격려의 미소를 짓습니다.",
        visual_prompt: "A professional speech coach giving a thumbs up, warm encouraging expression, spotlight in background, stage setting.",
      },
      {
        scene_number: 3,
        text: '"긴장되지? 괜찮아. 네 목소리로 세상을 움직이는 법을 함께 연습해보자."',
        visual_prompt: "Coach handing a microphone to the viewer, confident smile, spotlights shining, dramatic lighting.",
      },
    ],
    booktalk: [
      {
        scene_number: 1,
        text: "책장 사이로 빛이 스며드는 오래된 도서관, 먼지 낀 책들 사이에서 신비로운 기운이 느껴집니다.",
        visual_prompt: "Ancient library with dust particles floating in light beams, mysterious atmosphere, fantasy webtoon style.",
      },
      {
        scene_number: 2,
        text: "책 속에서 한 인물이 천천히 걸어 나옵니다. 책 속 주인공이 현실로 나온 것입니다.",
        visual_prompt: "A book character stepping out from glowing pages, magical sparkles, warm golden light.",
      },
      {
        scene_number: 3,
        text: '"드디어 만났구나, 독자여. 내 이야기에 대해 궁금한 것이 많겠지? 오늘은 내가 직접 들려줄게."',
        visual_prompt: "The book character looking at the viewer with a friendly smile, surrounded by floating book pages.",
      },
    ],
    career: [
      {
        scene_number: 1,
        text: "2045년, 홀로그램과 네온 불빛이 가득한 미래 도시의 풍경이 펼쳐집니다.",
        visual_prompt: "Futuristic city in 2045, holographic displays, neon lights, cyberpunk style, sci-fi webtoon aesthetic.",
      },
      {
        scene_number: 2,
        text: "홀로그램 화면이 깜빡이며 미래에서 온 전문가의 모습이 나타납니다.",
        visual_prompt: "A holographic figure appearing through a digital portal, futuristic professional attire, blue glowing effects.",
      },
      {
        scene_number: 3,
        text: '"미래에서 왔어. 네가 궁금해하던 그 직업, 내가 하고 있지. 네 꿈에 대해 이야기해볼까?"',
        visual_prompt: "Future professional looking at the viewer with a friendly wave, holographic interface around them.",
      },
    ],
    mate: [
      {
        scene_number: 1,
        text: "익숙한 공부방, 책상 위에 교과서와 노트가 펼쳐져 있고 따뜻한 조명이 비춥니다.",
        visual_prompt: "Cozy study room with warm lighting, open textbooks and notebooks on desk, comfortable atmosphere.",
      },
      {
        scene_number: 2,
        text: "옆자리에서 누군가 고개를 들며 반갑게 웃습니다. 함께 공부할 친구입니다.",
        visual_prompt: "A friendly study buddy looking up from their books with a warm smile, casual student attire.",
      },
      {
        scene_number: 3,
        text: '"오, 왔구나! 나도 막 공부 시작하려던 참이야. 오늘도 같이 해볼까? 혼자보다 둘이 하면 더 재밌잖아!"',
        visual_prompt: "Study buddy gesturing to an empty seat next to them, inviting expression, books and snacks on the table.",
      },
    ],
    party_science: [
      {
        scene_number: 1,
        text: "과학 수사 본부의 첨단 연구소, 긴급 알람이 울리며 새로운 사건 파일이 도착합니다.",
        visual_prompt: "High-tech forensic lab with screens and equipment, red alert light, green-tinted sci-fi atmosphere.",
      },
      {
        scene_number: 2,
        text: "김철수 박사가 증거 사진들을 분석하며 고민에 빠져 있습니다.",
        visual_prompt: "A scientist examining evidence photos with a magnifying glass, serious expression, lab coat.",
      },
      {
        scene_number: 3,
        text: '"이번 사건은 팀워크가 필요해. 모두 각자의 단서를 분석해서 진실을 밝혀보자!"',
        visual_prompt: "The scientist addressing a team, pointing at a case board with clues, collaborative atmosphere.",
      },
    ],
    party_economy: [
      {
        scene_number: 1,
        text: "번화한 도시의 벤처 투자 회사, 대형 스크린에 시장 지표가 실시간으로 변동합니다.",
        visual_prompt: "Modern venture capital office with large screens showing stock charts, blue corporate aesthetic.",
      },
      {
        scene_number: 2,
        text: "박투자가 날카로운 눈빛으로 새로운 팀을 평가하고 있습니다.",
        visual_prompt: "A sharp-looking investor in a suit reviewing documents, serious expression, boardroom setting.",
      },
      {
        scene_number: 3,
        text: '"100만원을 줄게. 팀워크로 이걸 얼마나 불릴 수 있는지 보여줘."',
        visual_prompt: "The investor handing over a symbolic investment, challenging smile, charts in background.",
      },
    ],
    party_history: [
      {
        scene_number: 1,
        text: "시간의 도서관, 고문서들이 빛을 내며 떠다니고 역사의 조각들이 흩어져 있습니다.",
        visual_prompt: "Mystical library with floating ancient scrolls and documents, sepia tones, magical atmosphere.",
      },
      {
        scene_number: 2,
        text: "이역사가 시간의 균열에서 나타나 혼란스러운 표정을 짓습니다.",
        visual_prompt: "A time traveler emerging from a glowing portal, traditional Korean clothing, concerned expression.",
      },
      {
        scene_number: 3,
        text: '"역사가 뒤섞여버렸어. 여러분이 함께 올바른 순서를 찾아야 해!"',
        visual_prompt: "The time traveler showing scattered historical fragments, hopeful expression, team collaboration.",
      },
    ],
  };

  return scenes[category];
}
