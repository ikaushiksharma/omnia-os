'use client'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@repo/ui/components/sidebar'
import {
  CalendarDays,
  Clapperboard,
  House,
  KanbanSquare,
  ListTodo,
  Mail,
  NotebookPen,
  Repeat2,
  Settings,
  Timer
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BrandMark } from '../brand-mark'
import { type NavGroup, NavMain } from './nav-main'

const navData: NavGroup[] = [
  {
    group: 'Overview',
    items: [{ title: 'Home', icon: House, href: '/' }]
  },
  {
    group: 'Plan',
    items: [
      { title: 'Tasks', icon: ListTodo, href: '/productivity/todo' },
      { title: 'Projects', icon: KanbanSquare, href: '/productivity/projects' },
      { title: 'Calendar', icon: CalendarDays, href: '/productivity/calendar' },
      { title: 'Focus', icon: Timer, href: '/productivity/focus' }
    ]
  },
  {
    group: 'Capture',
    items: [
      { title: 'Notes', icon: NotebookPen, href: '/productivity/notes' },
      { title: 'Email', icon: Mail, href: '/communications/emails' }
    ]
  },
  {
    group: 'Life',
    items: [
      { title: 'Habits', icon: Repeat2, href: '/lifestyle/habit-tracker' },
      { title: 'Watchlist', icon: Clapperboard, href: '/lifestyle/watchlist' }
    ]
  }
]

export function AppSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const settingsActive = pathname.startsWith('/settings')
  return (
    <Sidebar variant="inset">
      <SidebarHeader className="px-3 pt-4 pb-3">
        <Link
          href="/"
          onClick={() => setOpenMobile(false)}
          className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <BrandMark className="size-8" />
          <span className="flex flex-col gap-0.5">
            <span className="text-base font-semibold tracking-tight">Omnia</span>
            <span className="text-xs text-muted-foreground">Your personal workspace</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-2">
        <NavMain items={navData} />
      </SidebarContent>

      <SidebarFooter className="px-3 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={settingsActive}>
              <Link href="/settings/profile" onClick={() => setOpenMobile(false)}>
                <Settings />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <nav
          aria-label="Legal"
          className="flex items-center gap-3 px-2 pt-1 text-xs text-muted-foreground"
        >
          <Link href="/privacy-policy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms-of-service" className="hover:text-foreground">
            Terms
          </Link>
        </nav>
      </SidebarFooter>
    </Sidebar>
  )
}
