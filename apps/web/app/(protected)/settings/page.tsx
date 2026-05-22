"use client";

import { useThemeStore, themePresets } from "@/lib/theme-store";
import { useTheme } from "next-themes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { Check, Moon, Palette, RotateCcw, Sun, Monitor } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

export default function SettingsPage() {
  const { config, setPreset, reset } = useThemeStore();
  const { theme, setTheme } = useTheme();

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Appearance</h1>
        <p className="text-muted-foreground">
          Customize the look and feel of your workspace with the predefined themes.
        </p>
      </div>

      {/* Color Mode Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sun className="size-5" />
            Color Mode
          </CardTitle>
          <CardDescription>Choose between light, dark, or system preference</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Button
              variant={theme === "light" ? "default" : "outline"}
              onClick={() => setTheme("light")}
              className="flex-1"
            >
              <Sun className="size-4 mr-2" />
              Light
            </Button>
            <Button
              variant={theme === "dark" ? "default" : "outline"}
              onClick={() => setTheme("dark")}
              className="flex-1"
            >
              <Moon className="size-4 mr-2" />
              Dark
            </Button>
            <Button
              variant={theme === "system" ? "default" : "outline"}
              onClick={() => setTheme("system")}
              className="flex-1"
            >
              <Monitor className="size-4 mr-2" />
              System
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Theme Presets Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="size-5" />
            Theme Presets
          </CardTitle>
          <CardDescription>Select a predefined color theme for your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {themePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPreset(preset.id)}
                className={cn(
                  "relative group rounded-xl p-3 transition-all duration-200",
                  "border hover:scale-[1.02] active:scale-[0.98]",
                  config.presetId === preset.id
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-glass-border hover:border-primary/50",
                )}
              >
                {/* Preview gradient */}
                <div
                  className="h-16 rounded-lg mb-2 relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${preset.gradientFrom}, ${preset.gradientVia}, ${preset.gradientTo})`,
                  }}
                >
                  {/* Preview color dots */}
                  <div className="absolute bottom-2 left-2 flex gap-1">
                    <div
                      className="size-4 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <div
                      className="size-4 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.secondary }}
                    />
                  </div>
                  {/* Selected indicator */}
                  {config.presetId === preset.id && (
                    <div className="absolute top-2 right-2 size-5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="size-3 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium">{preset.name}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reset Section */}
      <div className="flex justify-end">
        <Button variant="outline" onClick={reset}>
          <RotateCcw className="size-4 mr-2" />
          Reset to Default
        </Button>
      </div>
    </div>
  );
}
