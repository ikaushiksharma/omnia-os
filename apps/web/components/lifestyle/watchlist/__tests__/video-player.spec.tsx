import { TooltipProvider } from '@repo/ui/components/tooltip'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { type CardMedia, MediaCard } from '../media-card'
import { VideoPlayerDialog } from '../video-player-dialog'

function WatchableCard({ mediaType, id }: { mediaType: string; id: number }) {
  const item: CardMedia = { id, mediaType, title: 'Test title', voteAverage: 8 }
  const [playingItem, setPlayingItem] = useState<CardMedia | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  return (
    <TooltipProvider>
      <MediaCard
        item={item}
        status={null}
        onPlay={(trigger) => {
          triggerRef.current = trigger
          setPlayingItem(item)
        }}
        onSave={vi.fn()}
        onEditLists={vi.fn()}
        onSetStatus={vi.fn()}
        onRemoveEverywhere={vi.fn()}
      />
      <VideoPlayerDialog
        item={playingItem}
        onClose={() => setPlayingItem(null)}
        returnFocusTo={triggerRef}
      />
    </TooltipProvider>
  )
}

describe('watchlist video player', () => {
  it.each([
    { mediaType: 'movie', id: 315162, path: '/movie/315162' },
    { mediaType: 'tv', id: 1396, path: '/tv/1396/1/1' }
  ])('opens $mediaType on demand and stops playback when closed', async ({
    mediaType,
    id,
    path
  }) => {
    const user = userEvent.setup()
    render(<WatchableCard mediaType={mediaType} id={id} />)
    expect(screen.queryByTitle('Watch Test title')).not.toBeInTheDocument()

    const watchButton = screen.getByRole('button', { name: 'Watch Test title' })
    await user.click(watchButton)

    const frame = screen.getByTitle('Watch Test title')
    const url = new URL(frame.getAttribute('src')!)
    expect(url.origin).toBe('https://vidy.st')
    expect(url.pathname).toBe(path)
    expect(url.searchParams.get('autoplay')).toBe('true')
    for (const option of ['episodeSelector', 'nextEpisode', 'autoplayNextEpisode']) {
      expect(url.searchParams.get(option)).toBe(mediaType === 'tv' ? 'true' : null)
    }
    expect(frame).toHaveAttribute('allow', 'encrypted-media; autoplay *; fullscreen *')
    expect(frame).toHaveAttribute('allowfullscreen')
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Test title')

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByTitle('Watch Test title')).not.toBeInTheDocument())
    await waitFor(() => expect(watchButton).toHaveFocus())
  })

  it('closes with Escape and can reopen the player', async () => {
    const user = userEvent.setup()
    render(<WatchableCard mediaType="movie" id={315162} />)
    const watchButton = screen.getByRole('button', { name: 'Watch Test title' })
    await user.click(watchButton)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByTitle('Watch Test title')).not.toBeInTheDocument())
    await user.click(watchButton)
    expect(screen.getByTitle('Watch Test title')).toBeInTheDocument()
  })

  it.each([
    { mediaType: 'person', id: 1396 },
    { mediaType: 'movie', id: 0 },
    { mediaType: 'tv', id: -1 },
    { mediaType: 'movie', id: 1.5 }
  ])('does not offer playback for unsupported media or invalid IDs ($mediaType, $id)', (item) => {
    render(<WatchableCard {...item} />)
    expect(screen.queryByRole('button', { name: 'Watch Test title' })).not.toBeInTheDocument()
    expect(screen.queryByTitle('Watch Test title')).not.toBeInTheDocument()
  })
})
