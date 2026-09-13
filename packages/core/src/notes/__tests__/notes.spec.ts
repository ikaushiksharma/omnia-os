import { describe, expect, it } from 'vitest'
import { isDocNode, normalizeTags } from '../constants'
import { fuzzyFilter, scoreMatch } from '../fuzzy'
import { docToPlainText, excerptOf, wordCount } from '../plain-text'
import { dailyNoteDoc, NOTE_TEMPLATES } from '../templates'
import { extractWikilinkIds } from '../wikilinks'

const doc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Plan' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'See ' },
        { type: 'wikilink', attrs: { noteId: 7, label: 'Roadmap' } },
        { type: 'text', text: ' and ', marks: [{ type: 'bold' }] },
        { type: 'wikilink', attrs: { noteId: '12', label: 'Budget' } },
        { type: 'hardBreak' },
        { type: 'text', text: 'next line' }
      ]
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one' }] }]
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'wikilink', attrs: { noteId: 7, label: 'Roadmap' } }]
            }
          ]
        }
      ]
    },
    { type: 'paragraph' }
  ]
}

describe('docToPlainText', () => {
  it('separates blocks, keeps hard breaks, and uses wikilink labels', () => {
    expect(docToPlainText(doc)).toBe('Plan\nSee Roadmap and Budget\nnext line\none\nRoadmap')
  })
  it('handles empty input', () => {
    expect(docToPlainText(null)).toBe('')
    expect(docToPlainText({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe('')
  })
})

describe('excerptOf / wordCount', () => {
  it('truncates on a word boundary', () => {
    const text = 'word '.repeat(100)
    const ex = excerptOf(text, 40)
    expect(ex.endsWith('…')).toBe(true)
    expect(ex.length).toBeLessThanOrEqual(41)
  })
  it('counts words across scripts and punctuation', () => {
    expect(wordCount("It's a well-known fact — naïve café 42")).toBe(7)
    expect(wordCount('')).toBe(0)
  })
})

describe('extractWikilinkIds', () => {
  it('dedupes and coerces ids', () => {
    expect(extractWikilinkIds(doc)).toEqual([7, 12])
  })
  it('ignores invalid ids', () => {
    expect(
      extractWikilinkIds({ type: 'doc', content: [{ type: 'wikilink', attrs: { noteId: 'x' } }] })
    ).toEqual([])
  })
})

describe('normalizeTags / isDocNode', () => {
  it('normalises tags', () => {
    expect(normalizeTags(['Work', ' work ', 'Deep Work', ''])).toEqual(['work', 'deep-work'])
  })
  it('recognises docs', () => {
    expect(isDocNode(doc)).toBe(true)
    expect(isDocNode({})).toBe(false)
    expect(isDocNode({ type: 'doc' })).toBe(false)
  })
})

describe('fuzzy', () => {
  it('ranks prefix > substring > subsequence', () => {
    const titles = ['Summit agenda', 'Meeting notes', 'My team goals']
    expect(fuzzyFilter(titles, 'mee', (t) => t)[0]).toBe('Meeting notes')
    expect(scoreMatch('xyz', 'Meeting')).toBeNull()
    expect(scoreMatch('mtg', 'Meeting')).not.toBeNull()
  })
})

describe('templates', () => {
  it('builds valid docs', () => {
    for (const t of NOTE_TEMPLATES) expect(isDocNode(t.build())).toBe(true)
    expect(isDocNode(dailyNoteDoc())).toBe(true)
  })
})
