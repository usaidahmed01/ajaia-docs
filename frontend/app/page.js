"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText } from "lucide-react";
import { api } from "@/lib/api";
import Avatar from "@/components/Avatar";
import Notice from "@/components/Notice";

export default function SignInPage() {
  const router = useRouter();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [signingIn, setSigningIn] = useState(null);

  useEffect(() => {
    api("/auth/demo-users")
      .then(setUsers)
      .catch((failure) => setError(failure.message));
  }, []);

  async function signIn(user) {
    setSigningIn(user.id);
    setError(null);
    try {
      await api("/auth/login", { method: "POST", json: { email: user.email } });
      router.push("/documents");
    } catch (failure) {
      setError(failure.message);
      setSigningIn(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
      <FileText className="text-accent" size={36} strokeWidth={1.75} />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Ajaia Docs</h1>
      <p className="mt-2 text-muted">
        Pick a person to sign in. To try sharing, open a private window and sign
        in as someone else.
      </p>

      <div className="mt-8 space-y-3">
        {error && (
          <Notice
            action={users ? null : "Reload"}
            onAction={() => window.location.reload()}
          >
            {error}
          </Notice>
        )}

        {!users && !error && (
          <p role="status" className="text-muted">
            Loading demo users...
          </p>
        )}

        {users?.map((user) => (
          <button
            key={user.id}
            onClick={() => signIn(user)}
            disabled={signingIn !== null}
            className="group flex w-full items-center gap-4 rounded-xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent disabled:opacity-60"
          >
            <Avatar name={user.name} size="size-10 text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{user.name}</span>
              <span className="block truncate text-sm text-muted">
                {signingIn === user.id ? "Signing in..." : user.email}
              </span>
            </span>
            <ArrowRight
              size={18}
              className="text-muted transition-colors group-hover:text-accent"
            />
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted">
        This is a public demo. Anyone can open these accounts, so please do not
        add private information.
      </p>
    </main>
  );
}
