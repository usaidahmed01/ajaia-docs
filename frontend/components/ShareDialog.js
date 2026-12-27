"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Link2 } from "lucide-react";
import { api } from "@/lib/api";
import { ROLES } from "@/lib/roles";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import Menu from "@/components/Menu";
import Notice from "@/components/Notice";

export default function ShareDialog({ document, onClose }) {
  const path = `/documents/${document.id}/shares`;
  const [shares, setShares] = useState(null);
  const [people, setPeople] = useState([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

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

  const removeAccess = (person) =>
    update(() => api(`${path}/${person.id}`, { method: "DELETE" }));

  async function addPerson(event) {
    event.preventDefault();
    if (await setAccess(email, role)) setEmail("");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setError("Could not copy the link. Copy it from the address bar.");
    }
  }

  const taken = new Set([
    document.owner.id,
    ...(shares ?? []).map((share) => share.user.id),
  ]);
  const typed = email.trim().toLowerCase();
  const matches = people.filter(
    (person) =>
      !taken.has(person.id) &&
      person.email !== typed &&
      `${person.name} ${person.email}`.toLowerCase().includes(typed),
  );

  return (
    <Dialog title={`Share "${document.title}"`} onClose={onClose} wide>
      <form onSubmit={addPerson} className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="email"
          required
          data-autofocus
          aria-label="Add a person by email"
          placeholder="Add a person by email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-12 min-w-0 flex-1 basis-56 rounded border border-[#747b86] px-3 text-sm"
        />
        <RoleMenu label="Role for the new person" role={role} onChange={setRole} />
        <button className="button button-primary" disabled={busy}>
          Share
        </button>
      </form>

      {shares && matches.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Suggested:</span>
          {matches.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setEmail(person.email)}
              className="flex items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1 text-sm hover:bg-hover"
            >
              <Avatar name={person.name} size="size-6 text-[10px]" />
              {person.name}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}

      <h3 className="mt-6 font-medium">People with access</h3>
      <ul className="-mx-6 mt-2">
        <Person user={document.owner}>
          <span className="px-3 text-sm text-muted">Owner</span>
        </Person>
        {shares?.map((share) => (
          <Person key={share.user.id} user={share.user}>
            <RoleMenu
              label={`Role for ${share.user.name}`}
              role={share.role}
              disabled={busy}
              onChange={(newRole) => setAccess(share.user.email, newRole)}
              onRemove={() => removeAccess(share.user)}
            />
          </Person>
        ))}
      </ul>
      {!shares && !error && (
        <p role="status" className="py-3 text-sm text-muted">
          Loading people...
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" className="button button-secondary" onClick={copyLink}>
          <Link2 size={18} /> {copied ? "Link copied" : "Copy link"}
        </button>
        <button type="button" className="button button-primary" onClick={onClose}>
          Done
        </button>
      </div>
      <p className="mt-3 text-xs text-muted">
        The link opens only for people with access.
      </p>
    </Dialog>
  );
}

function Person({ user, children }) {
  return (
    <li className="flex items-center gap-3 px-6 py-2 hover:bg-canvas">
      <Avatar name={user.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{user.name}</span>
        <span className="block truncate text-xs text-muted">{user.email}</span>
      </span>
      {children}
    </li>
  );
}

function RoleMenu({ label, role, onChange, onRemove, disabled }) {
  const items = Object.entries(ROLES).map(([value, info]) => ({
    label: info.label,
    description: info.description,
    selected: role === value,
    onSelect: () => value !== role && onChange(value),
  }));
  if (onRemove) {
    items.push({
      label: "Remove access",
      danger: true,
      separator: true,
      onSelect: onRemove,
    });
  }

  return (
    <Menu
      label={`${label}: ${ROLES[role].label}`}
      items={items}
      align="end"
      disabled={disabled}
      className="flex h-10 shrink-0 items-center gap-1 rounded px-3 text-sm font-medium hover:bg-hover disabled:opacity-50"
    >
      {ROLES[role].label} <ChevronDown size={16} />
    </Menu>
  );
}
