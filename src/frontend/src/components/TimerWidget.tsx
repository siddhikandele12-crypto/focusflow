import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function TimerWidget() {
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("5");
  const [secs, setSecs] = useState("0");
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef<number | null>(null);

  const totalSeconds =
    Number.parseInt(hours || "0") * 3600 +
    Number.parseInt(minutes || "0") * 60 +
    Number.parseInt(secs || "0");
  const displayTime = timeLeft !== null ? timeLeft : totalSeconds;

  const hh = String(Math.floor(displayTime / 3600)).padStart(2, "0");
  const mm = String(Math.floor((displayTime % 3600) / 60)).padStart(2, "0");
  const ss = String(displayTime % 60).padStart(2, "0");

  useEffect(() => {
    if (!running) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        const current = prev !== null ? prev : totalSeconds;
        if (current <= 1) {
          clearInterval(timerRef.current!);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [running, totalSeconds]);

  const handleStart = () => {
    if (timeLeft === null) setTimeLeft(totalSeconds);
    setRunning(true);
    setFinished(false);
  };

  const handleReset = () => {
    setRunning(false);
    setTimeLeft(null);
    setFinished(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {timeLeft === null ? (
        <div className="flex gap-2 items-center">
          <div className="text-center">
            <Input
              type="number"
              min="0"
              max="23"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-14 text-center bg-muted/30 border-border font-mono text-lg h-10"
              data-ocid="timer.hours.input"
            />
            <span className="text-xs text-muted-foreground">HH</span>
          </div>
          <span className="text-2xl font-mono text-muted-foreground pb-4">
            :
          </span>
          <div className="text-center">
            <Input
              type="number"
              min="0"
              max="59"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-14 text-center bg-muted/30 border-border font-mono text-lg h-10"
              data-ocid="timer.minutes.input"
            />
            <span className="text-xs text-muted-foreground">MM</span>
          </div>
          <span className="text-2xl font-mono text-muted-foreground pb-4">
            :
          </span>
          <div className="text-center">
            <Input
              type="number"
              min="0"
              max="59"
              value={secs}
              onChange={(e) => setSecs(e.target.value)}
              className="w-14 text-center bg-muted/30 border-border font-mono text-lg h-10"
              data-ocid="timer.seconds.input"
            />
            <span className="text-xs text-muted-foreground">SS</span>
          </div>
        </div>
      ) : (
        <div
          className={`font-mono text-5xl font-bold tracking-tight ${
            finished ? "text-priority-high" : "text-foreground"
          }`}
          data-ocid="timer.display"
        >
          {hh}:{mm}:{ss}
        </div>
      )}

      {finished && (
        <p
          className="text-priority-high text-sm font-medium animate-pulse"
          data-ocid="timer.success_state"
        >
          ⏰ Time's up!
        </p>
      )}

      <div className="flex gap-2">
        {!running ? (
          <Button
            size="sm"
            onClick={handleStart}
            disabled={totalSeconds === 0}
            className="bg-teal text-primary-foreground hover:opacity-90"
            data-ocid="timer.toggle.button"
          >
            <Play className="w-4 h-4 mr-1" /> Start
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => setRunning(false)}
            className="bg-teal text-primary-foreground hover:opacity-90"
            data-ocid="timer.toggle.button"
          >
            <Pause className="w-4 h-4 mr-1" /> Pause
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={handleReset}
          className="border-border"
          data-ocid="timer.reset.button"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
