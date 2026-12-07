import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type ThemeMode = "light" | "dark";
export type AccentId = "violet" | "blue" | "teal" | "rose" | "amber" | "green";

export const ACCENT_OPTIONS: { id: AccentId; label: string; color: string }[] = [
  { id: "violet", label: "Violet", color: "#6549D7" },
  { id: "blue", label: "Blue", color: "#2878D0" },
  { id: "teal", label: "Teal", color: "#168B78" },
  { id: "rose", label: "Rose", color: "#C54874" },
  { id: "amber", label: "Amber", color: "#C76525" },
  { id: "green", label: "Green", color: "#39834A" }
];

export type ThemeColors = {
  bg: string;
  card: string;
  ink: string;
  muted: string;
  line: string;
  input: string;
  accent: string;
  accentSoft: string;
  accentContrast: string;
};

type ThemePreferences = { mode: ThemeMode; accent: AccentId };
type ThemeContextValue = ThemePreferences & {
  colors: ThemeColors;
  ready: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
  setAccent: (accent: AccentId) => Promise<void>;
};

const STORAGE_KEY = "@skillbridge/appearance";
const DEFAULT_PREFERENCES: ThemePreferences = { mode: "light", accent: "violet" };
const ThemeContext = createContext<ThemeContextValue | null>(null);

const accentSoftColors: Record<AccentId, { light: string; dark: string }> = {
  violet: { light: "#EEE9FF", dark: "#30294A" },
  blue: { light: "#E8F1FF", dark: "#1F3048" },
  teal: { light: "#E4F4F0", dark: "#1C3733" },
  rose: { light: "#FAE8EF", dark: "#402632" },
  amber: { light: "#FEF0DF", dark: "#443222" },
  green: { light: "#EAF4E7", dark: "#27382A" }
};

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

function isAccentId(value: unknown): value is AccentId {
  return ACCENT_OPTIONS.some(option => option.id === value);
}

function getColors({ mode, accent }: ThemePreferences): ThemeColors {
  const isDark = mode === "dark";
  return {
    bg: isDark ? "#101319" : "#F4F5F8",
    card: isDark ? "#1A1F28" : "#FFFFFF",
    ink: isDark ? "#F4F6F8" : "#171820",
    muted: isDark ? "#A4ACB8" : "#717684",
    line: isDark ? "#2B323E" : "#E5E7EB",
    input: isDark ? "#242B35" : "#F1F2F5",
    accent: ACCENT_OPTIONS.find(option => option.id === accent)!.color,
    accentSoft: accentSoftColors[accent][mode],
    accentContrast: "#FFFFFF"
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<ThemePreferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const preferencesRef = useRef<ThemePreferences>(preferences);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const loadPreferences = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!stored) return;
        const parsed: unknown = JSON.parse(stored);
        if (typeof parsed !== "object" || parsed === null) return;
        const saved = parsed as Record<string, unknown>;
        const next: ThemePreferences = {
          mode: isThemeMode(saved.mode) ? saved.mode : DEFAULT_PREFERENCES.mode,
          accent: isAccentId(saved.accent) ? saved.accent : DEFAULT_PREFERENCES.accent
        };
        if (active) {
          preferencesRef.current = next;
          setPreferences(next);
        }
      } catch (error) {
        console.warn("Could not load appearance preferences", error);
      } finally {
        if (active) setReady(true);
      }
    };
    void loadPreferences();
    return () => { active = false; };
  }, []);

  const updatePreferences = useCallback((patch: Partial<ThemePreferences>) => {
    const next = { ...preferencesRef.current, ...patch };
    preferencesRef.current = next;
    setPreferences(next);
    const write = writeQueue.current.catch(() => undefined).then(() =>
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    );
    writeQueue.current = write;
    return write;
  }, []);

  const colors = useMemo(() => getColors(preferences), [preferences]);
  const value = useMemo<ThemeContextValue>(() => ({
    ...preferences,
    colors,
    ready,
    setMode: mode => updatePreferences({ mode }),
    setAccent: accent => updatePreferences({ accent })
  }), [preferences, colors, ready, updatePreferences]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used within a ThemeProvider");
  return value;
}
