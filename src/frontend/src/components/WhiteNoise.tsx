import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { Pause, Play, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type NoiseType = "white" | "brown" | "pink" | "rain" | "ocean";

interface NoiseOption {
  id: NoiseType;
  label: string;
  emoji: string;
  description: string;
}

const NOISE_OPTIONS: NoiseOption[] = [
  {
    id: "white",
    label: "White Noise",
    emoji: "⚪",
    description: "Pure broadband static",
  },
  {
    id: "brown",
    label: "Brown Noise",
    emoji: "🟤",
    description: "Deep rumbling bass",
  },
  {
    id: "pink",
    label: "Pink Noise",
    emoji: "🩷",
    description: "Balanced natural sound",
  },
  {
    id: "rain",
    label: "Rain",
    emoji: "🌧️",
    description: "Soft rainfall patter",
  },
  {
    id: "ocean",
    label: "Ocean Waves",
    emoji: "🌊",
    description: "Rhythmic wave crashes",
  },
];

const BAR_HEIGHTS = [0.4, 0.7, 1.0, 0.65, 0.45];

const BUFFER_SIZE = 2;

function generateWhiteBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * BUFFER_SIZE;
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function generateBrownBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * BUFFER_SIZE;
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

function generatePinkBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * BUFFER_SIZE;
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < frameCount; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return buffer;
}

function generateRainBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * BUFFER_SIZE;
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  for (let i = 0; i < frameCount; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.97 * b0 + w * 0.03;
    b1 = 0.94 * b1 + w * 0.06;
    const drop = Math.random() < 0.0003 ? Math.random() * 0.4 : 0;
    data[i] = (b0 * 0.5 + b1 * 0.3 + w * 0.2 + drop) * 0.55;
  }
  return buffer;
}

function generateOceanBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * BUFFER_SIZE;
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < frameCount; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.998 * b0 + w * 0.002;
    b1 = 0.985 * b1 + w * 0.015;
    b2 = 0.99 * b2 + w * 0.01;
    const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * 0.12 * i) / sampleRate);
    data[i] = (b0 * 0.6 + b1 * 0.3 + b2 * 0.1) * (0.3 + 0.7 * wave) * 3.5;
  }
  return buffer;
}

type AudioNodes = {
  source: AudioBufferSourceNode;
  gain: GainNode;
};

export function WhiteNoise() {
  const [activeNoise, setActiveNoise] = useState<NoiseType | null>(null);
  const [volume, setVolume] = useState(60);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<AudioNodes | null>(null);
  const volumeRef = useRef(volume);

  useEffect(() => {
    volumeRef.current = volume;
    if (nodesRef.current) {
      nodesRef.current.gain.gain.setTargetAtTime(
        volume / 100,
        nodesRef.current.gain.context.currentTime,
        0.05,
      );
    }
  }, [volume]);

  const stopCurrent = useCallback(() => {
    if (nodesRef.current) {
      try {
        nodesRef.current.source.stop();
        nodesRef.current.source.disconnect();
        nodesRef.current.gain.disconnect();
      } catch {
        // already stopped
      }
      nodesRef.current = null;
    }
  }, []);

  const play = useCallback(
    (type: NoiseType) => {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      stopCurrent();

      let buffer: AudioBuffer;
      switch (type) {
        case "white":
          buffer = generateWhiteBuffer(ctx);
          break;
        case "brown":
          buffer = generateBrownBuffer(ctx);
          break;
        case "pink":
          buffer = generatePinkBuffer(ctx);
          break;
        case "rain":
          buffer = generateRainBuffer(ctx);
          break;
        case "ocean":
          buffer = generateOceanBuffer(ctx);
          break;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gain = ctx.createGain();
      gain.gain.value = volumeRef.current / 100;

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      nodesRef.current = { source, gain };
    },
    [stopCurrent],
  );

  const toggle = useCallback(
    (type: NoiseType) => {
      if (activeNoise === type) {
        stopCurrent();
        setActiveNoise(null);
      } else {
        play(type);
        setActiveNoise(type);
      }
    },
    [activeNoise, play, stopCurrent],
  );

  useEffect(() => {
    return () => {
      stopCurrent();
      audioCtxRef.current?.close();
    };
  }, [stopCurrent]);

  return (
    <div className="flex flex-col gap-5">
      {/* Noise type grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {NOISE_OPTIONS.map((opt) => {
          const isActive = activeNoise === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              data-ocid={`whitenoise.${opt.id}.toggle`}
              className={cn(
                "relative flex flex-col gap-2 rounded-xl border p-4 text-left transition-all duration-200 group",
                isActive
                  ? "border-teal/60 bg-teal/10 shadow-[0_0_20px_oklch(var(--teal)/0.15)]"
                  : "border-border bg-card hover:border-teal/30 hover:bg-teal/5",
              )}
            >
              {isActive && (
                <span className="absolute top-3 right-3 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal/60" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal" />
                </span>
              )}

              <span className="text-2xl">{opt.emoji}</span>
              <div>
                <p
                  className={cn(
                    "text-sm font-semibold",
                    isActive ? "text-teal" : "text-foreground",
                  )}
                >
                  {opt.label}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {opt.description}
                </p>
              </div>

              <div
                className={cn(
                  "flex items-center gap-1.5 text-xs font-medium mt-1 transition-colors",
                  isActive
                    ? "text-teal"
                    : "text-muted-foreground group-hover:text-foreground",
                )}
              >
                {isActive ? (
                  <>
                    <Pause className="w-3 h-3" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" /> Play
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Volume control */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4">
        <Volume2 className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        <div className="flex-1">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Volume
            </span>
            <span className="text-xs font-mono text-teal">{volume}%</span>
          </div>
          <Slider
            min={0}
            max={100}
            step={1}
            value={[volume]}
            onValueChange={([v]) => setVolume(v)}
            className="w-full"
            data-ocid="whitenoise.volume.slider"
          />
        </div>
        <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
          {activeNoise ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                stopCurrent();
                setActiveNoise(null);
              }}
              className="text-xs text-muted-foreground hover:text-foreground h-7 px-2"
              data-ocid="whitenoise.stop.button"
            >
              Stop All
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground italic">
              Not playing
            </span>
          )}
        </div>
      </div>

      {/* Now playing indicator */}
      {activeNoise && (
        <div
          className="flex items-center gap-3 rounded-xl border border-teal/25 bg-teal/5 px-5 py-3"
          data-ocid="whitenoise.playing.success_state"
        >
          <div className="flex items-end gap-0.5 h-5">
            {BAR_HEIGHTS.map((h, idx) => (
              <div
                key={`bar-${h}`}
                className="w-1 bg-teal rounded-sm"
                style={{
                  height: `${h * 100}%`,
                  animation: `equalize 0.8s ease-in-out ${idx * 0.1}s infinite alternate`,
                }}
              />
            ))}
          </div>
          <div>
            <p className="text-xs font-medium text-teal">
              Now Playing:{" "}
              {NOISE_OPTIONS.find((o) => o.id === activeNoise)?.label}
            </p>
            <p className="text-xs text-muted-foreground">Looping seamlessly</p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes equalize {
          from { transform: scaleY(0.3); }
          to   { transform: scaleY(1.0); }
        }
      `}</style>
    </div>
  );
}
