"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Notice from "@/components/Notice";

const UserContext = createContext(null);

export const useUser = () => useContext(UserContext);

/** Loads the signed-in user, or sends visitors to the sign-in page. */
export default function SessionProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((failure) => {
        if (failure.status === 401) router.replace("/");
        else setError(failure.message);
      });
  }, [router]);

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <Notice action="Reload" onAction={() => window.location.reload()}>
          {error}
        </Notice>
      </main>
    );
  }
  if (!user) {
    return (
      <p role="status" className="p-10 text-center text-muted">
        Loading...
      </p>
    );
  }
  return <UserContext value={user}>{children}</UserContext>;
}
