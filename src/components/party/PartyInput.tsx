"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ChevronUp, ChevronDown } from "lucide-react";
import { usePartyTheme, ThemeButton } from "./ThemeWrapper";
import type { ThemeAction } from "@/lib/party/types";

interface PartyInputProps {
  onSendMessage: (content: string) => void;
  onAction: (actionId: string) => void;
  disabled?: boolean;
}

export function PartyInput({
  onSendMessage,
  onAction,
  disabled = false,
}: PartyInputProps) {
  const { colors, config } = usePartyTheme();
  const [inputValue, setInputValue] = useState("");
  const [showActions, setShowActions] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || disabled) return;

    onSendMessage(inputValue.trim());
    setInputValue("");
  };

  return (
    <div
      className="sticky bottom-0 border-t backdrop-blur-xl"
      style={{
        background: `${colors.background}F5`,
        borderColor: `${colors.primary}20`,
      }}
    >
      {/* 테마별 액션 버튼 영역 */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pt-4 overflow-hidden"
          >
            <div className="flex gap-2 justify-center flex-wrap">
              {config.actions.map((action, index) => (
                <motion.div
                  key={action.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <ActionButton
                    action={action}
                    colors={colors}
                    onClick={() => onAction(action.id)}
                    disabled={disabled}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 액션 토글 */}
      <div className="flex justify-center py-2">
        <button
          onClick={() => setShowActions(!showActions)}
          className="flex items-center gap-1 text-xs px-3 py-1 rounded-full transition-colors"
          style={{
            color: colors.text,
            background: `${colors.primary}10`,
          }}
        >
          {showActions ? (
            <>
              <ChevronDown className="w-3 h-3" />
              액션 숨기기
            </>
          ) : (
            <>
              <ChevronUp className="w-3 h-3" />
              액션 보기
            </>
          )}
        </button>
      </div>

      {/* 메시지 입력 */}
      <form onSubmit={handleSubmit} className="px-6 pb-6">
        <div
          className="flex gap-3 items-center rounded-2xl p-2 transition-all"
          style={{
            background: "#FFFFFF",
            border: `2px solid ${colors.primary}30`,
            boxShadow: `0 4px 20px ${colors.primary}10`,
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="메시지를 입력하세요..."
            disabled={disabled}
            className="flex-1 px-4 py-2.5 bg-transparent outline-none text-gray-900 placeholder:text-gray-400"
          />
          <motion.button
            type="submit"
            disabled={!inputValue.trim() || disabled}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-11 h-11 rounded-xl flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
              boxShadow: `0 4px 12px ${colors.primary}40`,
            }}
          >
            <Send className="w-5 h-5 text-white" />
          </motion.button>
        </div>
      </form>
    </div>
  );
}

// 액션 버튼 컴포넌트
function ActionButton({
  action,
  colors,
  onClick,
  disabled,
}: {
  action: ThemeAction;
  colors: { primary: string; secondary: string; background: string; text: string };
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      className="px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: "#FFFFFF",
        color: colors.text,
        border: `1px solid ${colors.primary}30`,
        boxShadow: `0 2px 8px ${colors.primary}15`,
      }}
    >
      <span className="text-lg">{action.icon}</span>
      <span>{action.label}</span>
    </motion.button>
  );
}
