'use client'

import { emailApi } from '@repo/api-client'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { Textarea } from '@repo/ui/components/textarea'
import { useMutation } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'

export interface ComposeDraft {
  to?: string
  subject?: string
  threadId?: string
  inReplyTo?: string
}

export function EmailComposeDialog({
  draft,
  onClose
}: {
  /** null when closed. */
  draft: ComposeDraft | null
  onClose: () => void
}) {
  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {draft && <ComposeForm key={draft.threadId ?? 'new'} draft={draft} onClose={onClose} />}
    </Dialog>
  )
}

function ComposeForm({ draft, onClose }: { draft: ComposeDraft; onClose: () => void }) {
  const id = useId()
  const [to, setTo] = useState(draft.to ?? '')
  const [subject, setSubject] = useState(draft.subject ?? '')
  const [body, setBody] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const isReply = Boolean(draft.threadId)

  const sendMutation = useMutation({
    mutationFn: () =>
      emailApi.send({ to, subject, body, threadId: draft.threadId, inReplyTo: draft.inReplyTo }),
    onSuccess: () => {
      toast.success(isReply ? 'Reply sent' : 'Email sent')
      onClose()
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Couldn't send the email")
    }
  })

  const isDirty = body.trim() !== '' || to !== (draft.to ?? '') || subject !== (draft.subject ?? '')

  function requestClose() {
    if (sendMutation.isPending) return
    if (isDirty) setConfirmDiscard(true)
    else onClose()
  }

  return (
    <>
      <DialogContent
        className="sm:max-w-lg"
        showCloseButton={false}
        onEscapeKeyDown={(e) => {
          e.preventDefault()
          requestClose()
        }}
        onInteractOutside={(e) => {
          e.preventDefault()
          requestClose()
        }}
      >
        <DialogHeader>
          <DialogTitle>{isReply ? 'Reply' : 'New message'}</DialogTitle>
          <DialogDescription className="sr-only">
            {isReply ? 'Write a reply to this thread.' : 'Write and send a new email.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            sendMutation.mutate()
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-to`}>To</Label>
            <Input
              id={`${id}-to`}
              type="email"
              autoComplete="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              required
              autoFocus={!isReply}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-subject`}>Subject</Label>
            <Input
              id={`${id}-subject`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-body`}>Message</Label>
            <Textarea
              id={`${id}-body`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              rows={10}
              className="min-h-48 resize-y"
              autoFocus={isReply}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={sendMutation.isPending}>
              <Send />
              {sendMutation.isPending ? 'Sending...' : 'Send'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              Your message hasn't been sent and will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onClose}>
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
