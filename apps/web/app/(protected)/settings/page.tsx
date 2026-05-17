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
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Check, Moon, Palette, RotateCcw, Sun, Monitor } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

export default function SettingsPage() {
  const {
    config,
    setPreset,
    setPrimary,
    setSecondary,
    setGradient,
    setRefractionIntensity,
    reset,
  } = useThemeStore();
  const { theme, setTheme } = useTheme();

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Appearance</h1>
        <p className="text-muted-foreground">
          Customize the look and feel of your workspace with the Liquid Glass design system.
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
          <CardDescription>Select a preset color theme or customize your own</CardDescription>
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

      {/* Custom Colors Section */}
      <Card>
        <CardHeader>
          <CardTitle>Custom Colors</CardTitle>
          <CardDescription>Fine-tune your primary and secondary accent colors</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Primary Color */}
            <div className="space-y-2">
              <Label htmlFor="primary">Primary Color</Label>
              <div className="flex gap-2">
                <div
                  className="size-10 rounded-lg border border-glass-border shrink-0"
                  style={{ backgroundColor: config.primary }}
                />
                <Input
                  id="primary"
                  type="text"
                  value={config.primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  placeholder="#d2bbff"
                />
                <input
                  type="color"
                  value={config.primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="size-10 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                />
              </div>
            </div>

            {/* Secondary Color */}
            <div className="space-y-2">
              <Label htmlFor="secondary">Secondary Color</Label>
              <div className="flex gap-2">
                <div
                  className="size-10 rounded-lg border border-glass-border shrink-0"
                  style={{ backgroundColor: config.secondary }}
                />
                <Input
                  id="secondary"
                  type="text"
                  value={config.secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  placeholder="#4cd7f6"
                />
                <input
                  type="color"
                  value={config.secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  className="size-10 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* Gradient Colors */}
          <div className="space-y-3">
            <Label>Background Gradient</Label>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">From</span>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={config.gradientFrom}
                    onChange={(e) =>
                      setGradient(e.target.value, config.gradientVia, config.gradientTo)
                    }
                    className="size-10 rounded-lg cursor-pointer border border-glass-border p-0 bg-transparent"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">Via</span>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={config.gradientVia}
                    onChange={(e) =>
                      setGradient(config.gradientFrom, e.target.value, config.gradientTo)
                    }
                    className="size-10 rounded-lg cursor-pointer border border-glass-border p-0 bg-transparent"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">To</span>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={config.gradientTo}
                    onChange={(e) =>
                      setGradient(config.gradientFrom, config.gradientVia, e.target.value)
                    }
                    className="size-10 rounded-lg cursor-pointer border border-glass-border p-0 bg-transparent"
                  />
                </div>
              </div>
            </div>
            {/* Gradient Preview */}
            <div
              className="h-12 rounded-xl border border-glass-border"
              style={{
                background: `linear-gradient(135deg, ${config.gradientFrom}, ${config.gradientVia}, ${config.gradientTo})`,
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Glass Effects Section */}
      <Card>
        <CardHeader>
          <CardTitle>Glass Effects</CardTitle>
          <CardDescription>Adjust the intensity of the liquid glass blur effects</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>Refraction Intensity</Label>
              <span className="text-sm text-muted-foreground">
                {Math.round(config.refractionIntensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={config.refractionIntensity}
              onChange={(e) => setRefractionIntensity(Number.parseFloat(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer bg-white/10 
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4 
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary 
                [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-lg
                [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full 
                [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 
                [&::-moz-range-thumb]:cursor-pointer"
            />
            <p className="text-xs text-muted-foreground">
              Controls the blur intensity across all glass surfaces. Lower values for subtle
              effects, higher for more pronounced frosted glass.
            </p>
          </div>

          {/* Preview */}
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="flex gap-3">
              <div className="glass-tier-1 rounded-lg p-4 flex-1">
                <span className="text-xs font-medium">Tier 1</span>
                <p className="text-xs text-muted-foreground">Sidebars</p>
              </div>
              <div className="glass-tier-2 rounded-lg p-4 flex-1">
                <span className="text-xs font-medium">Tier 2</span>
                <p className="text-xs text-muted-foreground">Cards</p>
              </div>
              <div className="glass-tier-3 rounded-lg p-4 flex-1">
                <span className="text-xs font-medium">Tier 3</span>
                <p className="text-xs text-muted-foreground">Modals</p>
              </div>
            </div>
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
