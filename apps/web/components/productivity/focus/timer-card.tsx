'use client'

import { habitUnitsPerMinute } from '@repo/core'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import { IconSwap } from '@repo/ui/components/icon-swap'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { cn } from '@repo/ui/lib/utils'
import { CheckCircle2, Maximize2, Minimize2, Pause, Play, Square } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useEffect, useEffectEvent, useState } from 'react'
import { createPortal } from 'react-dom'
import { useHabitList } from '@/components/lifestyle/habit-tracker/use-habit-queries'
import { splitDay } from '@/components/productivity/todo/task-views'
import { isUnsaved, useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'
import { useFinishTask, useFocus, useMsLeft } from './focus-provider'
import { FocusSettingsButton } from './focus-settings-button'
import {
  type FocusTarget,
  type FocusTimer,
  formatClock,
  PHASE_LABEL,
  type Phase,
  ROUNDS
} from './timer-state'

const AccentAurora = dynamic(() => import('@/components/accent-aurora'), { ssr: false })

const PHASES = Object.keys(PHASE_LABEL) as Phase[]
const NO_TARGET = 'none'
const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function Dial({
  ms,
  lengthMs,
  label,
  large
}: {
  ms: number
  lengthMs: number
  label: string
  large: boolean
}) {
  const left = ms / lengthMs
  // The drawing scales with the dial, so full screen needs a finer line.
  const line = large ? 1.6 : 3
  return (
    <div className={cn('relative', large ? 'size-[min(70vw,60vh)]' : 'size-56 sm:size-64')}>
      <svg className="size-full overflow-visible" viewBox="0 0 120 120" aria-hidden="true">
        {/* One tick per minute of the hour. */}
        <circle
          cx="60"
          cy="60"
          r="45"
          fill="none"
          strokeWidth="2.5"
          pathLength="60"
          strokeDasharray="0.12 0.88"
          strokeDashoffset="0.06"
          className="stroke-foreground/25"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth={line}
          className="stroke-muted"
        />
        <g className="-rotate-90 [transform-origin:60px_60px]">
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            strokeWidth={line}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - left)}
            className="stroke-primary"
          />
        </g>
        {/* The logo's orbiting body rides the end of the arc. */}
        <g
          className="[transform-origin:60px_60px]"
          style={{ transform: `rotate(${left * 360}deg)` }}
        >
          <circle cx="60" cy={60 - RADIUS} r={line * 2} className="fill-primary opacity-20" />
          <circle
            cx="60"
            cy={60 - RADIUS}
            r={line * 1.2}
            strokeWidth={line / 2}
            className="fill-primary stroke-card"
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span
          role="timer"
          className={cn(
            'font-semibold tracking-tight tabular-nums',
            large ? 'text-[min(16vw,14vh)] leading-none' : 'text-5xl sm:text-6xl'
          )}
        >
          {formatClock(ms)}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}

function RunningDial({ timer, large }: { timer: FocusTimer; large: boolean }) {
  const left = useMsLeft(timer)
  return (
    <Dial
      ms={left}
      lengthMs={timer.lengthMs}
      label={timer.endsAt === null ? 'Paused' : PHASE_LABEL[timer.phase]}
      large={large}
    />
  )
}

/** Tasks for today first, then the rest, then habits that focus can count towards. */
function TargetPicker({
  value,
  onChange
}: {
  value: FocusTarget | null
  onChange: (target: FocusTarget | null) => void
}) {
  const today = useToday()
  const { data: open = [] } = useOpenTasks()
  const { data: habits = [] } = useHabitList()
  const { planned, leftOver, toPlan } = splitDay(
    open.filter((t) => !isUnsaved(t)),
    today ?? ''
  )
  const asTarget = (t: { id: string; title: string }): FocusTarget => ({
    type: 'task',
    id: t.id,
    title: t.title
  })
  const groups = [
    { label: 'Today', targets: planned.map(asTarget) },
    { label: 'Other tasks', targets: [...leftOver, ...toPlan].map(asTarget) },
    {
      label: 'Habits',
      targets: habits
        .filter((h) => h.type === 'boolean' || habitUnitsPerMinute(h.unit) !== null)
        .map((h): FocusTarget => ({ type: 'habit', id: h.id, title: h.name }))
    }
  ].filter((group) => group.targets.length > 0)
  const all = groups.flatMap((group) => group.targets)

  return (
    <div className="w-full space-y-2">
      <Label htmlFor="focus-target" className="text-xs text-muted-foreground">
        Working on
      </Label>
      <Select
        value={value?.id ?? NO_TARGET}
        onValueChange={(id) => onChange(all.find((t) => t.id === id) ?? null)}
      >
        <SelectTrigger id="focus-target" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_TARGET}>Nothing in particular</SelectItem>
          {groups.map((group) => (
            <SelectGroup key={group.label}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.targets.map((target) => (
                <SelectItem key={target.id} value={target.id}>
                  {target.title}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** What the running session is for, with a way to finish the task without leaving the timer. */
function CurrentTarget({ target }: { target: FocusTarget }) {
  const { data: open = [] } = useOpenTasks()
  const finishTask = useFinishTask()
  const isOpenTask = target.type === 'task' && open.some((t) => t.id === target.id)
  return (
    <div className="flex w-full items-center justify-between gap-3 rounded-lg bg-surface-sunken py-2 pr-2 pl-3">
      <span className="min-w-0 truncate text-sm font-medium">{target.title}</span>
      {isOpenTask && (
        <Button variant="ghost" size="xs" onClick={() => finishTask(target.id)}>
          <CheckCircle2 />
          Done
        </Button>
      )}
    </div>
  )
}

export function TimerCard() {
  const { timer, settings, rounds, start, pause, resume, stop } = useFocus()
  const [phase, setPhase] = useState<Phase>('work')
  const [target, setTarget] = useState<FocusTarget | null>(null)
  const [confirmStop, setConfirmStop] = useState(false)
  const [large, setLarge] = useState(false)

  const running = timer !== null && timer.endsAt !== null
  const shownTarget = timer?.target ?? null
  const inRound = rounds % ROUNDS

  function toggle() {
    if (!timer) start(phase, phase === 'work' ? target : null)
    else if (running) pause()
    else resume()
  }

  function requestStop() {
    if (timer?.phase === 'work') setConfirmStop(true)
    else stop()
  }

  // The page fills the window either way. Real full screen is a bonus that iPhones don't have.
  function setFullScreen(on: boolean) {
    setLarge(on)
    if (on) void document.documentElement.requestFullscreen?.().catch(() => {})
    else if (document.fullscreenElement) void document.exitFullscreen()
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    const el = e.target as HTMLElement
    const busy = el.closest(
      'input, textarea, select, button, a, [contenteditable], [role=dialog], [role=alertdialog], [role=listbox]'
    )
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (e.key === 'Escape' && large && !confirmStop) setFullScreen(false)
    if (busy) return
    if (e.key === ' ') {
      e.preventDefault()
      toggle()
    } else if (e.key === 'f') setFullScreen(!large)
    else if (e.key === 's' && timer) requestStop()
  })
  // Esc leaves the browser's full screen without a key event, so follow the browser too.
  const onFullscreenChange = useEffectEvent(() => {
    if (!document.fullscreenElement) setLarge(false)
  })
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKeyDown(e)
    const change = () => onFullscreenChange()
    window.addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', change)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', change)
      if (document.fullscreenElement) void document.exitFullscreen()
    }
  }, [])

  const card = (
    <section
      aria-label="Timer"
      className={cn(
        'flex flex-col items-center gap-6',
        large
          ? 'fixed inset-0 isolate z-50 justify-center bg-background p-6 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0'
          : 'relative rounded-2xl border bg-card px-4 pt-14 pb-6 shadow-card sm:px-6'
      )}
    >
      {large && (
        <div className="absolute inset-0 -z-10 opacity-50">
          <AccentAurora />
        </div>
      )}
      <div className="absolute top-3 right-3 flex text-muted-foreground">
        {!large && <FocusSettingsButton />}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setFullScreen(!large)}
          aria-label={large ? 'Leave full screen' : 'Full screen'}
          title={large ? 'Leave full screen (F)' : 'Full screen (F)'}
        >
          {large ? <Minimize2 /> : <Maximize2 />}
        </Button>
      </div>

      {!timer && (
        <Tabs value={phase} onValueChange={(v) => setPhase(v as Phase)}>
          <TabsList aria-label="Session type">
            {PHASES.map((p) => (
              <TabsTrigger key={p} value={p}>
                {PHASE_LABEL[p]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {timer ? (
        <RunningDial timer={timer} large={large} />
      ) : (
        <Dial
          ms={settings[phase] * 60_000}
          lengthMs={settings[phase] * 60_000}
          label={PHASE_LABEL[phase]}
          large={large}
        />
      )}

      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        {shownTarget ? (
          <CurrentTarget target={shownTarget} />
        ) : (
          !timer && phase === 'work' && <TargetPicker value={target} onChange={setTarget} />
        )}

        <div className="flex w-full gap-2">
          <Button
            size="lg"
            variant={running ? 'outline' : 'default'}
            onClick={toggle}
            className="flex-1"
          >
            <IconSwap
              active={running}
              activeIcon={<Pause className="fill-current" />}
              inactiveIcon={<Play className="fill-current" />}
            />
            {running ? 'Pause' : timer ? 'Resume' : 'Start'}
          </Button>
          {timer && (
            <Button size="lg" variant="outline" onClick={requestStop}>
              <Square />
              {timer.phase === 'work' ? 'Stop' : 'Skip'}
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {inRound === 0 && rounds > 0
            ? 'Four sessions done. Take a long break.'
            : `Session ${inRound + 1} of ${ROUNDS} before a long break`}
        </p>
        <p className="hidden text-xs text-muted-foreground [@media(hover:hover)]:block">
          <kbd className="font-mono">Space</kbd> start or pause · <kbd className="font-mono">S</kbd>{' '}
          stop · <kbd className="font-mono">F</kbd> full screen
        </p>
      </div>

      <AlertDialog open={confirmStop} onOpenChange={setConfirmStop}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this session early?</AlertDialogTitle>
            <AlertDialogDescription>
              Your time so far is saved, but it won't count as a full session.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={stop}>End session</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
  // Outside the app's own layers, or the sidebar and header would stay on top.
  return large ? createPortal(card, document.body) : card
}
