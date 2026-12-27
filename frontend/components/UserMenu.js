"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { api } from "@/lib/api";
import Avatar from "@/components/Avatar";
import { useUser } from "@/components/SessionProvider";

export default function UserMenu({ beforeSignOut }) {
  const user = useUser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      if (beforeSignOut && !(await beforeSignOut())) return;
      await api("/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      window.alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="max-sm:hidden">
        <Avatar name={user.name} />
      </span>
      <span className="hidden text-sm font-medium md:inline">{user.name}</span>
      <button
        className="icon-button"
        onClick={signOut}
        disabled={busy}
        aria-label="Switch user"
        title="Switch user"
      >
        <LogOut size={18} />
      </button>
    </div>
  );
}
