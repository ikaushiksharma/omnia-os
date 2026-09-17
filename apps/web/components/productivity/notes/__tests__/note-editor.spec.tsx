import type { NoteRef } from '@repo/api-client'
import type { DocNode } from '@repo/core'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { $getRoot } from 'lexical'
import { describe, expect, it, vi } from 'vitest'
import type { EditorBridge } from '../editor/bridge'
import type { NoteEditorHandle } from '../editor/handle'
import { NoteEditor } from '../editor/note-editor'

/*
 * Mounts the real editor. jsdom can't do contenteditable typing, so edits go through the same
 * handle and commands the UI uses — enough to catch an unregistered node, a missing context or a
 * plugin that throws on mount.
 */

const bridge: EditorBridge = {
  searchNotes: async () => [
    { kind: 'note', noteId: 7, label: 'Roadmap', excerpt: 'the plan' },
    { kind: 'create', label: 'New one' }
  ],
  createNote: async (title) => ({ noteId: 99, label: title }),
  openNote: vi.fn()
}

const refs = new Map<number, NoteRef>([
  [12, { id: 12, title: 'Renamed roadmap', trashed: false } as NoteRef]
])

const content: DocNode = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Plan' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'see ' },
        { type: 'wikilink', attrs: { noteId: 12, label: 'Old title' } },
        { type: 'text', text: ' today and today' }
      ]
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ship' }] }]
        }
      ]
    },
    { type: 'calcBlock', content: [{ type: 'text', text: '2 + 2' }] }
  ]
}

function mount(overrides: Partial<React.ComponentProps<typeof NoteEditor>> = {}) {
  const onChange = vi.fn()
  let handle: NoteEditorHandle | null = null
  render(
    <NoteEditor
      initialContent={content}
      editable
      autofocus={false}
      bridge={bridge}
      refs={refs}
      onReady={(h) => {
        handle = h
      }}
      onChange={onChange}
      onSave={vi.fn()}
      {...overrides}
    />
  )
  return { onChange, getHandle: () => handle as NoteEditorHandle }
}

describe('NoteEditor', () => {
  it('renders the stored document, with live wikilink titles', async () => {
    mount()
    expect(await screen.findByRole('heading', { level: 2 })).toHaveTextContent('Plan')
    // The stored label was "Old title"; the link shows the target's current title.
    expect(screen.getByRole('link', { name: /Renamed roadmap/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Note body' })).toBeInTheDocument()
    expect(document.querySelector('pre.calc-block')).not.toBeNull()
    expect(document.querySelector('[role="checkbox"]')).not.toBeNull()
  })

  it('gives the page back the document in the stored format', async () => {
    const { getHandle } = mount()
    await waitFor(() => expect(getHandle()).not.toBeNull())
    expect(
      getHandle()
        .getDoc()
        .content?.map((n) => n.type)
    ).toEqual(['heading', 'paragraph', 'taskList', 'calcBlock'])
  })

  it('exports Markdown, with wikilinks and calc blocks intact', async () => {
    const { getHandle } = mount()
    await waitFor(() => expect(getHandle()).not.toBeNull())
    const markdown = getHandle().getMarkdown()
    expect(markdown).toContain('## Plan')
    expect(markdown).toContain('[[Old title]]')
    expect(markdown).toContain('```calc')
    expect(markdown).toContain('- [x] ship')
  })

  it('imports Markdown and reports the edit', async () => {
    const { getHandle, onChange } = mount()
    await waitFor(() => expect(getHandle()).not.toBeNull())
    expect(getHandle().appendMarkdown('## Added\n\n- one\n- two\n')).toBe(true)
    expect(
      getHandle()
        .getDoc()
        .content?.map((n) => n.type)
    ).toContain('bulletList')
    expect(onChange).toHaveBeenCalled()
  })

  it('does not report programmatic content changes as edits', async () => {
    const { getHandle, onChange } = mount()
    await waitFor(() => expect(getHandle()).not.toBeNull())
    getHandle().setDoc({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'theirs' }] }]
    })
    await waitFor(() =>
      expect(getHandle().getDoc().content?.[0]?.content?.[0]?.text).toBe('theirs')
    )
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the toolbar only when editable', async () => {
    mount({ editable: false })
    expect(await screen.findByRole('textbox', { name: 'Note body' })).toBeInTheDocument()
    expect(screen.queryByRole('toolbar', { name: 'Formatting' })).not.toBeInTheDocument()
  })

  it('turns the caret\u2019s block into a list from the toolbar', async () => {
    const user = userEvent.setup()
    const { getHandle } = mount()
    await waitFor(() => expect(getHandle()).not.toBeNull())
    act(() => {
      getHandle().editor.update(
        () => {
          $getRoot().getChildren()[1]?.selectStart()
        },
        { discrete: true }
      )
    })
    await user.click(screen.getByRole('button', { name: 'Bulleted list' }))
    await waitFor(() =>
      expect(
        getHandle()
          .getDoc()
          .content?.map((n) => n.type)
      ).toEqual(['heading', 'bulletList', 'taskList', 'calcBlock'])
    )
  })

  it('opens find & replace from the toolbar and counts matches', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('button', { name: 'Find & replace' }))
    await user.type(screen.getByLabelText('Find in note'), 'today')
    await waitFor(() => expect(screen.getByText('1/2')).toBeInTheDocument())
  })

  it('replaces every match from the find bar', async () => {
    const user = userEvent.setup()
    const { getHandle } = mount()
    await user.click(await screen.findByRole('button', { name: 'Find & replace' }))
    await user.type(screen.getByLabelText('Find in note'), 'today')
    // The icon button opens the replace row; the row's own button applies it.
    await user.click(screen.getByRole('button', { name: 'Replace', pressed: false }))
    await user.type(screen.getByLabelText('Replace with'), 'tomorrow')
    await user.click(screen.getByRole('button', { name: 'All' }))
    await waitFor(() =>
      expect(JSON.stringify(getHandle().getDoc())).toContain('tomorrow and tomorrow')
    )
  })
})
