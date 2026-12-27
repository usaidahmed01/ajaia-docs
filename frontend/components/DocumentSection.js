import Link from "next/link";
import { ExternalLink, MoreVertical, PencilLine, Trash2 } from "lucide-react";
import { formatTime } from "@/lib/format";
import DocumentIcon from "@/components/DocumentIcon";
import Menu from "@/components/Menu";
import RoleBadge from "@/components/RoleBadge";

/** One titled list of documents: "My documents" or "Shared with me". */
export default function DocumentSection({
  title,
  documents,
  emptyText,
  onRename,
  onDelete,
}) {
  return (
    <section aria-label={title}>
      <div className="flex items-center pr-1 pb-2 pl-3 text-sm font-medium">
        <h2 className="flex-1 text-base">{title}</h2>
        {documents.length > 0 && (
          <>
            <span className="w-40 text-muted max-md:hidden">Owner</span>
            <span className="w-36 text-muted max-sm:hidden">Last changed</span>
            <span className="w-10" />
          </>
        )}
      </div>

      {documents.length === 0 ? (
        <p className="rounded-lg border border-line px-5 py-8 text-center text-sm text-muted">
          {emptyText}
        </p>
      ) : (
        <ul>
          {documents.map((item) => (
            <Row
              key={item.id}
              item={item}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ item, onRename, onDelete }) {
  const url = `/documents/${item.id}`;
  const isOwner = item.role === "owner";
  const actions = [
    {
      label: "Open in new tab",
      icon: ExternalLink,
      onSelect: () => window.open(url, "_blank", "noopener"),
    },
  ];
  if (isOwner || item.role === "editor") {
    actions.push({
      label: "Rename",
      icon: PencilLine,
      onSelect: () => onRename(item),
    });
  }
  if (isOwner) {
    actions.push({
      label: "Delete",
      icon: Trash2,
      danger: true,
      separator: true,
      onSelect: () => onDelete(item),
    });
  }

  return (
    <li className="flex items-center rounded-full pr-1 hover:bg-accent-soft/60">
      <Link
        href={url}
        className="flex min-w-0 flex-1 items-center rounded-full py-2.5 pl-3 text-sm"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3 pr-3">
          <DocumentIcon size={24} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{item.title}</span>
            {!isOwner && (
              <span className="block truncate text-xs text-muted md:hidden">
                {item.owner.name}
              </span>
            )}
          </span>
          {!isOwner && <RoleBadge role={item.role} />}
          {item.pending_suggestions > 0 && (
            <span className="shrink-0 rounded-full bg-amber-200 px-2.5 py-1 text-xs font-medium text-amber-950">
              {item.pending_suggestions} to review
            </span>
          )}
        </span>
        <span className="w-40 truncate pr-3 text-muted max-md:hidden">
          {isOwner ? "me" : item.owner.name}
        </span>
        <span className="w-36 text-muted max-sm:hidden">
          {formatTime(item.updated_at)}
        </span>
      </Link>
      <Menu
        label={`More actions for ${item.title}`}
        title="More actions"
        align="end"
        items={actions}
        className="icon-button"
      >
        <MoreVertical size={18} />
      </Menu>
    </li>
  );
}
