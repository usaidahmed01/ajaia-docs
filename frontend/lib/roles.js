import { Eye, MessageSquareDiff, PencilLine } from "lucide-react";

/** The roles an owner can give, with the words used across the app. */
export const ROLES = {
  viewer: {
    label: "Viewer",
    description: "Can read only",
    mode: "Viewing",
    icon: Eye,
  },
  suggester: {
    label: "Suggester",
    description: "Can propose changes for approval",
    mode: "Suggesting",
    icon: MessageSquareDiff,
  },
  editor: {
    label: "Editor",
    description: "Can change the document",
    mode: "Editing",
    icon: PencilLine,
  },
};
