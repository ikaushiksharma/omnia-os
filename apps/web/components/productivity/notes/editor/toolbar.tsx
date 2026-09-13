'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import {
  Calculator,
  CalendarDays,
  CheckSquare,
  Link2,
  List,
  ListOrdered,
  Minus,
  Plus,
  Redo2,
  Search,
  Smile,
  Table,
  Table2,
  Undo2
} from 'lucide-react'
import type { ReactNode } from 'react'
import { ToolbarButton } from './toolbar-button'
import { useRovingToolbar } from './use-roving-toolbar'

type BlockType = 'paragraph' | 'h1' | 'h2' | 'h3' | 'blockquote' | 'codeBlock' | 'calcBlock'

const BLOCK_LABELS: Record<BlockType, string> = {
  paragraph: 'Text',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  blockquote: 'Quote',
  codeBlock: 'Code',
  calcBlock: 'Calculation'
}

function setBlock(editor: Editor, type: BlockType) {
  const chain = editor.chain().focus()
  switch (type) {
    case 'paragraph':
      return chain.setParagraph().run()
    case 'h1':
      return chain.setHeading({ level: 1 }).run()
    case 'h2':
      return chain.setHeading({ level: 2 }).run()
    case 'h3':
      return chain.setHeading({ level: 3 }).run()
    case 'blockquote':
      return chain.toggleBlockquote().run()
    case 'codeBlock':
      return chain.toggleCodeBlock().run()
    case 'calcBlock':
      return chain.setNode('calcBlock').run()
  }
}

export function EditorToolbar({
  editor,
  onFind,
  extra
}: {
  editor: Editor
  onFind: () => void
  extra?: ReactNode
}) {
  const onKeyDown = useRovingToolbar()
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const block: BlockType = e.isActive('heading', { level: 1 })
        ? 'h1'
        : e.isActive('heading', { level: 2 })
          ? 'h2'
          : e.isActive('heading', { level: 3 })
            ? 'h3'
            : e.isActive('blockquote')
              ? 'blockquote'
              : e.isActive('codeBlock')
                ? 'codeBlock'
                : e.isActive('calcBlock')
                  ? 'calcBlock'
                  : 'paragraph'
      return {
        block,
        bullet: e.isActive('bulletList'),
        ordered: e.isActive('orderedList'),
        task: e.isActive('taskList'),
        table: e.isActive('table'),
        canUndo: e.can().undo(),
        canRedo: e.can().redo()
      }
    }
  })

  return (
    <TooltipProvider delayDuration={400}>
      <div
        role="toolbar"
        aria-label="Formatting"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="sticky top-0 z-10 -mx-1 mb-3 flex items-center gap-0.5 overflow-x-auto rounded-xl border border-glass-border bg-background/85 p-1 backdrop-blur-md [scrollbar-width:none]"
      >
        <ToolbarButton
          first
          label="Undo"
          shortcut="⌘Z"
          disabled={!s.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          shortcut="⌘⇧Z"
          disabled={!s.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 />
        </ToolbarButton>
        <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden />
        <Select value={s.block} onValueChange={(v) => setBlock(editor, v as BlockType)}>
          <SelectTrigger
            size="sm"
            className="h-8 w-[7.5rem] shrink-0 border-transparent bg-transparent"
            aria-label="Block type"
            data-toolbar-item=""
            tabIndex={-1}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(BLOCK_LABELS) as BlockType[]).map((b) => (
              <SelectItem key={b} value={b}>
                {BLOCK_LABELS[b]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ToolbarButton
          label="Bulleted list"
          shortcut="⌘⇧8"
          active={s.bullet}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          shortcut="⌘⇧7"
          active={s.ordered}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered />
        </ToolbarButton>
        <ToolbarButton
          label="To-do list"
          shortcut="⌘⇧9"
          active={s.task}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <CheckSquare />
        </ToolbarButton>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <ToolbarButton label="Insert">
              <Plus />
            </ToolbarButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuItem
              onSelect={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
              }
            >
              <Table /> Table
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => editor.chain().focus().setNode('calcBlock').run()}>
              <Calculator /> Calculation
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => editor.chain().focus().setHorizontalRule().run()}>
              <Minus /> Divider
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => editor.chain().focus().insertContent('[[').run()}>
              <Link2 /> Link to note
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => editor.chain().focus().insertContent(':').run()}>
              <Smile /> Emoji
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                editor
                  .chain()
                  .focus()
                  .insertContent(
                    new Date().toLocaleDateString(undefined, {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })
                  )
                  .run()
              }
            >
              <CalendarDays /> Today’s date
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {s.table && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <ToolbarButton label="Table" active>
                <Table2 />
              </ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addRowBefore().run()}>
                Row above
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addRowAfter().run()}>
                Row below
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnBefore().run()}>
                Column left
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnAfter().run()}>
                Column right
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => editor.chain().focus().toggleHeaderRow().run()}>
                Toggle header row
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().deleteRow().run()}>
                Delete row
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().deleteColumn().run()}>
                Delete column
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => editor.chain().focus().deleteTable().run()}
              >
                Delete table
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <span className="ml-auto" />
        <ToolbarButton label="Find & replace" shortcut="⌘F" onClick={onFind}>
          <Search />
        </ToolbarButton>
        {extra}
      </div>
    </TooltipProvider>
  )
}
