import { watchlistApi } from '@repo/api-client'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { type CardMedia, MediaCard } from '../media-card'
import { MediaInfoDialog } from '../media-info-dialog'

// Radix Select scrolls its focused option into view; jsdom does not implement this.
HTMLElement.prototype.scrollIntoView ??= vi.fn()

afterEach(() => vi.restoreAllMocks())

const item: CardMedia = { id: 1396, mediaType: 'tv', title: 'Test show', voteAverage: 8 }

function DetailsTrigger() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <>
      <TooltipProvider>
        <MediaCard
          item={item}
          status="WANT_TO_WATCH"
          onInfo={(button) => {
            trigger.current = button
            setOpen(true)
          }}
          onSave={vi.fn()}
          onEditLists={vi.fn()}
          onSetStatus={vi.fn()}
          onRemoveEverywhere={vi.fn()}
        />
      </TooltipProvider>
      <MediaInfoDialog
        item={open ? item : null}
        onClose={() => setOpen(false)}
        returnFocusTo={trigger}
      />
    </>
  )
}

it('loads the selected season, plays its episode, and returns focus to its row', async () => {
  const getTitleDetails = vi.spyOn(watchlistApi, 'getTitleDetails').mockResolvedValue({
    overview: 'A test overview',
    backdropUrl: null,
    logoUrl: null,
    genres: ['Drama'],
    voteAverage: 8,
    voteCount: 10,
    runtime: null,
    status: 'Ended',
    certification: null,
    trailerKey: null,
    cast: [],
    collection: null,
    seasons: [
      { number: 1, name: 'Season 1' },
      { number: 2, name: 'Season 2' }
    ]
  })
  const getSeasonDetails = vi
    .spyOn(watchlistApi, 'getSeasonDetails')
    .mockImplementation(async (_id, season) => [
      {
        id: season,
        season,
        number: 3,
        title: `Episode from season ${season}`,
        overview: '',
        airDate: '2020-01-01',
        runtime: 45,
        stillUrl: null
      }
    ])
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const user = userEvent.setup()

  render(
    <QueryClientProvider client={client}>
      <DetailsTrigger />
    </QueryClientProvider>
  )

  expect(getTitleDetails).not.toHaveBeenCalled()
  const info = screen.getByRole('button', { name: 'View details for Test show' })
  await user.click(info)
  expect(await screen.findByText('Episode from season 1')).toBeInTheDocument()
  expect(getSeasonDetails).toHaveBeenCalledExactlyOnceWith(1396, 1)

  screen.getByRole('combobox', { name: 'Season' }).focus()
  await user.keyboard('{Enter}')
  const season2 = await screen.findByRole('option', { name: 'Season 2' })
  fireEvent.click(season2)
  const episode = await screen.findByRole('button', { name: 'Play S2 E3 Episode from season 2' })
  await user.click(episode)
  const frame = screen.getByTitle('Watch Test show')
  expect(new URL(frame.getAttribute('src')!).pathname).toBe('/tv/1396/2/3')

  await user.keyboard('{Escape}')
  await waitFor(() => expect(episode).toHaveFocus())
  expect(screen.getByRole('combobox', { name: 'Season' })).toHaveTextContent('Season 2')
  expect(screen.queryByTitle('Watch Test show')).not.toBeInTheDocument()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(info).toHaveFocus())
})
