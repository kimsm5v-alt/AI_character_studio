"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Wand2,
  FolderOpen,
  BarChart3,
  Settings,
  Bell,
  User,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const navItems: NavItem[] = [
  {
    id: "studio",
    label: "스튜디오",
    href: "/builder",
    icon: Wand2,
    description: "수업/캐릭터 제작",
  },
  {
    id: "projects",
    label: "프로젝트",
    href: "/admin",
    icon: FolderOpen,
    description: "내 작업물 관리",
  },
  {
    id: "dashboard",
    label: "대시보드",
    href: "/admin/dashboard",
    icon: BarChart3,
    description: "수업 결과 분석",
  },
  {
    id: "settings",
    label: "설정",
    href: "/admin/settings",
    icon: Settings,
    description: "계정 및 학생 관리",
  },
];

interface GNBProps {
  className?: string;
}

export function GNB({ className }: GNBProps) {
  const pathname = usePathname();

  // 현재 활성화된 메뉴 확인
  const getActiveNav = () => {
    for (const item of navItems) {
      if (item.href === pathname) return item.id;
      if (item.id === "dashboard" && pathname.startsWith("/admin/dashboard")) return item.id;
      if (item.id === "projects" && pathname === "/admin") return item.id;
      if (item.id === "settings" && pathname.startsWith("/admin/settings")) return item.id;
    }
    // 기본값
    if (pathname.startsWith("/builder")) return "studio";
    return null;
  };

  const activeNav = getActiveNav();

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 ${className || ""}`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold text-gray-900 tracking-tight hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">E</span>
            </div>
            <span>에듀크랙</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = activeNav === item.id;
              const Icon = item.icon;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="relative px-4 py-2 group"
                >
                  <div
                    className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-blue-600"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>

                  {/* Active Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="gnb-indicator"
                      className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full"
                      initial={false}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 35,
                      }}
                    />
                  )}

                  {/* Hover Tooltip */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1.5 bg-gray-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap pointer-events-none">
                    {item.description}
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45" />
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Button
              asChild
              className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white font-medium rounded-xl shadow-md hover:shadow-lg transition-all"
            >
              <a href="/docs/에듀크랙_서비스_소개서.html" target="_blank" rel="noopener noreferrer">
                <FileText className="w-4 h-4 mr-2" />
                서비스 소개
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl"
            >
              <Bell className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl"
            >
              <User className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
