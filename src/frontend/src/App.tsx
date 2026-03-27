import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Timer,
  Video,
  Volume2,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { HabitTracker } from "./components/HabitTracker";
import { PomodoroTimer } from "./components/PomodoroTimer";
import { StopwatchWidget } from "./components/StopwatchWidget";
import { ThemeSwitcher, initTheme } from "./components/ThemeSwitcher";
import { TimerWidget } from "./components/TimerWidget";
import { TodoList } from "./components/TodoList";
import { VideoCallPortal } from "./components/VideoCallPortal";
import { WeeklyPlanner } from "./components/WeeklyPlanner";
import { WhiteNoise } from "./components/WhiteNoise";
import { useInternetIdentity } from "./hooks/useInternetIdentity";

// Initialize theme before first render
initTheme();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000 } },
});

type Section = "dashboard" | "timers" | "video" | "noise";

const NAV_ITEMS: {
  id: Section;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "timers", label: "Timers", icon: Timer },
  { id: "video", label: "Video Call", icon: Video },
  { id: "noise", label: "White Noise", icon: Volume2 },
];

function AppShell() {
  const { login, clear, loginStatus, identity, isInitializing } =
    useInternetIdentity();
  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  // Ensure theme persists across renders
  useEffect(() => {
    initTheme();
  }, []);

  const isLoggedIn = loginStatus === "success" && !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const displayName = identity?.getPrincipal().toString().slice(0, 8) ?? "";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Brand */}
        <div className="px-5 py-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal/20 flex items-center justify-center">
              <Zap className="w-4 h-4 text-teal" />
            </div>
            <span className="font-display text-lg font-bold text-foreground">
              FocusFlow
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeSection === id
                  ? "bg-teal/15 text-teal"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              }`}
              data-ocid={`nav.${id}.link`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* Theme Switcher */}
        <ThemeSwitcher />

        {/* User */}
        <div className="px-4 py-4 border-t border-sidebar-border">
          {isInitializing ? (
            <div className="text-xs text-muted-foreground">Loading...</div>
          ) : isLoggedIn ? (
            <div className="flex flex-col gap-2">
              <div className="text-xs text-muted-foreground truncate">
                <span className="text-foreground font-medium">Connected</span>
              </div>
              <div className="text-xs font-mono text-muted-foreground truncate">
                {displayName}…
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={clear}
                className="text-muted-foreground hover:text-foreground justify-start px-0 h-7 text-xs"
                data-ocid="auth.logout.button"
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" /> Log out
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={login}
              disabled={isLoggingIn}
              className="w-full bg-teal text-primary-foreground hover:opacity-90"
              data-ocid="auth.login.button"
            >
              <LogIn className="w-3.5 h-3.5 mr-1.5" />
              {isLoggingIn ? "Connecting..." : "Login"}
            </Button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="font-display text-4xl font-bold text-foreground">
              {activeSection === "noise"
                ? "White Noise"
                : activeSection === "timers"
                  ? "Timers"
                  : activeSection === "video"
                    ? "Video Call"
                    : "Welcome Back!"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {activeSection === "noise"
                ? "Ambient sounds to boost focus and relaxation"
                : activeSection === "timers"
                  ? "Track your time with precision"
                  : activeSection === "video"
                    ? "Connect with friends and colleagues"
                    : today}
            </p>
          </motion.div>

          {!isLoggedIn && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-6 p-4 rounded-xl border border-teal/30 bg-teal/5 text-sm text-muted-foreground"
              data-ocid="auth.login_prompt.card"
            >
              <span className="text-foreground font-medium">
                Login to sync your data
              </span>{" "}
              — your habits, tasks, and settings will be saved on-chain.
              <Button
                size="sm"
                onClick={login}
                disabled={isLoggingIn}
                className="ml-3 bg-teal text-primary-foreground hover:opacity-90 h-7 text-xs"
                data-ocid="auth.login_prompt.button"
              >
                Login
              </Button>
            </motion.div>
          )}

          {/* Dashboard Section */}
          {activeSection === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-5"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <DashCard
                  title="Habit Tracker"
                  action={
                    <span className="text-xs text-muted-foreground">Daily</span>
                  }
                >
                  <HabitTracker />
                </DashCard>
                <DashCard
                  title="To-Do List"
                  action={
                    <span className="text-xs text-muted-foreground">
                      Checklist
                    </span>
                  }
                >
                  <TodoList />
                </DashCard>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-5">
                <DashCard
                  title="Pomodoro"
                  action={
                    <span className="text-xs text-muted-foreground">Focus</span>
                  }
                >
                  <PomodoroTimer />
                </DashCard>
                <DashCard
                  title="Weekly Planner"
                  action={
                    <span className="text-xs text-muted-foreground">
                      Next 7 Days
                    </span>
                  }
                >
                  <WeeklyPlanner />
                </DashCard>
              </div>
            </motion.div>
          )}

          {/* Timers Section */}
          {activeSection === "timers" && (
            <motion.div
              key="timers"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-5"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <DashCard
                  title="Timer"
                  action={
                    <span className="text-xs text-muted-foreground">
                      Countdown
                    </span>
                  }
                >
                  <TimerWidget />
                </DashCard>
                <DashCard
                  title="Stopwatch"
                  action={
                    <span className="text-xs text-muted-foreground">
                      Elapsed time
                    </span>
                  }
                >
                  <StopwatchWidget />
                </DashCard>
              </div>
            </motion.div>
          )}

          {/* Video Call Section */}
          {activeSection === "video" && (
            <motion.div
              key="video"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <DashCard
                title="Video Call Portal"
                action={
                  <span className="text-xs text-muted-foreground">WebRTC</span>
                }
              >
                <VideoCallPortal />
              </DashCard>
            </motion.div>
          )}

          {/* White Noise Section */}
          {activeSection === "noise" && (
            <motion.div
              key="noise"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <DashCard
                title="Ambient Sound Player"
                action={
                  <span className="text-xs text-muted-foreground">
                    Web Audio API
                  </span>
                }
              >
                <WhiteNoise />
              </DashCard>
            </motion.div>
          )}
        </div>

        {/* Footer */}
        <footer className="px-6 py-4 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}

function DashCard({
  title,
  action,
  children,
}: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-card border border-border shadow-card p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </motion.div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
      <Toaster richColors />
    </QueryClientProvider>
  );
}
