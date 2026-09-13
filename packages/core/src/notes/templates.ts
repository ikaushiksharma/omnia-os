import type { DocNode } from './types'

export interface NoteTemplate {
  key: string
  name: string
  description: string
  icon: string
  /** Title for a new note; `null` keeps the default ("Untitled"). */
  title: string | null
  tags: string[]
  build(): DocNode
}

const text = (t: string): DocNode => ({ type: 'text', text: t })
const p = (t?: string): DocNode => ({ type: 'paragraph', content: t ? [text(t)] : undefined })
const h = (level: number, t: string): DocNode => ({
  type: 'heading',
  attrs: { level },
  content: [text(t)]
})
const tasks = (...items: string[]): DocNode => ({
  type: 'taskList',
  content: items.map((t) => ({
    type: 'taskItem',
    attrs: { checked: false },
    content: [p(t || undefined)]
  }))
})
const bullets = (...items: string[]): DocNode => ({
  type: 'bulletList',
  content: items.map((t) => ({ type: 'listItem', content: [p(t || undefined)] }))
})
const doc = (...content: DocNode[]): DocNode => ({ type: 'doc', content })

export const NOTE_TEMPLATES: readonly NoteTemplate[] = [
  {
    key: 'blank',
    name: 'Blank',
    description: 'Start from an empty page.',
    icon: '📄',
    title: null,
    tags: [],
    build: () => doc(p())
  },
  {
    key: 'meeting',
    name: 'Meeting notes',
    description: 'Attendees, agenda, decisions and action items.',
    icon: '🤝',
    title: 'Meeting — ',
    tags: ['meeting'],
    build: () =>
      doc(
        h(2, 'Attendees'),
        bullets(''),
        h(2, 'Agenda'),
        bullets(''),
        h(2, 'Notes'),
        p(),
        h(2, 'Decisions'),
        bullets(''),
        h(2, 'Action items'),
        tasks('')
      )
  },
  {
    key: 'project',
    name: 'Project brief',
    description: 'Goal, scope, milestones and open questions.',
    icon: '🚀',
    title: 'Project — ',
    tags: ['project'],
    build: () =>
      doc(
        h(2, 'Goal'),
        p(),
        h(2, 'Scope'),
        bullets('In: ', 'Out: '),
        h(2, 'Milestones'),
        tasks(''),
        h(2, 'Risks & open questions'),
        bullets('')
      )
  },
  {
    key: 'weekly-review',
    name: 'Weekly review',
    description: 'Wins, lessons and next week’s focus.',
    icon: '🔁',
    title: 'Weekly review',
    tags: ['review'],
    build: () =>
      doc(
        h(2, 'Wins'),
        bullets(''),
        h(2, 'What didn’t go well'),
        bullets(''),
        h(2, 'Lessons'),
        p(),
        h(2, 'Focus for next week'),
        tasks('', '', '')
      )
  }
]

/** The body of a daily note. The title (the date) is set by the server. */
export function dailyNoteDoc(): DocNode {
  return doc(h(2, 'Top priorities'), tasks('', '', ''), h(2, 'Notes'), p(), h(2, 'Reflection'), p())
}

export function findNoteTemplate(key: string): NoteTemplate | undefined {
  return NOTE_TEMPLATES.find((t) => t.key === key)
}
