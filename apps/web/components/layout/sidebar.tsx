'use client'
import { Button } from '@repo/ui/components/button'
import { ScrollArea } from '@repo/ui/components/scroll-area'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem
} from '@repo/ui/components/sidebar'
import {
  Bookmark,
  CalendarDays,
  Infinity as InfinityIcon,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Mail,
  Notebook,
  Palette,
  PieChart,
  Radar,
  Timer,
  User
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signOut } from '@/lib/auth-client'
import { NavGroup, NavMain } from './nav-main'

const navData: NavGroup[] = [
  {
    group: 'Dashboard',
    items: [{ title: 'Home', icon: PieChart, href: '/' }]
  },
  {
    group: 'Lifestyle',
    items: [
      { title: 'Watchlist', icon: Bookmark, href: '/lifestyle/watchlist' },
      {
        title: 'Habit Tracker',
        icon: InfinityIcon,
        href: '/lifestyle/habit-tracker',
        children: [
          { title: 'Daily Habits', href: '/lifestyle/habit-tracker/dashboard' },
          { title: 'Analytics', href: '/lifestyle/habit-tracker/analytics' }
        ]
      }
    ]
  },
  {
    group: 'Productivity',
    items: [
      { title: 'Notes', icon: Notebook, href: '/productivity/notes' },
      { title: 'Projects', icon: LayoutDashboard, href: '/productivity/projects' },
      { title: 'Calendar', icon: CalendarDays, href: '/productivity/calendar' },
      { title: 'Todo', icon: LayoutList, href: '/productivity/todo' },
      { title: 'Focus', icon: Timer, href: '/productivity/focus' }
    ]
  },

  {
    group: 'Communications',
    items: [{ title: 'Emails', icon: Mail, href: '/communications/emails' }]
  },
  {
    group: 'Settings',
    items: [
      { title: 'Profile', icon: User, href: '/settings/profile' },
      { title: 'Appearance', icon: Palette, href: '/settings/appearance' }
    ]
  }
]

export function AppSidebar() {
  const router = useRouter()
  return (
    <Sidebar className="px-0 h-full backdrop-blur-sm **:data-[slot=sidebar-inner]:h-full">
      {/* ---------------- Header ---------------- */}
      <SidebarHeader className="px-4">
        <SidebarMenu>
          <Link href="/">
            <SidebarMenuItem className="flex items-center gap-2 text-lg p-4">
              <Radar className="size-10" /> Omnia OS
            </SidebarMenuItem>
          </Link>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------------- Content ---------------- */}
      <SidebarContent className="overflow-hidden">
        <ScrollArea className="h-[calc(100vh-100px)]">
          <div className="px-4">
            <NavMain items={navData} />
          </div>
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        <Button
          variant={'outline'}
          onClick={() =>
            signOut({ fetchOptions: { onSuccess: () => router.push('/auth/sign-in') } })
          }
          className="flex items-center justify-center gap-2"
        >
          <LogOut className="size-4" />
          Logout
        </Button>

        {/* Legal links */}
        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground pt-1">
          <Link href="/privacy-policy" className="hover:text-foreground transition-colors">
            Privacy
          </Link>
          <span className="opacity-40">·</span>
          <Link href="/terms-of-service" className="hover:text-foreground transition-colors">
            Terms
          </Link>
          <span className="opacity-40">·</span>
          <a
            href="https://github.com/ikaushiksharma"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            GitHub
          </a>
        </div>

        {/* Copyright */}
        <p className="text-center text-[10px] text-muted-foreground/60 pb-1">
          © 2026 Omnia OS. All rights reserved.
        </p>
      </SidebarFooter>
    </Sidebar>
  )
}
