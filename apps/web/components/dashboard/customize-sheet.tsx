'use client'

import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@repo/ui/components/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@repo/ui/components/sheet'
import { Switch } from '@repo/ui/components/switch'
import { cn } from '@repo/ui/lib/utils'
import { GripVertical, SlidersHorizontal } from 'lucide-react'
import { useSortSensors } from '@/lib/hooks/use-sort-sensors'
import { cardsIn, DEFAULT_LAYOUT, type HomeCard, type HomeLayout } from './home-layout'

function CardRow({
  card,
  visible,
  onToggle
}: {
  card: HomeCard
  visible: boolean
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-3 rounded-lg border bg-card py-2 pr-3 pl-2',
        isDragging && 'relative z-10 shadow-lg'
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${card.title}`}
        className="flex size-7 cursor-grab touch-none items-center justify-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <span className={cn('flex-1 text-sm', !visible && 'text-muted-foreground')}>
        {card.title}
      </span>
      <Switch checked={visible} onCheckedChange={onToggle} aria-label={`Show ${card.title}`} />
    </li>
  )
}

export function CustomizeSheet({
  layout,
  onChange
}: {
  layout: HomeLayout
  onChange: (layout: HomeLayout) => void
}) {
  const sensors = useSortSensors()
  const columns = [
    { title: 'Main column', cards: cardsIn('main', layout) },
    { title: 'Side column', cards: cardsIn('side', layout) }
  ]
  const ids = columns.flatMap((column) => column.cards.map((card) => card.id))

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const order = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    onChange({ ...layout, order })
  }

  function toggle(id: string) {
    const hidden = layout.hidden.includes(id)
      ? layout.hidden.filter((other) => other !== id)
      : [...layout.hidden, id]
    onChange({ ...layout, hidden })
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <SlidersHorizontal />
          <span className="max-sm:sr-only">Customise</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full gap-0 sm:max-w-sm">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Customise Home</SheetTitle>
          <SheetDescription>Drag to reorder. Switch off what you don't need.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {columns.map(({ title, cards }) => (
            <section key={title} className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={cards.map((card) => card.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="space-y-1.5">
                    {cards.map((card) => (
                      <CardRow
                        key={card.id}
                        card={card}
                        visible={!layout.hidden.includes(card.id)}
                        onToggle={() => toggle(card.id)}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            </section>
          ))}
          <Button variant="ghost" size="sm" onClick={() => onChange(DEFAULT_LAYOUT)}>
            Reset to default
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
