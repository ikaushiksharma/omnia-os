import { SidebarProvider, SidebarTrigger } from '@repo/ui/components/sidebar'
import { ModeToggle } from '../mode-toggle'
import { TimezoneSync } from '../providers/timezone-sync'
import { InvitationsInbox } from './invitations-inbox'
import { SearchDialog } from './search-dialog'
import { AppSidebar } from './sidebar'
import { UserNav } from './user-nav'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <TimezoneSync />
      <AppSidebar />
      <main className="w-full">
        <header className="sticky border-b border-glass-border top-0 z-10 w-full backdrop-blur-sm">
          <div className="mx-4 sm:mx-8 flex h-14 items-center">
            <div className="flex items-center space-x-4 lg:space-x-0">
              <SidebarTrigger />
            </div>
            <div className="flex flex-1 gap-2 items-center justify-end">
              <SearchDialog />
              <ModeToggle />
              <InvitationsInbox />
              <UserNav />
            </div>
          </div>
        </header>
        <div className="h-[calc(100dvh-56px)] overflow-auto">{children}</div>
      </main>
    </SidebarProvider>
  )
}
