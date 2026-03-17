"use client";

import { createContext, useContext, type ReactNode } from "react";
import { type PartyTheme, THEME_CONFIGS, type ThemeConfig } from "@/lib/party/types";

// 테마 컨텍스트
interface ThemeContextValue {
  theme: PartyTheme;
  config: ThemeConfig;
  colors: ThemeConfig["colors"];
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// 테마 훅
export function usePartyTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("usePartyTheme must be used within a ThemeWrapper");
  }
  return context;
}

interface ThemeWrapperProps {
  theme: PartyTheme;
  children: ReactNode;
}

export function ThemeWrapper({ theme, children }: ThemeWrapperProps) {
  const config = THEME_CONFIGS[theme];

  // CSS 변수로 테마 색상 적용
  const themeStyles = {
    "--theme-primary": config.colors.primary,
    "--theme-secondary": config.colors.secondary,
    "--theme-accent": config.colors.accent,
    "--theme-background": config.colors.background,
    "--theme-text": config.colors.text,
  } as React.CSSProperties;

  return (
    <ThemeContext.Provider value={{ theme, config, colors: config.colors }}>
      <div style={themeStyles} className="theme-wrapper">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

// 테마별 배경 그라데이션 컴포넌트
export function ThemeBackground({ children }: { children: ReactNode }) {
  const { theme, colors } = usePartyTheme();

  const gradients: Record<PartyTheme, string> = {
    SCIENCE: `linear-gradient(135deg, ${colors.background} 0%, #D1FAE5 50%, ${colors.background} 100%)`,
    ECONOMY: `linear-gradient(135deg, ${colors.background} 0%, #DBEAFE 50%, ${colors.background} 100%)`,
    HISTORY: `linear-gradient(135deg, ${colors.background} 0%, #FEF3C7 50%, ${colors.background} 100%)`,
  };

  return (
    <div
      className="min-h-screen"
      style={{ background: gradients[theme] }}
    >
      {children}
    </div>
  );
}

// 테마 아이콘 배지
export function ThemeBadge({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const { config, colors } = usePartyTheme();

  const sizes = {
    sm: "w-8 h-8 text-lg",
    md: "w-12 h-12 text-2xl",
    lg: "w-16 h-16 text-3xl",
  };

  return (
    <div
      className={`${sizes[size]} rounded-2xl flex items-center justify-center shadow-lg`}
      style={{
        background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
      }}
    >
      <span>{config.icon}</span>
    </div>
  );
}

// 테마 타이틀
export function ThemeTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const { colors } = usePartyTheme();

  return (
    <div>
      <h1
        className="text-2xl font-bold"
        style={{ color: colors.text }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm mt-1 opacity-80" style={{ color: colors.text }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

// 테마 버튼
export function ThemeButton({
  children,
  variant = "primary",
  onClick,
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const { colors } = usePartyTheme();

  const baseStyles = "px-4 py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center gap-2";

  const variants = {
    primary: {
      background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
      color: "#FFFFFF",
      boxShadow: `0 4px 14px ${colors.primary}40`,
    },
    secondary: {
      background: colors.background,
      color: colors.text,
      border: `1px solid ${colors.primary}30`,
    },
    ghost: {
      background: "transparent",
      color: colors.text,
    },
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${disabled ? "opacity-50 cursor-not-allowed" : "hover:scale-[1.02] active:scale-[0.98]"} ${className}`}
      style={variants[variant]}
    >
      {children}
    </button>
  );
}

// 테마 카드
export function ThemeCard({
  children,
  className = "",
  highlighted = false,
}: {
  children: ReactNode;
  className?: string;
  highlighted?: boolean;
}) {
  const { colors } = usePartyTheme();

  return (
    <div
      className={`rounded-2xl p-5 transition-all duration-200 ${className}`}
      style={{
        background: highlighted ? colors.background : "#FFFFFF",
        border: highlighted ? `2px solid ${colors.primary}` : "1px solid #E5E7EB",
        boxShadow: highlighted
          ? `0 4px 20px ${colors.primary}20`
          : "0 2px 8px rgba(0,0,0,0.04)",
      }}
    >
      {children}
    </div>
  );
}

// 테마 프로그레스 바
export function ThemeProgress({
  value,
  max = 100,
  label,
  showValue = true,
}: {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
}) {
  const { colors } = usePartyTheme();
  const percentage = Math.min((value / max) * 100, 100);

  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-2">
          {label && (
            <span className="text-sm font-medium" style={{ color: colors.text }}>
              {label}
            </span>
          )}
          {showValue && (
            <span className="text-sm font-bold" style={{ color: colors.primary }}>
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}
      <div
        className="h-3 rounded-full overflow-hidden"
        style={{ background: `${colors.primary}20` }}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${percentage}%`,
            background: `linear-gradient(90deg, ${colors.primary}, ${colors.accent})`,
          }}
        />
      </div>
    </div>
  );
}
