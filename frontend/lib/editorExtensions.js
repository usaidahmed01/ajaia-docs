import StarterKit from "@tiptap/starter-kit";

/** The formatting we support. Keep in step with backend/app/content.py. */
export const documentExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: false,
    strike: false,
    trailingNode: false,
  }),
];
