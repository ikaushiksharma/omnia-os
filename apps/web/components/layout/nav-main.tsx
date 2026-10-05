'use client'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@repo/ui/components/sidebar'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type NavItem = {
  title: string
  icon: LucideIcon
  href: string
}

export type NavGroup = {
  group: string
  items: NavItem[]
}

function isActivePath(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function NavMain({ items }: { items: NavGroup[] }) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <>
      {items.map((group) => (
        <SidebarGroup key={group.group} className="p-0 pt-4 first:pt-0">
          <SidebarGroupLabel className="h-7 px-2 text-xs font-medium text-muted-foreground">
            {group.group}
          </SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.href)
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={active}
                    tooltip={item.title}
                    className="h-8 gap-2.5 px-2 text-[13.5px] text-sidebar-foreground/80 data-[active=true]:text-sidebar-foreground [&>svg]:text-muted-foreground data-[active=true]:[&>svg]:text-primary"
                  >
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => isMobile && setOpenMobile(false)}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  )
}
