"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Check, X } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { invitationsApi, ApiError } from "@repo/api-client";
import type { InvitationResponse } from "@repo/api-client";

export function InvitationsInbox() {
  const queryClient = useQueryClient();

  const { data: invitations = [] } = useQuery({
    queryKey: ["invitations", "pending"],
    queryFn: invitationsApi.getPending,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const acceptMutation = useMutation({
    mutationFn: (id: string) => invitationsApi.accept(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<InvitationResponse[]>(["invitations", "pending"], (prev = []) =>
        prev.filter((inv) => inv.id !== id),
      );
      queryClient.invalidateQueries({ queryKey: ["watchlist", "shared"] });
      toast.success("Invitation accepted!");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to accept invitation");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => invitationsApi.reject(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<InvitationResponse[]>(["invitations", "pending"], (prev = []) =>
        prev.filter((inv) => inv.id !== id),
      );
      toast.success("Invitation declined.");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to decline invitation");
    },
  });

  const pendingCount = invitations.length;
  const isBusy = acceptMutation.isPending || rejectMutation.isPending;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {pendingCount > 9 ? "9+" : pendingCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80 p-0"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Watchlist Invitations</span>
          {pendingCount > 0 && (
            <span className="text-xs text-muted-foreground">{pendingCount} pending</span>
          )}
        </div>

        {pendingCount === 0 ? (
          <div className="px-3 py-6 text-center text-sm text-muted-foreground">
            No pending invitations
          </div>
        ) : (
          <div className="max-h-72 divide-y overflow-y-auto">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex flex-col gap-1.5 px-3 py-3">
                <p className="text-sm leading-snug">
                  <span className="font-medium">{inv.sender.name}</span>
                  {" invited you to view "}
                  <span className="font-medium">&ldquo;{inv.watchlist.name}&rdquo;</span>
                </p>
                <p className="text-xs text-muted-foreground">{inv.sender.email}</p>
                <div className="mt-1 flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 flex-1 gap-1 text-xs"
                    disabled={isBusy}
                    onClick={() => acceptMutation.mutate(inv.id)}
                  >
                    <Check className="h-3 w-3" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 flex-1 gap-1 text-xs"
                    disabled={isBusy}
                    onClick={() => rejectMutation.mutate(inv.id)}
                  >
                    <X className="h-3 w-3" />
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
