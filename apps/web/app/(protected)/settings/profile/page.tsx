'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/components/avatar'
import { Button } from '@repo/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { Check, Dices, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { authClient, useSession } from '@/lib/auth-client'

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

export default function ProfilePage() {
  const { data: session, isPending } = useSession()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Username state
  const [editingUsername, setEditingUsername] = useState(false)
  const [username, setUsername] = useState('')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [usernameSaving, setUsernameSaving] = useState(false)

  // Avatar state
  const [editingAvatar, setEditingAvatar] = useState(false)
  const [avatarStyle, setAvatarStyle] = useState(AVATAR_STYLES[0])
  const [avatarSeed, setAvatarSeed] = useState('')

  if (isPending) {
    return <div>Loading...</div>
  }

  const user = session?.user

  function startEditing() {
    setName(user?.name ?? '')
    setError(null)
    setEditing(true)
  }

  async function saveChanges() {
    if (!name.trim()) {
      setError('Name cannot be empty.')
      return
    }
    setSaving(true)
    setError(null)
    const { error: err } = await authClient.updateUser({ name: name.trim() })
    setSaving(false)
    if (err) {
      setError(err.message ?? 'Failed to update profile.')
    } else {
      setEditing(false)
    }
  }

  function startEditingUsername() {
    setUsername((user as { username?: string })?.username ?? '')
    setUsernameError(null)
    setEditingUsername(true)
  }

  async function saveUsername() {
    const trimmed = username.trim().toLowerCase()
    if (trimmed.length < 3) {
      setUsernameError('Username must be at least 3 characters.')
      return
    }
    if (!/^[a-z0-9_]+$/.test(trimmed)) {
      setUsernameError('Only lowercase letters, numbers, and underscores are allowed.')
      return
    }
    setUsernameSaving(true)
    setUsernameError(null)
    const { error: err } = await authClient.updateUser({ username: trimmed } as Parameters<
      typeof authClient.updateUser
    >[0])
    setUsernameSaving(false)
    if (err) {
      setUsernameError(err.message ?? 'Failed to update username.')
    } else {
      setEditingUsername(false)
    }
  }

  function parseDiceBearUrl(url: string | null | undefined) {
    if (!url) return null
    const match = url.match(/dicebear\.com\/[^/]+\/([^/]+)\/svg[^?]*\?.*seed=([^&]+)/)
    if (!match) return null
    return { style: match[1]!, seed: decodeURIComponent(match[2]!) }
  }

  function startEditingAvatar() {
    const parsed = parseDiceBearUrl(user?.image)
    setAvatarStyle(parsed?.style ?? AVATAR_STYLES[0])
    setAvatarSeed(parsed?.seed ?? Math.random().toString(36).substring(2, 10))
    setError(null)
    setEditingAvatar(true)
  }

  function generateRandomSeed() {
    setAvatarSeed(Math.random().toString(36).substring(2, 10))
  }

  async function saveAvatar() {
    setSaving(true)
    setError(null)
    const newImageUrl = `https://api.dicebear.com/9.x/${avatarStyle}/svg?seed=${avatarSeed}`
    const { error: err } = await authClient.updateUser({ image: newImageUrl })
    setSaving(false)
    if (err) {
      setError(err.message ?? 'Failed to update avatar.')
    } else {
      setEditingAvatar(false)
    }
  }

  const previewAvatarUrl = `https://api.dicebear.com/9.x/${avatarStyle}/svg?seed=${avatarSeed}`

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 space-y-4 sm:px-4 md:px-8">
      <div>
        <h3 className="text-lg font-medium">Profile</h3>
        <p className="text-sm text-muted-foreground">Manage your personal details.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Information</CardTitle>
          <CardDescription>Personal details associated with your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {!editingAvatar ? (
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={user?.image || ''} alt={user?.name || 'Avatar'} />
                  <AvatarFallback className="text-2xl">
                    {user?.name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <Button variant="outline" size="sm" onClick={startEditingAvatar}>
                  <Pencil className="size-3 mr-2" />
                  Edit Avatar
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 border rounded-xl p-4 bg-muted/20 w-full max-w-lg">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 ring-2 ring-primary/20">
                    <AvatarImage src={previewAvatarUrl} alt="Preview Avatar" />
                    <AvatarFallback className="text-2xl">?</AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Avatar Preview</p>
                    <p className="text-xs text-muted-foreground">Customize your style and seed.</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Style</Label>
                    <select
                      value={avatarStyle}
                      onChange={(e) => setAvatarStyle(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {AVATAR_STYLES.map((style) => (
                        <option key={style} value={style}>
                          {style.charAt(0).toUpperCase() + style.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Seed</Label>
                    <div className="flex gap-2">
                      <Input
                        value={avatarSeed}
                        onChange={(e) => setAvatarSeed(e.target.value)}
                        placeholder="Type anything..."
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={generateRandomSeed}
                        title="Randomize"
                      >
                        <Dices className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="ghost" onClick={() => setEditingAvatar(false)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button onClick={saveAvatar} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Avatar'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              {editing ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="max-w-sm"
                    disabled={saving}
                  />
                  <Button size="icon" variant="ghost" onClick={saveChanges} disabled={saving}>
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setEditing(false)}
                    disabled={saving}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-sm">{user?.name || 'No name provided'}</p>
                  <Button size="icon" variant="ghost" onClick={startEditing} className="h-6 w-6">
                    <Pencil className="size-3" />
                  </Button>
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              {editingUsername ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="max-w-sm"
                    disabled={usernameSaving}
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="your_username"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={saveUsername}
                    disabled={usernameSaving}
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setEditingUsername(false)}
                    disabled={usernameSaving}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-sm">
                    {(user as { username?: string })?.username || (
                      <span className="text-muted-foreground italic">No username set</span>
                    )}
                  </p>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={startEditingUsername}
                    className="h-6 w-6"
                  >
                    <Pencil className="size-3" />
                  </Button>
                </div>
              )}
              {usernameError && <p className="text-sm text-destructive">{usernameError}</p>}
              <p className="text-xs text-muted-foreground">
                Used for username + password login. Lowercase letters, numbers, underscores only.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <p className="text-sm">{user?.email}</p>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <p className="text-sm capitalize">
                  {user?.emailVerified ? 'Verified' : 'Unverified'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
