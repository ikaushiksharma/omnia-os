import type { Metadata } from 'next'
import { Suspense } from 'react'
import { TodoView } from '@/components/productivity/todo/todo-view'

export const metadata: Metadata = {
  title: 'Tasks'
}

export default function TodoPage() {
  return (
    <Suspense>
      <TodoView />
    </Suspense>
  )
}
