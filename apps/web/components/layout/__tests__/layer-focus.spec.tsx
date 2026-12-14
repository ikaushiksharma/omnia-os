/** biome-ignore-all lint/a11y/noAutofocus: Reproduce React autofocus ordering for focus-restoration regression coverage. */
import { Dialog, DialogContent, DialogTitle } from '@repo/ui/components/dialog'
import { Sheet, SheetContent, SheetTitle } from '@repo/ui/components/sheet'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'

function ControlledLayer({ sheet = false }: { sheet?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open details
      </button>
      {sheet ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent aria-describedby={undefined}>
            <SheetTitle>Details</SheetTitle>
            <input aria-label="Name" autoFocus />
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Details</DialogTitle>
            <input aria-label="Name" autoFocus />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

it.each([
  false,
  true
])('returns focus after closing a controlled layer (sheet=%s)', async (sheet) => {
  const user = userEvent.setup()
  render(<ControlledLayer sheet={sheet} />)
  const trigger = screen.getByRole('button', { name: 'Open details' })
  await user.tab()
  expect(trigger).toHaveFocus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus())
  await user.keyboard('{Escape}')
  await waitFor(() => expect(trigger).toHaveFocus())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
