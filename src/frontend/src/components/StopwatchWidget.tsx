import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Flag, Play, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function formatTime(ms: number) {
  const totalMs = ms % 1000;
  const totalSecs = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSecs / 60)).padStart(2, "0");
  const secs = String(totalSecs % 60).padStart(2, "0");
  const centis = String(Math.floor(totalMs / 10)).padStart(2, "0");
  return { mins, secs, centis };
}

export function StopwatchWidget() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<{ time: number; id: number }[]>([]);
  const lapCountRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const baseElapsedRef = useRef(0);

  useEffect(() => {
    if (!running) {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      return;
    }
    startTimeRef.current = Date.now();
    const tick = () => {
      setElapsed(baseElapsedRef.current + (Date.now() - startTimeRef.current));
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [running]);

  const handleStop = () => {
    baseElapsedRef.current = elapsed;
    setRunning(false);
  };

  const handleReset = () => {
    setRunning(false);
    setElapsed(0);
    baseElapsedRef.current = 0;
    setLaps([]);
    lapCountRef.current = 0;
  };

  const handleLap = () => {
    lapCountRef.current += 1;
    setLaps((prev) => [...prev, { time: elapsed, id: lapCountRef.current }]);
  };

  const { mins, secs, centis } = formatTime(elapsed);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono tracking-tight" data-ocid="stopwatch.display">
        <span className="text-5xl font-bold text-foreground">
          {mins}:{secs}
        </span>
        <span className="text-2xl font-semibold text-muted-foreground">
          .{centis}
        </span>
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => (running ? handleStop() : setRunning(true))}
          className="bg-teal text-primary-foreground hover:opacity-90"
          data-ocid="stopwatch.toggle.button"
        >
          {running ? (
            <Square className="w-4 h-4 mr-1" />
          ) : (
            <Play className="w-4 h-4 mr-1" />
          )}
          {running ? "Stop" : "Start"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleLap}
          disabled={!running}
          className="border-border"
          data-ocid="stopwatch.lap.button"
        >
          <Flag className="w-4 h-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleReset}
          className="border-border"
          data-ocid="stopwatch.reset.button"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>

      {laps.length > 0 && (
        <ScrollArea className="w-full h-28">
          <div className="flex flex-col gap-1">
            {laps.map((lap, idx) => {
              const { mins: lm, secs: ls, centis: lc } = formatTime(lap.time);
              const prevTime = idx > 0 ? laps[idx - 1].time : 0;
              const diff = lap.time - prevTime;
              const { mins: dm, secs: ds, centis: dc } = formatTime(diff);
              return (
                <div
                  key={lap.id}
                  className="flex items-center justify-between px-2 py-0.5 rounded bg-muted/20 text-xs font-mono"
                  data-ocid={`stopwatch.item.${idx + 1}`}
                >
                  <span className="text-muted-foreground">Lap {idx + 1}</span>
                  <span className="text-foreground">
                    {lm}:{ls}.{lc}
                  </span>
                  <span className="text-muted-foreground">
                    +{dm}:{ds}.{dc}
                  </span>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
      {laps.length === 0 && (
        <p
          className="text-xs text-muted-foreground"
          data-ocid="stopwatch.empty_state"
        >
          No laps recorded
        </p>
      )}
    </div>
  );
}
