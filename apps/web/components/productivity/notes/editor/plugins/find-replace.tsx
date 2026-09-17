'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  $createRangeSelection,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey
} from 'lexical'
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

/*
 * Find & replace. Lexical has no decoration layer, so matches are highlighted with an overlay
 * built from DOM client rects rather than by marking up the document: a highlight can never be
 * saved, undone, or copied by accident.
 */

/** Inline nodes that aren't text (wikilinks, line breaks) stand in as one character each. */
const OBJECT = '￼'

export interface FindMatch {
  /** Character offsets across the whole note — stable ordering for replace-all. */
  start: number
  end: number
  anchorKey: NodeKey
  anchorOffset: number
  focusKey: NodeKey
  focusOffset: number
}

interface Segment {
  key: NodeKey | null
  text: string
}

/** Elements whose children are all inline — a match never spans two of them. */
function textBlocks(node: ElementNode, out: ElementNode[] = []): ElementNode[] {
  const children = node.getChildren()
  if (children.length === 0) return out
  const inlineOnly = children.every((child) => !$isElementNode(child) || child.isInline())
  if (inlineOnly) {
    out.push(node)
    return out
  }
  for (const child of children) if ($isElementNode(child)) textBlocks(child, out)
  return out
}

function segmentsOf(block: ElementNode): Segment[] {
  const segments: Segment[] = []
  const walk = (node: LexicalNode): void => {
    if ($isTextNode(node)) {
      segments.push({ key: node.getKey(), text: node.getTextContent() })
    } else if ($isElementNode(node) && node.isInline()) {
      for (const child of node.getChildren()) walk(child)
    } else {
      segments.push({ key: null, text: OBJECT })
    }
  }
  for (const child of block.getChildren()) walk(child)
  return segments
}

/** Maps an offset in a block's text back to the text node and offset it came from. */
function locate(segments: Segment[], offset: number): { key: NodeKey; offset: number } | null {
  let seen = 0
  for (const segment of segments) {
    if (segment.key !== null && offset <= seen + segment.text.length) {
      return { key: segment.key, offset: offset - seen }
    }
    seen += segment.text.length
  }
  return null
}

/** Every match in the current editor state. Call inside a `read` or an `update`. */
export function $findMatches(query: string, caseSensitive: boolean): FindMatch[] {
  if (!query) return []
  const needle = caseSensitive ? query : query.toLowerCase()
  const matches: FindMatch[] = []
  let base = 0
  for (const block of textBlocks($getRoot())) {
    const segments = segmentsOf(block)
    const text = segments.map((s) => s.text).join('')
    const hay = caseSensitive ? text : text.toLowerCase()
    for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) {
      const from = locate(segments, i)
      const to = locate(segments, i + needle.length)
      if (from && to) {
        matches.push({
          start: base + i,
          end: base + i + needle.length,
          anchorKey: from.key,
          anchorOffset: from.offset,
          focusKey: to.key,
          focusOffset: to.offset
        })
      }
    }
    base += text.length + 1
  }
  return matches
}

export function $selectMatch(match: FindMatch): void {
  const selection = $createRangeSelection()
  selection.anchor.set(match.anchorKey, match.anchorOffset, 'text')
  selection.focus.set(match.focusKey, match.focusOffset, 'text')
  $setSelection(selection)
}

/** Types over a match. Call inside an `update`. */
export function $replaceMatch(match: FindMatch, replacement: string): void {
  $selectMatch(match)
  const selection = $getSelection()
  if ($isRangeSelection(selection)) selection.insertText(replacement)
}

/**
 * Replaces every match. Matches are re-read from the pending state after each replacement and
 * taken back to front, which keeps earlier offsets valid — and lets a replacement that contains
 * the query ("red" → "reddish") terminate. Call inside a single `update`, so the whole run is
 * one undo step.
 */
export function $replaceAllMatches(
  query: string,
  caseSensitive: boolean,
  replacement: string
): void {
  if (!query) return
  let limit = Number.POSITIVE_INFINITY
  for (let guard = 0; guard < 5000; guard++) {
    const pending = $findMatches(query, caseSensitive)
    let target: FindMatch | undefined
    for (let i = pending.length - 1; i >= 0; i--) {
      const candidate = pending[i]
      if (candidate && candidate.end <= limit) {
        target = candidate
        break
      }
    }
    if (!target) break
    limit = target.start
    $replaceMatch(target, replacement)
  }
}

function firstTextNode(element: Node): Text | null {
  if (element.nodeType === Node.TEXT_NODE) return element as Text
  for (const child of element.childNodes) {
    const found = firstTextNode(child)
    if (found) return found
  }
  return null
}

function rangeFor(editor: LexicalEditor, match: FindMatch): Range | null {
  const anchorEl = editor.getElementByKey(match.anchorKey)
  const focusEl = editor.getElementByKey(match.focusKey)
  if (!anchorEl || !focusEl) return null
  const anchorText = firstTextNode(anchorEl)
  const focusText = firstTextNode(focusEl)
  if (!anchorText || !focusText) return null
  const range = document.createRange()
  try {
    range.setStart(anchorText, Math.min(match.anchorOffset, anchorText.length))
    range.setEnd(focusText, Math.min(match.focusOffset, focusText.length))
  } catch {
    return null
  }
  return range
}

interface Box {
  left: number
  top: number
  width: number
  height: number
}

function HighlightOverlay({
  editor,
  matches,
  current,
  container
}: {
  editor: LexicalEditor
  matches: FindMatch[]
  current: number
  container: HTMLElement
}) {
  const [boxes, setBoxes] = useState<{ box: Box; active: boolean }[]>([])

  useEffect(() => {
    let frame = 0
    const measure = () => {
      const origin = container.getBoundingClientRect()
      const next: { box: Box; active: boolean }[] = []
      matches.forEach((match, i) => {
        const range = rangeFor(editor, match)
        if (!range) return
        for (const rect of range.getClientRects()) {
          if (rect.width === 0 && rect.height === 0) continue
          next.push({
            box: {
              left: rect.left - origin.left,
              top: rect.top - origin.top,
              width: rect.width,
              height: rect.height
            },
            active: i === current
          })
        }
      })
      setBoxes(next)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    schedule()
    window.addEventListener('resize', schedule)
    const unregister = editor.registerUpdateListener(schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      unregister()
    }
  }, [editor, matches, current, container])

  return (
    <div className="search-overlay" aria-hidden>
      {boxes.map(({ box, active }, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: boxes are geometry, with no other identity
          key={`${box.top}-${box.left}-${i}`}
          className={active ? 'search-match is-current' : 'search-match'}
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      ))}
    </div>
  )
}

export interface FindReplace {
  query: string
  setQuery: (query: string) => void
  caseSensitive: boolean
  setCaseSensitive: (on: boolean) => void
  count: number
  /** 1-based, for display. 0 when there is nothing to show. */
  position: number
  next: () => void
  previous: () => void
  replace: (replacement: string) => void
  replaceAll: (replacement: string) => void
  /** Seeds the query from the current selection, as most editors do. */
  seedFromSelection: () => void
  /** The highlight layer; render it anywhere, it portals itself over the editor. */
  overlay: ReactNode
}

export function useFindReplace(): FindReplace {
  const [editor] = useLexicalComposerContext()
  const [query, setQuery] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [matches, setMatches] = useState<FindMatch[]>([])
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const recompute = () => {
      const found = editor.getEditorState().read(() => $findMatches(query, caseSensitive))
      setMatches(found)
      setCurrent((i) => Math.min(i, Math.max(0, found.length - 1)))
    }
    recompute()
    return editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size > 0 || dirtyLeaves.size > 0) recompute()
    })
  }, [editor, query, caseSensitive])

  const go = useCallback(
    (step: number) => {
      if (matches.length === 0) return
      const index = (current + step + matches.length) % matches.length
      setCurrent(index)
      const match = matches[index]
      if (match) editor.update(() => $selectMatch(match))
    },
    [editor, matches, current]
  )

  const replace = useCallback(
    (replacement: string) => {
      const match = matches[current]
      if (match) editor.update(() => $replaceMatch(match, replacement))
    },
    [editor, matches, current]
  )

  const replaceAll = useCallback(
    // One update, so the whole run is a single undo step.
    (replacement: string) =>
      editor.update(() => $replaceAllMatches(query, caseSensitive, replacement)),
    [editor, query, caseSensitive]
  )

  const seedFromSelection = useCallback(() => {
    const selected = editor.getEditorState().read(() => {
      const selection = $getSelection()
      return $isRangeSelection(selection) && !selection.isCollapsed()
        ? selection.getTextContent().slice(0, 100)
        : ''
    })
    if (selected) setQuery(selected)
  }, [editor])

  // The editor's own wrapper, which the highlight layer is positioned against. Tracked rather
  // than read during render: the find bar mounts before the content editable does.
  const [container, setContainer] = useState<HTMLElement | null>(null)
  useEffect(
    () => editor.registerRootListener((root) => setContainer(root?.parentElement ?? null)),
    [editor]
  )

  const overlay = useMemo(
    () =>
      container && matches.length > 0
        ? createPortal(
            <HighlightOverlay
              editor={editor}
              matches={matches}
              current={current}
              container={container}
            />,
            container
          )
        : null,
    [editor, matches, current, container]
  )

  return {
    query,
    setQuery,
    caseSensitive,
    setCaseSensitive,
    count: matches.length,
    position: matches.length > 0 ? current + 1 : 0,
    next: () => go(1),
    previous: () => go(-1),
    replace,
    replaceAll,
    seedFromSelection,
    overlay
  }
}
