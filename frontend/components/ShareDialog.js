"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import Notice from "@/components/Notice";

const ROLE_OPTIONS = [
  { value: "viewer", label: "Can view" },
  { value: "suggester", label: "Can suggest" },
  { value: "editor", label: "Can edit" },
];

export default function ShareDialog({ document, onClose }) {
  const path = `/documents/${document.id}/shares`;
  const [shares, setShares] = useState(null);
  const [people, setPeople] = useState([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api(path)
      .then(setShares)
      .catch((failure) => setError(failure.message));
    // Only used for suggestions, so the dialog still works without it.
    api("/auth/demo-users")
      .then(setPeople)
      .catch(() => {});
  }, [path]);

  /** Run one change, then show the list as the server now has it. */
  async function update(change) {
    setBusy(true);
    setError(null);
    try {
      await change();
      setShares(await api(path));
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const setAccess = (personEmail, newRole) =>
    update(() =>
      api(path, { method: "POST", json: { email: personEmail, role: newRole } }),
    );

  async function addPerson(event) {
    event.preventDefault();
    if (await setAccess(email, role)) setEmail("");
  }

  const taken = new Set([
    document.owner.id,
    ...(shares ?? []).map((share) => share.user.id),
  ]);
  const suggestions = people.filter((person) => !taken.has(person.id));

  return (
    <Dialog title="Share this document" onClose={onClose}>
      <form onSubmit={addPerson} className="mt-4 flex flex-wrap gap-2">
        <input
          type="email"
          required
          data-autofocus
          aria-label="Email address"
          placeholder="Email address"
          list="people-to-share-with"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-10 min-w-0 flex-1 basis-44 rounded-lg border border-line px-3 text-sm"
        />
        <datalist id="people-to-share-with">
          {suggestions.map((person) => (
            <option key={person.id} value={person.email}>
              {person.name}
            </option>
          ))}
        </datalist>
        <RoleSelect label="Role for the new person" value={role} onChange={setRole} />
        <button className="button button-primary" disabled={busy}>
          Share
        </button>
      </form>

      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}

      <h3 className="mt-6 text-sm font-semibold text-muted">
        People with access
      </h3>
      <ul className="mt-2 divide-y divide-line">
        <Person user={document.owner}>
          <span className="text-sm text-muted">Owner</span>
        </Person>
        {shares?.map((share) => (
          <Person key={share.user.id} user={share.user}>
            <RoleSelect
              label={`Role for ${share.user.name}`}
              value={share.role}
              disabled={busy}
              onChange={(newRole) => setAccess(share.user.email, newRole)}
            />
            <button
              className="icon-button"
              aria-label={`Remove ${share.user.name}`}
              title="Remove access"
              disabled={busy}
              onClick={() =>
                update(() =>
                  api(`${path}/${share.user.id}`, { method: "DELETE" }),
                )
              }
            >
              <X size={18} />
            </button>
          </Person>
        ))}
      </ul>
      {!shares && !error && (
        <p role="status" className="py-3 text-sm text-muted">
          Loading people...
        </p>
      )}
    </Dialog>
  );
}

function Person({ user, children }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <Avatar name={user.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{user.name}</span>
        <span className="block truncate text-xs text-muted">{user.email}</span>
      </span>
      {children}
    </li>
  );
}

function RoleSelect({ label, value, onChange, disabled }) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 rounded-lg border border-line bg-surface px-2 text-sm"
    >
      {ROLE_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
