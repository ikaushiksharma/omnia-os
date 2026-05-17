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
    gradientFrom: "#0f172a",
    gradientVia: "#581c87",
    gradientTo: "#0891b2",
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
    gradientFrom: "#18181b",
    gradientVia: "#701a75",
    gradientTo: "#164e63",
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

// Dark mode variants for gradients
export const darkGradients: Record<string, { from: string; via: string; to: string }> = {
  "liquid-glass": { from: "#101415", via: "#3f008e", to: "#7c3aed" },
  "midnight-aurora": { from: "#020617", via: "#4c1d95", to: "#155e75" },
  "sunset-glow": { from: "#1c1917", via: "#831843", to: "#7c2d12" },
  "ocean-depths": { from: "#042f2e", via: "#164e63", to: "#14532d" },
  "rose-garden": { from: "#1c1917", via: "#831843", to: "#581c87" },
  "forest-mist": { from: "#052e16", via: "#365314", to: "#422006" },
  "neon-nights": { from: "#09090b", via: "#4a044e", to: "#083344" },
  "golden-hour": { from: "#1c1917", via: "#713f12", to: "#7c2d12" },
};

interface ThemeConfig {
  presetId: string;
  primary: string;
  secondary: string;
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;
  refractionIntensity: number;
}

interface ThemeStore {
  config: ThemeConfig;
  setPreset: (presetId: string) => void;
  setPrimary: (color: string) => void;
  setSecondary: (color: string) => void;
  setGradient: (from: string, via: string, to: string) => void;
  setRefractionIntensity: (value: number) => void;
  reset: () => void;
}

const defaultConfig: ThemeConfig = {
  presetId: "liquid-glass",
  primary: "#d2bbff",
  secondary: "#4cd7f6",
  gradientFrom: "#ffdcc6",
  gradientVia: "#f0e6ff",
  gradientTo: "#acedff",
  refractionIntensity: 1,
};

const STORAGE_KEY = "everything-os-theme";

const ThemeStoreContext = createContext<ThemeStore | null>(null);

function applyThemeToDOM(config: ThemeConfig, isDark: boolean) {
  const root = document.documentElement;

  root.style.setProperty("--primary", config.primary);
  root.style.setProperty("--secondary", config.secondary);
  root.style.setProperty("--ring", config.primary);
  root.style.setProperty("--refraction-intensity", config.refractionIntensity.toString());

  // Apply gradients based on theme
  if (isDark) {
    const darkGradient = darkGradients[config.presetId] || {
      from: config.gradientFrom,
      via: config.gradientVia,
      to: config.gradientTo,
    };
    root.style.setProperty("--gradient-from", darkGradient.from);
    root.style.setProperty("--gradient-via", darkGradient.via);
    root.style.setProperty("--gradient-to", darkGradient.to);
  } else {
    root.style.setProperty("--gradient-from", config.gradientFrom);
    root.style.setProperty("--gradient-via", config.gradientVia);
    root.style.setProperty("--gradient-to", config.gradientTo);
  }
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

    const isDark = document.documentElement.classList.contains("dark");
    applyThemeToDOM(config, isDark);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config, mounted]);

  // Listen for theme changes (dark/light mode toggle)
  useEffect(() => {
    if (!mounted) return;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "class") {
          const isDark = document.documentElement.classList.contains("dark");
          applyThemeToDOM(config, isDark);
        }
      }
    });

    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [config, mounted]);

  const setPreset = useCallback((presetId: string) => {
    const preset = themePresets.find((p) => p.id === presetId);
    if (preset) {
      setConfig((prev) => ({
        ...prev,
        presetId: preset.id,
        primary: preset.primary,
        secondary: preset.secondary,
        gradientFrom: preset.gradientFrom,
        gradientVia: preset.gradientVia,
        gradientTo: preset.gradientTo,
      }));
    }
  }, []);

  const setPrimary = useCallback((color: string) => {
    setConfig((prev) => ({ ...prev, primary: color, presetId: "custom" }));
  }, []);

  const setSecondary = useCallback((color: string) => {
    setConfig((prev) => ({ ...prev, secondary: color, presetId: "custom" }));
  }, []);

  const setGradient = useCallback((from: string, via: string, to: string) => {
    setConfig((prev) => ({
      ...prev,
      gradientFrom: from,
      gradientVia: via,
      gradientTo: to,
      presetId: "custom",
    }));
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
        setPrimary,
        setSecondary,
        setGradient,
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
