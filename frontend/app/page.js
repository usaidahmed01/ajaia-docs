"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// Phase 0: proves the browser, Next.js, FastAPI and the database are connected.
export default function Home() {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    Promise.all([api("/health"), api("/auth/demo-users")])
      .then(([health, users]) => setState({ status: "ready", health, users }))
      .catch((error) => setState({ status: "error", message: error.message }));
  }, []);

  return (
    <main className="mx-auto max-w-md px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">Ajaia Docs</h1>
      <p className="mt-2 text-slate-600">Foundation check</p>

      {state.status === "loading" && <p className="mt-8">Connecting...</p>}

      {state.status === "error" && (
        <p role="alert" className="mt-8 rounded-lg bg-red-50 p-4 text-red-800">
          {state.message}
        </p>
      )}

      {state.status === "ready" && (
        <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
          <p className="font-medium text-emerald-700">
            Connected to {state.health.database}
          </p>
          <ul className="mt-4 space-y-2">
            {state.users.map((user) => (
              <li key={user.id}>
                {user.name}{" "}
                <span className="text-sm text-slate-500">{user.email}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
