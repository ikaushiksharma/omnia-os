'use client'

import { habitsApi, notificationsApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@repo/ui/components/dialog'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Switch } from '@repo/ui/components/switch'
import { useQuery } from '@tanstack/react-query'
import { Bell, BellOff, BellRing, Loader2, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { formatReminder } from './habit-display'
import { HabitIcon } from './habit-row'
import { habitKeys } from './habits-keys'
import { errorMessage, useSetReminder } from './use-habit-actions'
import { useHabitList } from './use-habit-queries'
import { usePushSubscription } from './use-push-subscription'

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`)

function HourSelect({
  value,
  onChange,
  label
}: {
  value: string
  onChange: (v: string) => void
  label: string
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="sm" className="w-28" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {HOURS.map((h) => (
          <SelectItem key={h} value={h}>
            {formatReminder(h)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function DeviceSection() {
  const push = usePushSubscription()
  const [confirmOff, setConfirmOff] = useState(false)
  const [testing, setTesting] = useState(false)

  const sendTest = async () => {
    setTesting(true)
    try {
      const { sent } = await notificationsApi.test()
      if (sent) toast.success('Test sent — it should appear in a moment')
      else toast.error('Nothing was delivered. Try turning notifications off and on again.')
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send a test'))
    } finally {
      setTesting(false)
    }
  }

  return (
    <section
      className="grid gap-3 rounded-xl border border-glass-border p-3"
      aria-labelledby="device-push"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id="device-push" className="font-medium text-sm">
            This device
          </h3>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {push.state === 'loading' && 'Checking…'}
            {push.state === 'on' && 'Notifications are on.'}
            {push.state === 'off' && 'Notifications are off.'}
            {push.state === 'unsupported' &&
              'This browser can’t receive push notifications. On iPhone, add the app to your home screen first.'}
            {push.state === 'denied' &&
              'Notifications are blocked. Allow them in your browser’s site settings, then reopen this dialog.'}
          </p>
        </div>
        {push.state === 'off' && (
          <Button size="sm" onClick={push.enable} disabled={push.busy}>
            {push.busy ? <Loader2 className="animate-spin" /> : <BellRing />} Turn on
          </Button>
        )}
        {push.state === 'on' && !confirmOff && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmOff(true)}
            disabled={push.busy}
          >
            <BellOff /> Turn off
          </Button>
        )}
      </div>
      {push.state === 'on' && confirmOff && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 p-2 text-sm">
          <span>Stop all reminders on this device?</span>
          <span className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setConfirmOff(false)}>
              Keep on
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                void push.disable()
                setConfirmOff(false)
              }}
            >
              Turn off
            </Button>
          </span>
        </div>
      )}
      {push.state === 'on' && !confirmOff && (
        <Button
          size="sm"
          variant="ghost"
          className="justify-self-start"
          onClick={sendTest}
          disabled={testing}
        >
          {testing ? <Loader2 className="animate-spin" /> : <Send />} Send a test notification
        </Button>
      )}
      {push.error && (
        <p role="alert" className="text-xs text-destructive">
          {push.error}
        </p>
      )}
    </section>
  )
}

export function ReminderSettingsDialog() {
  const [open, setOpen] = useState(false)
  const reminders = useQuery({
    queryKey: habitKeys.reminders,
    queryFn: habitsApi.reminders,
    enabled: open
  })
  const habits = useHabitList(false)
  const setReminder = useSetReminder()
  const summary = reminders.data?.summary
  const summaryTime = summary?.reminderTime ?? '20:00'
  const timezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : ''
  const withReminder = (habits.data ?? []).filter((h) => h.reminder)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Reminders">
          <Bell />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reminders</DialogTitle>
          <DialogDescription>
            Only sent on days a habit is scheduled and not done yet. Times are in{' '}
            {timezone || 'your time zone'}.
          </DialogDescription>
        </DialogHeader>

        <DeviceSection />

        <section className="grid gap-3" aria-labelledby="daily-checkin">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Label id="daily-checkin" htmlFor="daily-checkin-switch" className="text-sm">
                Daily check-in
              </Label>
              <p className="text-xs text-muted-foreground">One nudge listing what’s left today.</p>
            </div>
            <Switch
              id="daily-checkin-switch"
              checked={Boolean(summary?.isEnabled)}
              disabled={reminders.isLoading}
              onCheckedChange={(isEnabled) =>
                setReminder.mutate({ habitId: null, reminderTime: summaryTime, isEnabled })
              }
            />
          </div>
          {summary?.isEnabled && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">At</span>
              <HourSelect
                label="Daily check-in time"
                value={summaryTime}
                onChange={(reminderTime) =>
                  setReminder.mutate({ habitId: null, reminderTime, isEnabled: true })
                }
              />
            </div>
          )}
        </section>

        <section className="grid gap-2" aria-labelledby="habit-reminders">
          <h3 id="habit-reminders" className="font-medium text-sm">
            Habit reminders
          </h3>
          {withReminder.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Add a reminder to any habit from its edit screen.
            </p>
          ) : (
            <ul className="grid gap-2">
              {withReminder.map((h) => (
                <li key={h.id} className="flex items-center gap-2">
                  <HabitIcon habit={h} className="size-8 text-base" />
                  <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
                  <HourSelect
                    label={`${h.name} reminder time`}
                    value={h.reminder!.reminderTime}
                    onChange={(reminderTime) =>
                      setReminder.mutate({ habitId: h.id, reminderTime, isEnabled: true })
                    }
                  />
                  <Switch
                    checked={h.reminder!.isEnabled}
                    onCheckedChange={(isEnabled) =>
                      setReminder.mutate({
                        habitId: h.id,
                        reminderTime: h.reminder!.reminderTime,
                        isEnabled
                      })
                    }
                    aria-label={`${h.name} reminder`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  )
}
