"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type PrologueScene } from "@/lib/expansion";

interface ProloguePlayerProps {
  scenes: PrologueScene[];
  onComplete: () => void;
  /** 플레이스홀더 이미지 URL (실제 이미지 생성 전) */
  placeholderImages?: string[];
}

/**
 * 웹툰형 프롤로그 플레이어
 * - 3컷 시네마틱 연출
 * - 애플 스타일 부드러운 트랜지션
 * - 타자기 효과 텍스트
 */
export function ProloguePlayer({
  scenes,
  onComplete,
  placeholderImages,
}: ProloguePlayerProps) {
  const [currentScene, setCurrentScene] = useState(0);
  const [isTextComplete, setIsTextComplete] = useState(false);
  const [showSkip, setShowSkip] = useState(false);

  // 3초 후 스킵 버튼 표시
  useEffect(() => {
    const timer = setTimeout(() => setShowSkip(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  // 다음 장면으로 이동
  const goToNextScene = useCallback(() => {
    if (currentScene < scenes.length - 1) {
      setCurrentScene((prev) => prev + 1);
      setIsTextComplete(false);
    } else {
      onComplete();
    }
  }, [currentScene, scenes.length, onComplete]);

  // 텍스트 완료 처리
  const handleTextComplete = useCallback(() => {
    setIsTextComplete(true);
  }, []);

  const scene = scenes[currentScene];
  const isLastScene = currentScene === scenes.length - 1;

  // 장면별 배경 그라디언트 (이미지가 없을 때 사용)
  const moodGradients: Record<PrologueScene["mood"], string> = {
    calm: "from-blue-900/90 via-indigo-900/80 to-purple-900/90",
    tense: "from-slate-900/95 via-gray-900/90 to-zinc-900/95",
    hopeful: "from-amber-900/80 via-orange-900/70 to-yellow-900/80",
    mysterious: "from-violet-950/90 via-purple-900/85 to-indigo-950/90",
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* 배경 이미지/그라디언트 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScene}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 1.2, ease: [0.25, 0.1, 0.25, 1] }}
        >
          {/* 플레이스홀더 또는 그라디언트 배경 */}
          {placeholderImages?.[currentScene] ? (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${placeholderImages[currentScene]})` }}
            />
          ) : (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${moodGradients[scene.mood]}`}
            />
          )}

          {/* 무드별 오버레이 효과 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

          {/* 미스터리 효과: 떠다니는 파티클 */}
          {scene.mood === "mysterious" && <FloatingParticles />}

          {/* 희망적 효과: 빛 줄기 */}
          {scene.mood === "hopeful" && <LightRays />}
        </motion.div>
      </AnimatePresence>

      {/* 장면 인디케이터 */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {scenes.map((_, index) => (
          <motion.div
            key={index}
            className={`h-1 rounded-full transition-all duration-500 ${
              index === currentScene
                ? "w-8 bg-white"
                : index < currentScene
                ? "w-4 bg-white/60"
                : "w-4 bg-white/30"
            }`}
          />
        ))}
      </div>

      {/* 스킵 버튼 */}
      <AnimatePresence>
        {showSkip && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onComplete}
            className="absolute top-8 right-8 px-4 py-2 text-sm text-white/60 hover:text-white transition-colors z-10"
          >
            건너뛰기 →
          </motion.button>
        )}
      </AnimatePresence>

      {/* 텍스트 컨테이너 */}
      <div
        className={`absolute left-0 right-0 z-10 px-6 ${
          scene.textPosition === "top"
            ? "top-24"
            : scene.textPosition === "center"
            ? "top-1/2 -translate-y-1/2"
            : "bottom-32"
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScene}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1], delay: 0.3 }}
            className="max-w-2xl mx-auto"
          >
            {/* 반투명 텍스트 박스 */}
            <div className="bg-black/40 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-white/10">
              <TypewriterText
                text={scene.text}
                onComplete={handleTextComplete}
                key={currentScene}
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 다음 버튼 */}
      <AnimatePresence>
        {isTextComplete && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute bottom-12 left-1/2 -translate-x-1/2 z-10"
          >
            <motion.button
              onClick={goToNextScene}
              className="group flex items-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full border border-white/20 text-white font-medium transition-all"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <span>{isLastScene ? "대화 시작하기" : "다음"}</span>
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 장면 번호 (좌하단) */}
      <div className="absolute bottom-8 left-8 text-white/40 text-sm font-mono z-10">
        {currentScene + 1} / {scenes.length}
      </div>
    </div>
  );
}

/**
 * 타자기 효과 텍스트 컴포넌트
 */
function TypewriterText({
  text,
  onComplete,
}: {
  text: string;
  onComplete: () => void;
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setDisplayedText("");
    setCurrentIndex(0);
  }, [text]);

  useEffect(() => {
    if (currentIndex < text.length) {
      const char = text[currentIndex];
      // 줄바꿈이나 공백은 빠르게, 일반 문자는 천천히
      const delay = char === "\n" ? 300 : char === " " ? 30 : 40;

      const timer = setTimeout(() => {
        setDisplayedText((prev) => prev + char);
        setCurrentIndex((prev) => prev + 1);
      }, delay);

      return () => clearTimeout(timer);
    } else if (currentIndex === text.length && text.length > 0) {
      onComplete();
    }
  }, [currentIndex, text, onComplete]);

  return (
    <p className="text-white text-lg md:text-xl leading-relaxed whitespace-pre-wrap">
      {displayedText}
      {currentIndex < text.length && (
        <motion.span
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="inline-block w-0.5 h-5 bg-white ml-0.5 align-middle"
        />
      )}
    </p>
  );
}

/**
 * 떠다니는 파티클 효과 (mysterious 무드용)
 */
function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-white/30 rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -100, 0],
            opacity: [0, 0.6, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 4,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/**
 * 빛 줄기 효과 (hopeful 무드용)
 */
function LightRays() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute -top-1/2 left-1/2 w-[200%] h-[200%] -translate-x-1/2"
        style={{
          background:
            "conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.03) 10deg, transparent 20deg, transparent 40deg, rgba(255,255,255,0.02) 50deg, transparent 60deg)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}
