import { Eye, MessageSquareDiff, PencilLine } from "lucide-react";

const ROLES = {
  viewer: { icon: Eye, text: "Can view" },
  suggester: { icon: MessageSquareDiff, text: "Can suggest" },
  editor: { icon: PencilLine, text: "Can edit" },
};

export default function RoleBadge({ role }) {
  const { icon: Icon, text } = ROLES[role];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium whitespace-nowrap text-accent-strong">
      <Icon size={13} /> {text}
    </span>
  );
}
