'use client'

import { NOTE_TEMPLATES } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { ChevronDown, Plus, Sun } from 'lucide-react'
import { useToday } from '@/lib/hooks/use-today'
import { useCreateNote, useOpenDailyNote } from './use-note-actions'

/** One click for a blank note; the chevron offers templates and today's note. */
export function NewNoteButton({
  folderId,
  size = 'sm'
}: {
  folderId?: string | null
  size?: 'sm' | 'default'
}) {
  const create = useCreateNote()
  const daily = useOpenDailyNote()
  const today = useToday()
  const target = folderId && folderId !== 'none' ? folderId : undefined
  return (
    <div className="flex">
      <Button
        size={size}
        className="rounded-r-none"
        onClick={() => create.mutate({ folderId: target })}
        disabled={create.isPending}
      >
        <Plus /> New note
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size={size}
            className="rounded-l-none border-l border-primary-foreground/20 px-2"
            aria-label="New note from a template"
          >
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Start from
          </DropdownMenuLabel>
          {NOTE_TEMPLATES.map((t) => (
            <DropdownMenuItem
              key={t.key}
              onSelect={() => create.mutate({ templateKey: t.key, folderId: target })}
              className="items-start"
            >
              <span className="text-base leading-5" aria-hidden>
                {t.icon}
              </span>
              <span className="grid">
                <span>{t.name}</span>
                <span className="text-xs text-muted-foreground">{t.description}</span>
              </span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!today} onSelect={() => today && daily.mutate({ today })}>
            <Sun /> Today’s note
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
