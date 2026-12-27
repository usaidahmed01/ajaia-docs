"use client";

import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { api } from "@/lib/api";
import Avatar from "@/components/Avatar";
import Menu from "@/components/Menu";
import { useUser } from "@/components/SessionProvider";

export default function UserMenu({ beforeSignOut }) {
  const user = useUser();
  const router = useRouter();

  async function signOut() {
    if (beforeSignOut && !(await beforeSignOut())) return;
    try {
      await api("/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      window.alert(error.message);
    }
  }

  return (
    <Menu
      label={`Account: ${user.name}`}
      title={user.name}
      align="end"
      className="shrink-0 rounded-full p-1 hover:bg-hover"
      header={
        <div className="mb-2 flex items-center gap-3 border-b border-line px-4 pt-2 pb-4">
          <Avatar name={user.name} size="size-10 text-sm" />
          <span className="min-w-0 text-sm">
            <span className="block truncate font-medium">{user.name}</span>
            <span className="block truncate text-muted">{user.email}</span>
          </span>
        </div>
      }
      items={[{ label: "Switch user", icon: ArrowLeftRight, onSelect: signOut }]}
    >
      <Avatar name={user.name} />
    </Menu>
  );
}
