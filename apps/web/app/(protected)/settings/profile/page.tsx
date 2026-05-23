"use client";

import { useState } from "react";
import { useSession, authClient } from "@/lib/auth-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Avatar, AvatarFallback, AvatarImage } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Pencil, X, Check } from "lucide-react";

export default function ProfilePage() {
  const { data: session, isPending } = useSession();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isPending) {
    return <div>Loading...</div>;
  }

  const user = session?.user;

  function startEditing() {
    setName(user?.name ?? "");
    setError(null);
    setEditing(true);
  }

  async function saveChanges() {
    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }
    setSaving(true);
    setError(null);
    const { error: err } = await authClient.updateUser({ name: name.trim() });
    setSaving(false);
    if (err) {
      setError(err.message ?? "Failed to update profile.");
    } else {
      setEditing(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 space-y-4 sm:px-4 md:px-8">
      <div>
        <h3 className="text-lg font-medium">Profile</h3>
        <p className="text-sm text-muted-foreground">Manage your personal details.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Information</CardTitle>
          <CardDescription>Personal details associated with your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user?.image || ""} alt={user?.name || "Avatar"} />
              <AvatarFallback className="text-2xl">{user?.name?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              {editing ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="max-w-sm"
                    disabled={saving}
                  />
                  <Button size="icon" variant="ghost" onClick={saveChanges} disabled={saving}>
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setEditing(false)}
                    disabled={saving}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-sm">{user?.name || "No name provided"}</p>
                  <Button size="icon" variant="ghost" onClick={startEditing} className="h-6 w-6">
                    <Pencil className="size-3" />
                  </Button>
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <p className="text-sm">{user?.email}</p>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <p className="text-sm capitalize">
                  {user?.emailVerified ? "Verified" : "Unverified"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
