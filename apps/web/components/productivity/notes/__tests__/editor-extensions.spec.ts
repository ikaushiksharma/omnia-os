import type { DocNode } from '@repo/core'
import {
  $createRangeSelection,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  createEditor,
  type LexicalEditor,
  type TextNode
} from 'lexical'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { evaluateBlock, loadMath } from '../editor/calc/evaluate'
import { $lexicalToPm, $pmToLexical } from '../editor/doc'
import { NOTE_NODES } from '../editor/editor-config'
import { $findMatches, $replaceAllMatches } from '../editor/plugins/find-replace'
import { $trimBoundarySelection } from '../editor/plugins/selection-guard'
import { filterSlashItems } from '../editor/plugins/slash-items'

let editor: LexicalEditor | null = null

function make(content: DocNode): LexicalEditor {
  const next = createEditor({
    nodes: NOTE_NODES,
    onError: (error) => {
      throw error
    }
  })
  next.update(
    () => {
      const root = $getRoot()
      root.clear()
      root.append(...$pmToLexical(content))
    },
    { discrete: true }
  )
  editor = next
  return next
}

const read = <T>(fn: () => T): T => (editor as LexicalEditor).getEditorState().read(fn)
const write = (fn: () => void) => (editor as LexicalEditor).update(fn, { discrete: true })
const toPm = () => read($lexicalToPm)
const plainText = () => read(() => $getRoot().getTextContent())

afterEach(() => {
  editor = null
})

const doc = (...content: DocNode[]): DocNode => ({ type: 'doc', content })
const p = (...content: DocNode[]): DocNode => ({ type: 'paragraph', content })
const text = (t: string, marks?: { type: string; attrs?: Record<string, unknown> }[]): DocNode => ({
  type: 'text',
  text: t,
  ...(marks && { marks })
})

describe('ProseMirror ↔ Lexical conversion', () => {
  const everything = doc(
    { type: 'heading', attrs: { level: 2 }, content: [text('Title')] },
    p(
      text('plain '),
      text('bold', [{ type: 'bold' }]),
      text(' and '),
      text('hi', [{ type: 'highlight' }])
    ),
    { type: 'blockquote', content: [p(text('quoted'))] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [p(text('one'))] }] },
    { type: 'orderedList', content: [{ type: 'listItem', content: [p(text('first'))] }] },
    {
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true }, content: [p(text('done'))] },
        { type: 'taskItem', attrs: { checked: false }, content: [p(text('todo'))] }
      ]
    },
    { type: 'codeBlock', attrs: { language: 'ts' }, content: [text('const a = 1\nconst b = 2')] },
    { type: 'calcBlock', content: [text('2 + 2\nx = 3')] },
    { type: 'horizontalRule' },
    p(text('see '), { type: 'wikilink', attrs: { noteId: 12, label: 'Roadmap' } })
  )

  it('keeps every block type the note schema has', () => {
    make(everything)
    expect(toPm().content?.map((n) => n.type)).toEqual([
      'heading',
      'paragraph',
      'blockquote',
      'bulletList',
      'orderedList',
      'taskList',
      'codeBlock',
      'calcBlock',
      'horizontalRule',
      'paragraph'
    ])
  })

  it('is stable: a second pass through the converters changes nothing', () => {
    make(everything)
    const once = toPm()
    make(once)
    expect(toPm()).toEqual(once)
  })

  it('keeps code and calculation text, newlines included', () => {
    make(everything)
    const result = toPm()
    const code = result.content?.find((n) => n.type === 'codeBlock')
    expect(code?.attrs).toEqual({ language: 'ts' })
    expect(code?.content?.[0]?.text).toBe('const a = 1\nconst b = 2')
    const calc = result.content?.find((n) => n.type === 'calcBlock')
    expect(calc?.content?.[0]?.text).toBe('2 + 2\nx = 3')
  })

  it('keeps marks, links, alignment and task state', () => {
    make(
      doc(
        {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [
            text('a', [{ type: 'italic' }, { type: 'strike' }]),
            text('site', [{ type: 'link', attrs: { href: 'https://example.com' } }])
          ]
        },
        {
          type: 'taskList',
          content: [{ type: 'taskItem', attrs: { checked: true }, content: [p(text('x'))] }]
        }
      )
    )
    const result = toPm()
    const paragraph = result.content?.[0]
    expect(paragraph?.attrs).toEqual({ textAlign: 'center' })
    expect(paragraph?.content?.[0]?.marks?.map((m) => m.type).sort()).toEqual(['italic', 'strike'])
    expect(paragraph?.content?.[1]?.marks?.[0]).toMatchObject({
      type: 'link',
      attrs: { href: 'https://example.com' }
    })
    expect(result.content?.[1]?.content?.[0]?.attrs).toMatchObject({ checked: true })
  })

  it('keeps a wikilink atomic, with its id and label', () => {
    make(everything)
    const last = toPm().content?.at(-1)
    expect(last?.content?.[1]).toEqual({
      type: 'wikilink',
      attrs: { noteId: 12, label: 'Roadmap' }
    })
    expect(plainText()).toContain('[[Roadmap]]')
  })

  it('round-trips tables, including header cells', () => {
    const cell = (type: string, t: string): DocNode => ({
      type,
      attrs: { colspan: 1, rowspan: 1, colwidth: null },
      content: [p(text(t))]
    })
    make(
      doc({
        type: 'table',
        content: [
          { type: 'tableRow', content: [cell('tableHeader', 'H1'), cell('tableHeader', 'H2')] },
          { type: 'tableRow', content: [cell('tableCell', 'a'), cell('tableCell', 'b')] }
        ]
      })
    )
    const table = toPm().content?.[0]
    expect(table?.type).toBe('table')
    expect(table?.content?.[0]?.content?.map((c) => c.type)).toEqual(['tableHeader', 'tableHeader'])
    expect(table?.content?.[1]?.content?.map((c) => c.type)).toEqual(['tableCell', 'tableCell'])
    expect(plainText()).toContain('H1')
  })

  it('keeps nested lists nested', () => {
    make(
      doc({
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              p(text('outer')),
              { type: 'bulletList', content: [{ type: 'listItem', content: [p(text('inner'))] }] }
            ]
          }
        ]
      })
    )
    const item = toPm().content?.[0]?.content?.[0]
    expect(item?.content?.map((n) => n.type)).toEqual(['paragraph', 'bulletList'])
    expect(item?.content?.[1]?.content?.[0]?.content?.[0]?.content?.[0]?.text).toBe('inner')
  })

  it('never produces an empty document', () => {
    make({ type: 'doc', content: [] })
    expect(toPm()).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] })
  })
})

describe('calc evaluation', () => {
  beforeAll(async () => {
    await loadMath()
  })

  it('evaluates lines with a shared scope and unit conversions', () => {
    const r = evaluateBlock('rent = 1200\nrent * 12\n\n# comment\n5 km to mi')
    expect(r?.[0]?.text).toBe('1200')
    expect(r?.[1]?.text).toBe('14400')
    expect(r?.[2]).toBeNull()
    expect(r?.[3]).toBeNull()
    expect(r?.[4]?.text).toMatch(/^3\.10\d* mi$/)
  })

  it('blocks code-defining and allocating functions', () => {
    expect(evaluateBlock('import({x: 1})')?.[0]).toMatchObject({ error: true })
    expect(evaluateBlock('evaluate("1+1")')?.[0]).toMatchObject({ error: true })
    expect(evaluateBlock('zeros(10000, 10000)')?.[0]).toMatchObject({ error: true })
    expect(evaluateBlock(`1+${'1+'.repeat(150)}1`)?.[0]).toMatchObject({
      text: 'too long',
      error: true
    })
  })

  it('leaves the document alone: results are never stored', () => {
    make(doc({ type: 'calcBlock', content: [text('2 + 2\nx = 3\nx * 5')] }, p(text('Total = ?'))))
    const before = toPm()
    expect(evaluateBlock('2 + 2\nx = 3\nx * 5')?.map((r) => r?.text)).toEqual(['4', '3', '15'])
    expect(toPm()).toEqual(before)
    expect(JSON.stringify(before)).not.toContain('= 4')
  })
})

describe('find & replace', () => {
  it('finds matches across formatting', () => {
    make(doc(p(text('say '), text('he', [{ type: 'bold' }]), text('llo hello'))))
    const matches = read(() => $findMatches('hello', false))
    expect(matches).toHaveLength(2)
    expect(matches[0]?.start).toBe(4)
    expect(matches[1]?.start).toBe(10)
    // The first one starts in the bold run and ends in the plain one.
    expect(matches[0]?.anchorKey).not.toBe(matches[0]?.focusKey)
  })

  it('does not match through an inline atom or across a block boundary', () => {
    make(
      doc(
        p(text('a '), { type: 'wikilink', attrs: { noteId: 2, label: 'X' } }, text(' cat')),
        p(text('dog'))
      )
    )
    expect(read(() => $findMatches('cat', false))).toHaveLength(1)
    expect(read(() => $findMatches('catdog', false))).toHaveLength(0)
    expect(read(() => $findMatches('Roadmap', false))).toHaveLength(0)
  })

  it('is case sensitive only when asked', () => {
    make(doc(p(text('red, Red and red'))))
    expect(read(() => $findMatches('red', false))).toHaveLength(3)
    expect(read(() => $findMatches('red', true))).toHaveLength(2)
  })

  it('replaces every match in one step', () => {
    make(doc(p(text('red, Red and red'))))
    write(() => $replaceAllMatches('red', false, 'blue'))
    expect(plainText()).toBe('blue, blue and blue')
  })

  it('terminates when the replacement contains the query', () => {
    make(doc(p(text('red and red'))))
    write(() => $replaceAllMatches('red', true, 'reddish'))
    expect(plainText()).toBe('reddish and reddish')
  })

  it('leaves differently-cased matches alone when case sensitive', () => {
    make(doc(p(text('red, Red and red'))))
    write(() => $replaceAllMatches('red', true, 'x'))
    expect(plainText()).toBe('x, Red and x')
  })
})

describe('slash menu', () => {
  it('ranks items by fuzzy match', () => {
    expect(filterSlashItems('calc')[0]?.id).toBe('calc')
    expect(filterSlashItems('todo')[0]?.id).toBe('todo')
    expect(filterSlashItems('h2')[0]?.id).toBe('h2')
  })
})

describe('selection guard', () => {
  const content = doc(
    p(text('Budget:')),
    { type: 'calcBlock', content: [text('a = 2')] },
    p(text('after'))
  )

  /** Reproduces what a Chrome double-click leaves behind: a selection across two blocks with
   *  nothing actually selected on one side of the boundary. */
  function chromeSelection(fromBlockEnd: boolean) {
    write(() => {
      const [first, calc] = $getRoot().getChildren()
      const head = $isElementNode(first) ? (first.getFirstDescendant() as TextNode | null) : null
      const tail = $isElementNode(calc) ? (calc.getFirstDescendant() as TextNode | null) : null
      if (!head || !tail) throw new Error('fixture')
      const selection = $createRangeSelection()
      selection.anchor.set(head.getKey(), fromBlockEnd ? head.getTextContentSize() : 0, 'text')
      selection.focus.set(tail.getKey(), fromBlockEnd ? 1 : 0, 'text')
      $setSelection(selection)
      $trimBoundarySelection()
    })
  }

  const typeOver = (typed: string) =>
    write(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) selection.insertText(typed)
    })

  it('keeps a selection from reaching into the next block, so typing cannot merge blocks', () => {
    make(content)
    chromeSelection(false)
    typeOver('Cost:')
    expect(toPm().content?.map((n) => n.type)).toEqual(['paragraph', 'calcBlock', 'paragraph'])
    expect(plainText()).toContain('Cost:')
    expect(plainText()).toContain('a = 2')
  })

  it('drops the empty head of a selection that starts at the end of a block', () => {
    make(content)
    chromeSelection(true)
    typeOver('b')
    expect(toPm().content?.map((n) => n.type)).toEqual(['paragraph', 'calcBlock', 'paragraph'])
    expect(plainText()).toContain('Budget:')
    expect(plainText()).toContain('b = 2')
  })

  it('leaves a selection inside one block alone', () => {
    make(content)
    write(() => {
      const head = $getRoot().getFirstDescendant() as TextNode
      head.select(0, 6)
      $trimBoundarySelection()
    })
    typeOver('Spend')
    expect(plainText()).toContain('Spend:')
  })
})
