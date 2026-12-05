'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog'
import type { RefObject } from 'react'
import type { CardMedia } from './media-card'
import { type EpisodeTarget, getVidyEmbedUrl } from './vidy-player'

interface VideoPlayerDialogProps {
  item: CardMedia | null
  episode?: EpisodeTarget
  onClose: () => void
  returnFocusTo?: RefObject<HTMLButtonElement | null>
}

export function VideoPlayerDialog({
  item,
  episode,
  onClose,
  returnFocusTo
}: VideoPlayerDialogProps) {
  const src = item ? getVidyEmbedUrl(item.id, item.mediaType, episode) : null

  return (
    <Dialog open={src !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="watchlist-glass gap-3 p-4 sm:max-w-5xl sm:p-6"
        onCloseAutoFocus={(event) => {
          if (returnFocusTo?.current?.isConnected) {
            event.preventDefault()
            returnFocusTo.current.focus()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {item?.title}
            {episode && ` · S${episode.season} E${episode.number}`}
          </DialogTitle>
          <DialogDescription>
            {item?.mediaType === 'tv'
              ? 'Choose a season and episode in the player’s Episodes menu.'
              : 'Watch with Vidy. Use the player controls to enter fullscreen.'}
          </DialogDescription>
        </DialogHeader>
        {item && src && (
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
            <iframe
              key={src}
              src={src}
              title={`Watch ${item.title}`}
              className="h-full w-full border-0"
              allow="encrypted-media; autoplay *; fullscreen *"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
