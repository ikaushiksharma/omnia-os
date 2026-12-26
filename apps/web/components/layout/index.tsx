import { SidebarInset, SidebarProvider, SidebarTrigger } from '@repo/ui/components/sidebar'
import { FocusProvider } from '../productivity/focus/focus-provider'
import { MiniTimer } from '../productivity/focus/mini-timer'
import { TimezoneSync } from '../providers/timezone-sync'
import { InvitationsInbox } from './invitations-inbox'
import { ScrollPanel } from './scroll-panel'
import { SearchDialog } from './search-dialog'
import { AppSidebar } from './sidebar'
import { UserNav } from './user-nav'

/**
 * App shell: the sidebar sits on the page background and the content floats beside it as
 * one inset panel. Only the panel body scrolls, so the header stays put without `sticky`.
 */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <FocusProvider>
      <SidebarProvider className="h-dvh overflow-hidden">
        <a href="#main-scroll" className="skip-link">
          Skip to content
        </a>
        <TimezoneSync />
        <AppSidebar />
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <header className="ui-workspace-enter flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-5">
            <SidebarTrigger className="size-8 text-muted-foreground" />
            <div className="mx-1 h-4 w-px bg-border" aria-hidden />
            <SearchDialog />
            <div className="ml-auto flex items-center gap-1">
              <MiniTimer />
              <InvitationsInbox />
              <UserNav />
            </div>
          </header>
          <ScrollPanel>{children}</ScrollPanel>
        </SidebarInset>
      </SidebarProvider>
    </FocusProvider>
  )
}
