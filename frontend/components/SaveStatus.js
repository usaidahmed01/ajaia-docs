import { AlertTriangle, CloudCheck, CloudOff, RefreshCw } from "lucide-react";

const VIEWS = {
  saved: { icon: CloudCheck, text: "Saved" },
  saving: { icon: RefreshCw, text: "Saving...", spin: true },
  error: { icon: CloudOff, text: "Not saved", alert: true },
  conflict: { icon: AlertTriangle, text: "Not saved", alert: true },
};

export default function SaveStatus({ status }) {
  const { icon: Icon, text, spin, alert } = VIEWS[status];
  return (
    <span
      role="status"
      className={`flex shrink-0 items-center gap-1.5 text-sm ${
        alert ? "font-medium text-red-700" : "text-muted"
      }`}
    >
      <Icon size={18} className={spin ? "animate-spin" : ""} />
      <span className={alert ? "" : "max-sm:sr-only"}>{text}</span>
    </span>
  );
}
