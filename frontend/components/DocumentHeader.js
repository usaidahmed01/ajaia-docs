"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import UserMenu from "@/components/UserMenu";

/**
 * The bar at the top of every document page. `canLeave` runs before leaving
 * and can stop it, so unsaved work is not lost.
 */
export default function DocumentHeader({
  title,
  status,
  actions,
  toolbar,
  canLeave,
  backTo = "/documents",
  backLabel = "Back to documents",
}) {
  const router = useRouter();

  async function goBack(event) {
    if (!canLeave) return;
    event.preventDefault();
    if (await canLeave()) router.push(backTo);
  }

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface">
      <div className="flex h-16 items-center gap-2 px-3">
        <Link
          href={backTo}
          onClick={goBack}
          className="icon-button"
          aria-label={backLabel}
          title={backLabel}
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0 max-w-xl flex-1">{title}</div>
        {status}
        <div className="ml-auto flex items-center gap-2">
          {actions}
          <UserMenu beforeSignOut={canLeave} />
        </div>
      </div>
      {toolbar && (
        <div className="flex min-h-12 justify-center border-t border-line">
          {toolbar}
        </div>
      )}
    </header>
  );
}
