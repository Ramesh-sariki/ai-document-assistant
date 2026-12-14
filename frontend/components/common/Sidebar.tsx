"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Menu,
  X,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { checkBackendHealth } from "@/services/api";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Documents", href: "/documents", icon: FileText },
  { name: "Chat", href: "/chat", icon: MessageSquare },
];

type RuntimeState = "checking" | "online" | "degraded" | "offline";

function DocuMindLogo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Crisp Document Frame */}
      <path
        d="M6.5 3.75H13.75L18.25 8.25V18.25C18.25 19.3546 17.3546 20.25 16.25 20.25H6.5C5.39543 20.25 4.5 19.3546 4.5 18.25V5.75C4.5 4.64543 5.39543 3.75 6.5 3.75Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Folded Corner */}
      <path
        d="M13.5 3.75V8.5H18.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Semantic Knowledge Lines */}
      <path
        d="M8 12.25H11.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M8 15.75H10.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* AI Neural Spark Node */}
      <path
        d="M15 11.25L15.75 13.25L17.75 14L15.75 14.75L15 16.75L14.25 14.75L12.25 14L14.25 13.25L15 11.25Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [runtimeState, setRuntimeState] = useState<RuntimeState>("checking");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pollHealth = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const health = await checkBackendHealth();
      if (health.status === "healthy" && health.ollama_status === "connected") {
        setRuntimeState("online");
      } else if (health.status === "healthy") {
        setRuntimeState("degraded");
      } else {
        setRuntimeState("offline");
      }
    } catch {
      setRuntimeState("offline");
    } finally {
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    pollHealth();
    const intervalId = setInterval(() => {
      pollHealth();
    }, 15000);

    return () => clearInterval(intervalId);
  }, [pollHealth]);

  const statusConfig: Record<
    RuntimeState,
    { dot: string; ring: string; badgeText: string; detailText: string }
  > = {
    checking: {
      dot: "bg-zinc-400 animate-pulse",
      ring: "ring-zinc-700/80",
      badgeText: "Checking...",
      detailText: "Probing FastAPI & Ollama",
    },
    online: {
      dot: "bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.75)]",
      ring: "ring-teal-500/20",
      badgeText: "Online",
      detailText: "FastAPI + Qwen2.5 3B",
    },
    degraded: {
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]",
      ring: "ring-amber-500/20",
      badgeText: "LLM Offline",
      detailText: "FastAPI Up • Ollama Down",
    },
    offline: {
      dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]",
      ring: "ring-rose-500/20",
      badgeText: "Offline",
      detailText: "FastAPI Unreachable",
    },
  };

  const currentStatus = statusConfig[runtimeState];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800/80 bg-zinc-950 px-4 py-3 text-zinc-100 md:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5 font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-teal-500 text-white shadow-sm ring-1 ring-inset ring-white/20">
            <DocuMindLogo className="h-4.5 w-4.5" />
          </div>
          <span className="tracking-tight text-white">
            DocuMind <span className="text-violet-400">AI</span>
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          <div
            className={`flex items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 ring-1 ring-inset ${currentStatus.ring}`}
            title={currentStatus.detailText}
          >
            <span className={`h-2 w-2 rounded-full ${currentStatus.dot}`} />
            <span>{currentStatus.badgeText}</span>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Obsidian Sidebar Navigation (Collapsible on Desktop) */}
      <aside
        className={`${
          mobileOpen ? "flex" : "hidden"
        } shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950 text-zinc-100 transition-all duration-200 md:flex md:h-full ${
          isCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        {/* Brand Identity Header + Top-Right Hamburger Toggle */}
        <div
          className={`hidden items-center border-b border-zinc-800/80 py-5 md:flex ${
            isCollapsed ? "justify-center px-3" : "justify-between px-4"
          }`}
        >
          {!isCollapsed && (
            <Link
              href="/dashboard"
              className="group flex items-center gap-3 overflow-hidden"
            >
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-violet-950/60 ring-1 ring-inset ring-white/20 transition-transform duration-200 group-hover:scale-105">
                <DocuMindLogo className="h-5 w-5" />
              </div>
              <div className="truncate">
                <h1 className="truncate text-sm font-bold tracking-tight text-white">
                  DocuMind <span className="text-violet-400">AI</span>
                </h1>
                <p className="truncate text-[11px] text-zinc-400">
                  Intelligent PDF Workspace
                </p>
              </div>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.name : undefined}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center rounded-full py-2.5 text-sm font-medium transition-all ${
                  isCollapsed
                    ? "justify-center px-2.5"
                    : "justify-between px-3.5"
                } ${
                  isActive
                    ? "bg-white/10 text-white shadow-xs ring-1 ring-inset ring-white/15"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? "text-violet-400"
                        : "text-zinc-500 group-hover:text-zinc-300"
                    }`}
                  />
                  {!isCollapsed && <span>{item.name}</span>}
                </span>
                {!isCollapsed && isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Live Runtime Heartbeat Footer */}
        <div className="shrink-0 border-t border-zinc-800/80 p-3.5">
          {isCollapsed ? (
            <div
              title={`${currentStatus.badgeText}: ${currentStatus.detailText}`}
              className={`flex flex-col items-center gap-2 rounded-2xl bg-zinc-900/90 py-3 ring-1 ring-inset ${currentStatus.ring}`}
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${currentStatus.dot}`}
              />
              <button
                type="button"
                onClick={() => pollHealth(true)}
                disabled={isRefreshing}
                title="Refresh runtime status"
                className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          ) : (
            <div
              className={`rounded-2xl bg-zinc-900/90 p-3 ring-1 ring-inset ${currentStatus.ring}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${currentStatus.dot}`}
                  />
                  <span className="text-xs font-semibold text-zinc-100">
                    {currentStatus.badgeText}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => pollHealth(true)}
                  disabled={isRefreshing}
                  title="Refresh runtime status"
                  className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              <p className="mt-1.5 text-[11px] font-medium text-zinc-300">
                {currentStatus.detailText}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-500">
                ChromaDB • Auto-ping 15s
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}