export interface HomeCard {
  id: string
  title: string
  /** The wide main column, or the narrow one beside it. */
  column: 'main' | 'side'
  /** Half of the main column, so two sit next to each other. */
  half?: boolean
}

const HOME_CARDS: HomeCard[] = [
  { id: 'today', title: 'Today', column: 'main' },
  { id: 'trends', title: 'Trends', column: 'main' },
  { id: 'activity', title: 'Activity', column: 'main' },
  { id: 'projects', title: 'Projects', column: 'main', half: true },
  { id: 'notes', title: 'Recent notes', column: 'main', half: true },
  { id: 'habits', title: 'Habits today', column: 'side' },
  { id: 'focus', title: 'Focus', column: 'side' },
  { id: 'tasks', title: 'Task load', column: 'side' },
  { id: 'library', title: 'Inbox & library', column: 'side' }
]

export interface HomeLayout {
  order: string[]
  hidden: string[]
}

export const DEFAULT_LAYOUT: HomeLayout = { order: [], hidden: [] }

/** One column's cards in the user's order. Cards they never moved, or new ones, go last. */
export function cardsIn(column: HomeCard['column'], { order }: HomeLayout): HomeCard[] {
  const place = (card: HomeCard) => {
    const index = order.indexOf(card.id)
    return index === -1 ? order.length : index
  }
  return HOME_CARDS.filter((c) => c.column === column).sort((a, b) => place(a) - place(b))
}
