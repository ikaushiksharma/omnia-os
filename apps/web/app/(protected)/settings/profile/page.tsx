'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/components/avatar'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Skeleton } from '@repo/ui/components/skeleton'
import { Check, Dices, Pencil, X } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'
import { authClient, useSession } from '@/lib/auth-client'
import { SettingsSection } from '../settings-section'

const AVATAR_STYLES = [
  'adventurer',
  'avataaars',
  'bottts',
  'fun-emoji',
  'identicon',
  'lorelei',
  'notionists',
  'pixel-art'
]

const DEFAULT_STYLE = AVATAR_STYLES[0] ?? 'adventurer'

function avatarUrl(style: string, seed: string) {
  return `https://api.dicebear.com/9.x/${encodeURIComponent(style)}/svg?seed=${encodeURIComponent(seed)}`
}

function parseDiceBearUrl(url: string | null | undefined) {
  if (!url) return null
  const match = url.match(/dicebear\.com\/[^/]+\/([^/]+)\/svg[^?]*\?.*seed=([^&]+)/)
  if (!match?.[1] || !match[2]) return null
  return { style: match[1], seed: decodeURIComponent(match[2]) }
}

function randomSeed() {
  return Math.random().toString(36).substring(2, 10)
}

function styleLabel(style: string) {
  return (style.charAt(0).toUpperCase() + style.slice(1)).replace('-', ' ')
}

// ── Inline editable field ─────────────────────────────────────────────────────

/**
 * A read-only value with an edit button that turns into a small form: Enter saves,
 * Escape cancels, and errors show under this field only.
 */
function EditableField({
  id,
  label,
  value,
  emptyLabel,
  hint,
  placeholder,
  normalize = (v) => v.trim(),
  validate,
  onSave,
  successMessage,
  inputProps
}: {
  id: string
  label: string
  value: string
  emptyLabel: string
  hint?: string
  placeholder?: string
  normalize?: (value: string) => string
  validate: (value: string) => string | null
  onSave: (value: string) => Promise<string | null>
  successMessage: string
  inputProps?: React.ComponentProps<'input'>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  const start = () => {
    setDraft(value)
    setError(null)
    setEditing(true)
  }

  const cancel = () => {
    setEditing(false)
    setError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next = normalize(draft)
    if (next === value) {
      setEditing(false)
      return
    }
    const invalid = validate(next)
    if (invalid) {
      setError(invalid)
      return
    }
    setSaving(true)
    setError(null)
    const failure = await onSave(next)
    setSaving(false)
    if (failure) {
      setError(failure)
      return
    }
    setEditing(false)
    toast.success(successMessage)
  }

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className="space-y-1.5">
      {editing ? (
        <form onSubmit={submit} className="space-y-1.5">
          <Label htmlFor={id}>{label}</Label>
          <div className="flex items-center gap-2">
            <Input
              id={id}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  cancel()
                }
              }}
              className="max-w-sm"
              placeholder={placeholder}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy || undefined}
              readOnly={saving}
              autoFocus
              {...inputProps}
            />
            <Button
              type="submit"
              size="icon"
              variant="outline"
              disabled={saving}
              aria-label={`Save ${label.toLowerCase()}`}
            >
              <Check aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={cancel}
              disabled={saving}
              aria-label="Cancel"
            >
              <X aria-hidden />
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm font-medium">{label}</p>
          <div className="flex min-h-9 items-center gap-2">
            <p className="min-w-0 truncate text-sm">
              {value || <span className="text-muted-foreground">{emptyLabel}</span>}
            </p>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={start}
              aria-label={`Edit ${label.toLowerCase()}`}
              className="text-muted-foreground"
            >
              <Pencil aria-hidden />
            </Button>
          </div>
        </>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

// ── Avatar ────────────────────────────────────────────────────────────────────

function AvatarSection({ image, name }: { image?: string | null; name?: string | null }) {
  const [editing, setEditing] = useState(false)
  const [style, setStyle] = useState(DEFAULT_STYLE)
  const [seed, setSeed] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = () => {
    const parsed = parseDiceBearUrl(image)
    setStyle(parsed?.style ?? DEFAULT_STYLE)
    setSeed(parsed?.seed ?? randomSeed())
    setError(null)
    setEditing(true)
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    const { error: err } = await authClient.updateUser({ image: avatarUrl(style, seed) })
    setSaving(false)
    if (err) {
      setError(err.message ?? 'Could not update your avatar.')
      return
    }
    setEditing(false)
    toast.success('Avatar updated')
  }

  return (
    <SettingsSection
      title="Avatar"
      description="A generated avatar shown in the sidebar and on shared watchlists."
    >
      {!editing ? (
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={image || ''} alt="" />
            <AvatarFallback className="text-xl">{name?.charAt(0) || 'U'}</AvatarFallback>
          </Avatar>
          <Button variant="outline" size="sm" onClick={start}>
            <Pencil aria-hidden />
            Change avatar
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 ring-2 ring-border">
              <AvatarImage src={avatarUrl(style, seed)} alt="Avatar preview" />
              <AvatarFallback className="text-xl">?</AvatarFallback>
            </Avatar>
            <p className="text-sm text-muted-foreground">
              Pick a style, then type a seed or roll a random one.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="avatar-style">Style</Label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger id="avatar-style" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVATAR_STYLES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {styleLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="avatar-seed">Seed</Label>
              <div className="flex gap-2">
                <Input
                  id="avatar-seed"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  placeholder="Type anything"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setSeed(randomSeed())}
                  aria-label="Random seed"
                >
                  <Dices aria-hidden />
                </Button>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || !seed.trim()}>
              {saving ? 'Saving…' : 'Save avatar'}
            </Button>
          </div>
        </div>
      )}
    </SettingsSection>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="flex flex-col gap-6">
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  )
}

export default function ProfilePage() {
  const { data: session, isPending } = useSession()

  if (isPending || !session) return <ProfileSkeleton />

  const user = session.user
  const currentUsername = (user as { username?: string | null }).username ?? ''

  return (
    <>
      <AvatarSection image={user.image} name={user.name} />

      <SettingsSection title="Details" description="Personal details associated with your account.">
        <div className="flex flex-col gap-5">
          <EditableField
            id="name"
            label="Name"
            value={user.name ?? ''}
            emptyLabel="No name set"
            validate={(v) => (v ? null : 'Name cannot be empty.')}
            onSave={async (v) => {
              const { error } = await authClient.updateUser({ name: v })
              return error ? (error.message ?? 'Could not update your name.') : null
            }}
            successMessage="Name updated"
            inputProps={{ autoComplete: 'name' }}
          />

          <EditableField
            id="username"
            label="Username"
            value={currentUsername}
            emptyLabel="No username set"
            placeholder="your_username"
            hint="Used to sign in with a password. Lowercase letters, numbers and underscores."
            normalize={(v) => v.trim().toLowerCase()}
            validate={(v) => {
              if (v.length < 3) return 'Username must be at least 3 characters.'
              if (!/^[a-z0-9_]+$/.test(v))
                return 'Only lowercase letters, numbers and underscores are allowed.'
              return null
            }}
            onSave={async (v) => {
              const { error } = await authClient.updateUser({ username: v } as Parameters<
                typeof authClient.updateUser
              >[0])
              return error ? (error.message ?? 'Could not update your username.') : null
            }}
            successMessage="Username updated"
            inputProps={{ autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }}
          />

          <dl className="grid gap-5 border-t pt-5 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <dt className="text-sm font-medium">Email</dt>
              <dd className="truncate text-sm">{user.email}</dd>
            </div>
            <div className="space-y-1.5">
              <dt className="text-sm font-medium">Status</dt>
              <dd className={user.emailVerified ? 'text-sm text-success' : 'text-sm text-warning'}>
                {user.emailVerified ? 'Verified' : 'Unverified'}
              </dd>
            </div>
          </dl>
        </div>
      </SettingsSection>
    </>
  )
}
