"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import DocumentIcon from "@/components/DocumentIcon";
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
  backTo,
}) {
  const router = useRouter();
  const target = backTo ?? "/documents";
  const label = backTo ? "Back to the document" : "All documents";

  async function leave(event) {
    if (!canLeave) return;
    event.preventDefault();
    if (await canLeave()) router.push(target);
  }

  return (
    <header className="sticky top-0 z-10 bg-canvas pb-2">
      <div className="flex h-16 items-center gap-1 px-2 sm:px-4">
        <Link
          href={target}
          onClick={leave}
          className="icon-button"
          aria-label={label}
          title={label}
        >
          {backTo ? <ArrowLeft size={20} /> : <DocumentIcon size={32} />}
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {title}
          {status}
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {actions}
          <UserMenu beforeSignOut={canLeave} />
        </div>
      </div>
      {toolbar && (
        <div className="mx-2 flex h-11 items-center rounded-full bg-toolbar px-2 sm:mx-4">
          {toolbar}
        </div>
      )}
    </header>
  );
}
