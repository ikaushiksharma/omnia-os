import { Editor } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { StarterKit } from '@tiptap/starter-kit'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { evaluateBlock, loadMath } from '../editor/calc/evaluate'
import { CalcBlock } from '../editor/extensions/calc-block'
import { findMatches, SearchReplace } from '../editor/extensions/search-replace'
import { SelectionGuard } from '../editor/extensions/selection-guard'
import { filterSlashItems } from '../editor/extensions/slash-command'
import { Wikilink } from '../editor/extensions/wikilink'

// The React node view needs a React-rendered editor; plain DOM is enough for these tests.
const HeadlessWikilink = Wikilink.extend({
  addNodeView: () => () => ({ dom: document.createElement('span') })
})

let editor: Editor | null = null
function make(content: object) {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: [StarterKit, CalcBlock, SearchReplace, HeadlessWikilink, SelectionGuard],
    content
  })
  return editor
}
afterEach(() => {
  editor?.destroy()
  editor = null
})

const doc = (...content: object[]) => ({ type: 'doc', content })
const p = (...content: object[]) => ({ type: 'paragraph', content })
const text = (t: string, marks?: object[]) => ({ type: 'text', text: t, ...(marks && { marks }) })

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

  it('shows results as decorations and never changes the document', async () => {
    const block = { type: 'calcBlock', content: [text('2 + 2\nx = 3\nx * 5')] }
    const e = make(doc(block, p(text('Total = ?'))))
    const before = JSON.stringify(e.getJSON())
    e.commands.insertContentAt(e.state.doc.content.size - 1, '!') // any edit rebuilds decorations
    await new Promise((r) => setTimeout(r, 0))
    const results = [...e.view.dom.querySelectorAll('.calc-result')].map((n) => n.textContent)
    expect(results).toEqual(['= 4', '= 3', '= 15'])
    const after = e.getJSON()
    // Only the "!" we typed changed; "Total = ?" was not rewritten like the old plugin did.
    expect(JSON.stringify(after)).toBe(before.replace('Total = ?', 'Total = ?!'))
  })
})

describe('find & replace', () => {
  it('finds exact positions, including across formatting', () => {
    const e = make(doc(p(text('say '), text('he', [{ type: 'bold' }]), text('llo hello'))))
    const matches = findMatches(e.state.doc, 'hello', false)
    expect(matches).toHaveLength(2)
    expect(e.state.doc.textBetween(matches[0]!.from, matches[0]!.to)).toBe('hello')
    expect(e.state.doc.textBetween(matches[1]!.from, matches[1]!.to)).toBe('hello')
  })

  it('keeps positions aligned after inline atoms', () => {
    const e = make(
      doc(p(text('a '), { type: 'wikilink', attrs: { noteId: 2, label: 'X' } }, text(' cat')))
    )
    const [m] = findMatches(e.state.doc, 'cat', false)
    expect(e.state.doc.textBetween(m!.from, m!.to)).toBe('cat')
  })

  it('replaces all matches in one undoable step', () => {
    const e = make(doc(p(text('red, Red and red'))))
    e.commands.setSearch('red')
    e.commands.replaceAllMatches('blue')
    expect(e.getText()).toBe('blue, blue and blue')
    e.commands.undo()
    expect(e.getText()).toBe('red, Red and red')
    e.commands.setSearch('red', true)
    e.commands.replaceAllMatches('x')
    expect(e.getText()).toBe('x, Red and x')
  })
})

describe('wikilinks and slash menu', () => {
  it('serialises as [[label]] in text and as a link in HTML', () => {
    const e = make(
      doc(p(text('see '), { type: 'wikilink', attrs: { noteId: 12, label: 'Roadmap' } }))
    )
    expect(e.getText()).toBe('see [[Roadmap]]')
    expect(e.getHTML()).toContain('data-wikilink')
    expect(e.getHTML()).toContain('href="/productivity/notes/12"')
    expect(e.getJSON().content?.[0]?.content?.[1]).toEqual({
      type: 'wikilink',
      attrs: { noteId: 12, label: 'Roadmap' }
    })
  })

  it('ranks slash items by fuzzy match', () => {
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

  it('keeps a mouse selection from reaching into the next block, so typing cannot merge blocks', () => {
    const e = make(content)
    // What Chrome produces when double-clicking "Budget:" — through into the calc block.
    e.view.dispatch(
      e.state.tr.setSelection(TextSelection.create(e.state.doc, 1, 10)).setMeta('pointer', true)
    )
    expect([e.state.selection.from, e.state.selection.to]).toEqual([1, 8])
    e.commands.insertContent('Cost:')
    expect(e.getJSON().content?.map((n) => n.type)).toEqual(['paragraph', 'calcBlock', 'paragraph'])
    expect(e.getText()).toContain('a = 2')
  })

  it('drops the empty tail of a selection that starts at the end of a block', () => {
    const e = make(content)
    // Double-click in the blank space right of "Budget:" selects the next word, "a", in the calc block.
    e.view.dispatch(
      e.state.tr.setSelection(TextSelection.create(e.state.doc, 8, 11)).setMeta('pointer', true)
    )
    expect([e.state.selection.from, e.state.selection.to]).toEqual([10, 11])
    e.commands.insertContent('b')
    expect(e.getJSON().content?.map((n) => n.type)).toEqual(['paragraph', 'calcBlock', 'paragraph'])
    expect(e.getText()).toContain('Budget:')
  })

  it('collapses a boundary-only selection to the clicked side', () => {
    const e = make(content)
    // Double-click in the blank space right of "Budget:" that only spans the line break.
    e.view.dispatch(
      e.state.tr.setSelection(TextSelection.create(e.state.doc, 8, 10)).setMeta('pointer', true)
    )
    expect(e.state.selection.empty).toBe(true)
    expect(e.state.selection.from).toBe(8)
  })

  it('leaves keyboard selections alone', () => {
    const e = make(content)
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 1, 10)))
    expect([e.state.selection.from, e.state.selection.to]).toEqual([1, 10])
  })
})
