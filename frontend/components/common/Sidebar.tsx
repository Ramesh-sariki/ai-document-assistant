"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  BookOpen,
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

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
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
    { dot: string; badgeText: string; detailText: string }
  > = {
    checking: {
      dot: "bg-slate-400 animate-pulse",
      badgeText: "Checking...",
      detailText: "Probing FastAPI & Ollama",
    },
    online: {
      dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]",
      badgeText: "Online",
      detailText: "FastAPI + Qwen2.5 3B",
    },
    degraded: {
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]",
      badgeText: "LLM Offline",
      detailText: "FastAPI Up • Ollama Down",
    },
    offline: {
      dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]",
      badgeText: "Offline",
      detailText: "FastAPI Unreachable",
    },
  };

  const currentStatus = statusConfig[runtimeState];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 text-white md:hidden">
        <div className="flex items-center gap-2 font-semibold">
          <BookOpen className="h-5 w-5 text-indigo-400" />
          <span>DocAssist RAG</span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200"
            title={currentStatus.detailText}
          >
            <span className={`h-2 w-2 rounded-full ${currentStatus.dot}`} />
            <span>{currentStatus.badgeText}</span>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="rounded-lg p-1.5 hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileOpen ? "flex" : "hidden"
        } shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-100 md:flex md:h-full md:w-64`}
      >
        <div className="hidden items-center gap-2.5 border-b border-slate-800 px-6 py-5 md:flex">
          <BookOpen className="h-6 w-6 text-indigo-400" />
          <div>
            <h1 className="text-base font-bold tracking-tight">DocAssist RAG</h1>
            <p className="text-xs text-slate-400">Local AI PDF Assistant</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Live Runtime Heartbeat Footer */}
        <div className="shrink-0 border-t border-slate-800 p-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${currentStatus.dot}`}
                />
                <span className="text-xs font-semibold text-slate-200">
                  Runtime: {currentStatus.badgeText}
                </span>
              </div>

              <button
                type="button"
                onClick={() => pollHealth(true)}
                disabled={isRefreshing}
                title="Refresh runtime status"
                className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            <p className="mt-1.5 text-[11px] text-slate-400">
              {currentStatus.detailText}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              ChromaDB • Auto-ping 15s
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}