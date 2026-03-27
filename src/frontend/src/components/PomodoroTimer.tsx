import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pause, Play, RotateCcw, Settings } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  usePomodoroSettings,
  useSavePomodoroSettings,
} from "../hooks/useQueries";

type SessionType = "work" | "shortBreak" | "longBreak";

const SESSION_LABELS: Record<SessionType, string> = {
  work: "Focus",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

function buildArcPath(cx: number, cy: number, r: number, progress: number) {
  const angle = progress * 2 * Math.PI - Math.PI / 2;
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  const largeArc = progress > 0.5 ? 1 : 0;
  if (progress >= 1) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.001} ${cy - r}`;
  }
  return `M ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${x} ${y}`;
}

export function PomodoroTimer() {
  const { data: settings } = usePomodoroSettings();
  const saveSettings = useSavePomodoroSettings();

  const workMins = Number(settings?.workMinutes ?? 25);
  const shortMins = Number(settings?.shortBreakMinutes ?? 5);
  const longMins = Number(settings?.longBreakMinutes ?? 15);

  const [session, setSession] = useState<SessionType>("work");
  const [timeLeft, setTimeLeft] = useState(workMins * 60);
  const [running, setRunning] = useState(false);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempWork, setTempWork] = useState(workMins.toString());
  const [tempShort, setTempShort] = useState(shortMins.toString());
  const [tempLong, setTempLong] = useState(longMins.toString());

  const totalRef = useRef(workMins * 60);
  const timerRef = useRef<number | null>(null);

  const getTotal = useCallback(
    (s: SessionType) => {
      if (s === "work") return workMins * 60;
      if (s === "shortBreak") return shortMins * 60;
      return longMins * 60;
    },
    [workMins, shortMins, longMins],
  );

  useEffect(() => {
    const total = getTotal(session);
    totalRef.current = total;
    setTimeLeft(total);
    setRunning(false);
  }, [session, getTotal]);

  useEffect(() => {
    if (!running) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setRunning(false);
          setPomodoroCount((count) => {
            if (session === "work") {
              const newCount = count + 1;
              if (newCount % 4 === 0) setSession("longBreak");
              else setSession("shortBreak");
              return newCount;
            }
            setSession("work");
            return count;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [running, session]);

  const reset = () => {
    setRunning(false);
    setTimeLeft(getTotal(session));
  };

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");
  const progress = totalRef.current > 0 ? 1 - timeLeft / totalRef.current : 0;

  const CX = 80;
  const CY = 80;
  const R = 64;
  const arcPath = buildArcPath(CX, CY, R, Math.max(0.001, progress));

  const handleSaveSettings = () => {
    saveSettings.mutate(
      {
        workMinutes: BigInt(Math.max(1, Number.parseInt(tempWork) || 25)),
        shortBreakMinutes: BigInt(Math.max(1, Number.parseInt(tempShort) || 5)),
        longBreakMinutes: BigInt(Math.max(1, Number.parseInt(tempLong) || 15)),
      },
      { onSuccess: () => setSettingsOpen(false) },
    );
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-1 bg-muted/40 rounded-lg p-0.5">
        {(["work", "shortBreak", "longBreak"] as SessionType[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSession(s)}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              session === s
                ? "bg-teal text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-ocid={`pomodoro.${s}.tab`}
          >
            {SESSION_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="relative">
        <svg
          width="160"
          height="160"
          aria-label="Pomodoro timer progress"
          role="img"
        >
          <title>Pomodoro timer progress</title>
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="none"
            stroke="oklch(0.25 0.02 220)"
            strokeWidth="8"
          />
          <path
            d={arcPath}
            fill="none"
            stroke="oklch(0.78 0.12 190)"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl font-bold text-foreground tracking-tight">
            {mm}:{ss}
          </span>
          <span className="text-xs text-muted-foreground mt-1">
            {SESSION_LABELS[session]}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => setRunning((r) => !r)}
          className="bg-teal text-primary-foreground hover:opacity-90"
          data-ocid="pomodoro.toggle.button"
        >
          {running ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          {running ? "Pause" : "Start"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={reset}
          className="border-border"
          data-ocid="pomodoro.reset.button"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              data-ocid="pomodoro.settings.open_modal_button"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent
            className="bg-card border-border"
            data-ocid="pomodoro.settings.dialog"
          >
            <DialogHeader>
              <DialogTitle>Pomodoro Settings</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 items-center gap-2">
                <Label>Focus (min)</Label>
                <Input
                  type="number"
                  min="1"
                  max="120"
                  value={tempWork}
                  onChange={(e) => setTempWork(e.target.value)}
                  className="bg-muted/30 border-border"
                  data-ocid="pomodoro.settings.work.input"
                />
              </div>
              <div className="grid grid-cols-2 items-center gap-2">
                <Label>Short Break (min)</Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={tempShort}
                  onChange={(e) => setTempShort(e.target.value)}
                  className="bg-muted/30 border-border"
                  data-ocid="pomodoro.settings.short.input"
                />
              </div>
              <div className="grid grid-cols-2 items-center gap-2">
                <Label>Long Break (min)</Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={tempLong}
                  onChange={(e) => setTempLong(e.target.value)}
                  className="bg-muted/30 border-border"
                  data-ocid="pomodoro.settings.long.input"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleSaveSettings}
                disabled={saveSettings.isPending}
                className="bg-teal text-primary-foreground hover:opacity-90"
                data-ocid="pomodoro.settings.save_button"
              >
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <p className="text-xs text-muted-foreground">
        Session #{pomodoroCount + 1} · Complete 4 for long break
      </p>
    </div>
  );
}
