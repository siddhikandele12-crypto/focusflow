import { useEffect, useState } from "react";

export type Theme =
  | "dark"
  | "light"
  | "blackpink"
  | "bts"
  | "america"
  | "india";

const THEMES: { id: Theme; label: string; accent: string; bg: string }[] = [
  { id: "dark", label: "Dark", accent: "#2dd4cc", bg: "#1a2230" },
  { id: "light", label: "Light", accent: "#2a9d99", bg: "#f3f6fa" },
  { id: "blackpink", label: "BlackPink", accent: "#ff1fa3", bg: "#1a0a0d" },
  { id: "bts", label: "BTS", accent: "#9b6dff", bg: "#120d1e" },
  { id: "america", label: "America", accent: "#e84040", bg: "#0d1529" },
  { id: "india", label: "India", accent: "#f59e0b", bg: "#0c1520" },
];

const STORAGE_KEY = "focusflow-theme";

export function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (saved) {
    document.documentElement.setAttribute("data-theme", saved);
  }
}

export function ThemeSwitcher() {
  const [active, setActive] = useState<Theme>(() => {
    return (localStorage.getItem(STORAGE_KEY) as Theme) ?? "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", active);
    localStorage.setItem(STORAGE_KEY, active);
  }, [active]);

  return (
    <div className="px-4 py-3 border-t border-sidebar-border">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2.5">
        Theme
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            data-ocid={`theme.${t.id}.button`}
            title={t.label}
            className="flex flex-col items-center gap-1 p-1.5 rounded-lg transition-all hover:bg-sidebar-accent group"
          >
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all"
              style={{
                background: `radial-gradient(circle at 35% 35%, ${t.accent}cc, ${t.bg})`,
                boxShadow:
                  active === t.id
                    ? `0 0 0 2px ${t.accent}, 0 0 8px ${t.accent}66`
                    : "none",
                border:
                  active === t.id
                    ? `2px solid ${t.accent}`
                    : "2px solid transparent",
              }}
            />
            <span
              className="text-[9px] font-medium leading-none transition-colors"
              style={{ color: active === t.id ? t.accent : undefined }}
            >
              {t.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
