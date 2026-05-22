"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";

export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;
}

export const themePresets: ThemePreset[] = [
  {
    id: "liquid-glass",
    name: "Liquid Glass",
    primary: "#d2bbff",
    secondary: "#4cd7f6",
    gradientFrom: "#ffdcc6",
    gradientVia: "#f0e6ff",
    gradientTo: "#acedff",
  },
  {
    id: "midnight-aurora",
    name: "Midnight Aurora",
    primary: "#7c3aed",
    secondary: "#06b6d4",
    gradientFrom: "#e0e7ff",
    gradientVia: "#ede9fe",
    gradientTo: "#cffafe",
  },
  {
    id: "sunset-glow",
    name: "Sunset Glow",
    primary: "#f97316",
    secondary: "#ec4899",
    gradientFrom: "#fef3c7",
    gradientVia: "#fecdd3",
    gradientTo: "#fae8ff",
  },
  {
    id: "ocean-depths",
    name: "Ocean Depths",
    primary: "#0ea5e9",
    secondary: "#10b981",
    gradientFrom: "#ecfeff",
    gradientVia: "#cffafe",
    gradientTo: "#d1fae5",
  },
  {
    id: "rose-garden",
    name: "Rose Garden",
    primary: "#f43f5e",
    secondary: "#a855f7",
    gradientFrom: "#fff1f2",
    gradientVia: "#fce7f3",
    gradientTo: "#faf5ff",
  },
  {
    id: "forest-mist",
    name: "Forest Mist",
    primary: "#22c55e",
    secondary: "#84cc16",
    gradientFrom: "#f0fdf4",
    gradientVia: "#ecfccb",
    gradientTo: "#fef9c3",
  },
  {
    id: "neon-nights",
    name: "Neon Nights",
    primary: "#e879f9",
    secondary: "#22d3ee",
    gradientFrom: "#fae8ff",
    gradientVia: "#fdf4ff",
    gradientTo: "#e0f2fe",
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    primary: "#eab308",
    secondary: "#f59e0b",
    gradientFrom: "#fefce8",
    gradientVia: "#fef3c7",
    gradientTo: "#ffedd5",
  },
];

interface ThemeConfig {
  presetId: string;
  refractionIntensity: number;
}

interface ThemeStore {
  config: ThemeConfig;
  setPreset: (presetId: string) => void;
  setRefractionIntensity: (value: number) => void;
  reset: () => void;
}

const defaultConfig: ThemeConfig = {
  presetId: "liquid-glass",
  refractionIntensity: 1,
};

const STORAGE_KEY = "everything-os-theme";

const ThemeStoreContext = createContext<ThemeStore | null>(null);

function applyThemeToDOM(config: ThemeConfig) {
  const root = document.documentElement;
  // Clear any legacy inline styles that were previously set by the store
  root.style.removeProperty("--primary");
  root.style.removeProperty("--secondary");
  root.style.removeProperty("--ring");
  root.style.removeProperty("--gradient-from");
  root.style.removeProperty("--gradient-via");
  root.style.removeProperty("--gradient-to");

  // Apply preset as data attribute so predefined CSS variables from themes.css can kick in
  root.setAttribute("data-theme", config.presetId);
  // Apply refraction intensity
  root.style.setProperty("--refraction-intensity", config.refractionIntensity.toString());
}

export function ThemeStoreProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ThemeConfig>(defaultConfig);
  const [mounted, setMounted] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as ThemeConfig;
        setConfig(parsed);
      } catch {
        // Invalid JSON, use defaults
      }
    }
    setMounted(true);
  }, []);

  // Apply theme to DOM and save to localStorage
  useEffect(() => {
    if (!mounted) return;
    applyThemeToDOM(config);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config, mounted]);

  const setPreset = useCallback((presetId: string) => {
    setConfig((prev) => ({ ...prev, presetId }));
  }, []);

  const setRefractionIntensity = useCallback((value: number) => {
    setConfig((prev) => ({ ...prev, refractionIntensity: value }));
  }, []);

  const reset = useCallback(() => {
    setConfig(defaultConfig);
  }, []);

  return (
    <ThemeStoreContext.Provider
      value={{
        config,
        setPreset,
        setRefractionIntensity,
        reset,
      }}
    >
      {children}
    </ThemeStoreContext.Provider>
  );
}

export function useThemeStore() {
  const context = useContext(ThemeStoreContext);
  if (!context) {
    throw new Error("useThemeStore must be used within ThemeStoreProvider");
  }
  return context;
}
