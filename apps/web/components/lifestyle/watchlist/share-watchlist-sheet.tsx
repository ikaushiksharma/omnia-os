"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Share2 } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@repo/ui/components/sheet";
import { watchlistApi, ApiError } from "@repo/api-client";

interface Props {
  watchlistId: string;
  watchlistName: string;
}

export function ShareWatchlistButton({ watchlistId, watchlistName }: Props) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");

  const shareMutation = useMutation({
    mutationFn: (value: string) => watchlistApi.shareWatchlist(watchlistId, value),
    onSuccess: () => {
      toast.success("Invitation sent!");
      setEmail("");
      setOpen(false);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to send invitation");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    shareMutation.mutate(trimmed);
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
        <Share2 className="h-3.5 w-3.5" />
        Share
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Share &ldquo;{watchlistName}&rdquo;</SheetTitle>
            <p className="text-sm text-muted-foreground">
              Enter the email address of the person you&apos;d like to invite. They will receive a
              notification and can accept or decline.
            </p>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 px-4">
            <Input
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              disabled={shareMutation.isPending}
            />
            <SheetFooter>
              <Button
                type="submit"
                disabled={!email.trim() || shareMutation.isPending}
                className="w-full"
              >
                {shareMutation.isPending ? "Sending…" : "Send Invitation"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
