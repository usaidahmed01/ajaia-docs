import { ROLES } from "@/lib/roles";

const COLORS = {
  viewer: "bg-slate-200 text-slate-800",
  suggester: "bg-emerald-100 text-emerald-900",
  editor: "bg-accent-soft text-[#062e6f]",
};

/** Shows a role ("Editor"), or with `asMode` what it means here ("Editing"). */
export default function RoleBadge({ role, asMode }) {
  const { icon: Icon, label, mode } = ROLES[role];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${COLORS[role]}`}
    >
      <Icon size={14} /> {asMode ? mode : label}
    </span>
  );
}
