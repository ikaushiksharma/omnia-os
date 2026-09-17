'use client'

import {
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND
} from '@lexical/list'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode'
import {
  $deleteTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $insertTableColumnAtSelection,
  $insertTableRowAtSelection,
  INSERT_TABLE_COMMAND
} from '@lexical/table'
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
import { $getSelection, $isRangeSelection, REDO_COMMAND, UNDO_COMMAND } from 'lexical'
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
import { $deleteTable, $setNoteBlock, $toggleHeaderRow } from './plugins/block-commands'
import { todayLabel } from './plugins/slash-items'
import { type BlockType, useToolbarState } from './plugins/use-toolbar-state'
import { ToolbarButton } from './toolbar-button'
import { useRovingToolbar } from './use-roving-toolbar'

const BLOCK_LABELS: Record<BlockType, string> = {
  paragraph: 'Text',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  blockquote: 'Quote',
  codeBlock: 'Code',
  calcBlock: 'Calculation'
}

export function EditorToolbar({ onFind, extra }: { onFind: () => void; extra?: ReactNode }) {
  const [editor] = useLexicalComposerContext()
  const onKeyDown = useRovingToolbar()
  const s = useToolbarState()

  const run = (fn: () => void) => () => {
    editor.update(fn)
    editor.focus()
  }
  const insertText = (text: string) =>
    run(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) selection.insertText(text)
    })
  const toggleList = (active: boolean, command: typeof INSERT_UNORDERED_LIST_COMMAND) => () => {
    editor.dispatchCommand(active ? REMOVE_LIST_COMMAND : command, undefined)
    editor.focus()
  }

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
          onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        >
          <Undo2 />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          shortcut="⌘⇧Z"
          disabled={!s.canRedo}
          onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        >
          <Redo2 />
        </ToolbarButton>
        <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden />
        <Select value={s.block} onValueChange={(v) => run(() => $setNoteBlock(v as BlockType))()}>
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
          onClick={toggleList(s.bullet, INSERT_UNORDERED_LIST_COMMAND)}
        >
          <List />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          shortcut="⌘⇧7"
          active={s.ordered}
          onClick={toggleList(s.ordered, INSERT_ORDERED_LIST_COMMAND)}
        >
          <ListOrdered />
        </ToolbarButton>
        <ToolbarButton
          label="To-do list"
          shortcut="⌘⇧9"
          active={s.task}
          onClick={toggleList(s.task, INSERT_CHECK_LIST_COMMAND)}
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
                editor.dispatchCommand(INSERT_TABLE_COMMAND, {
                  columns: '3',
                  rows: '3',
                  includeHeaders: { rows: true, columns: false }
                })
              }
            >
              <Table /> Table
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={run(() => $setNoteBlock('calcBlock'))}>
              <Calculator /> Calculation
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)}
            >
              <Minus /> Divider
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={insertText('[[')}>
              <Link2 /> Link to note
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={insertText(':')}>
              <Smile /> Emoji
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={insertText(todayLabel())}>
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
              <DropdownMenuItem onSelect={run(() => $insertTableRowAtSelection(false))}>
                Row above
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={run(() => $insertTableRowAtSelection(true))}>
                Row below
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={run(() => $insertTableColumnAtSelection(false))}>
                Column left
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={run(() => $insertTableColumnAtSelection(true))}>
                Column right
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={run($toggleHeaderRow)}>
                Toggle header row
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={run($deleteTableRowAtSelection)}>
                Delete row
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={run($deleteTableColumnAtSelection)}>
                Delete column
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={run($deleteTable)}>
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
