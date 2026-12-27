/** Our own document mark: a page with a check, for "approved changes". */
export default function DocumentIcon({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#0b57d0"
        d="M6 1.5h8.5L20 7v14a1.5 1.5 0 0 1-1.5 1.5h-12.5A1.5 1.5 0 0 1 4.5 21V3A1.5 1.5 0 0 1 6 1.5Z"
      />
      <path fill="#a8c7fa" d="M14.5 1.5 20 7h-4a1.5 1.5 0 0 1-1.5-1.5Z" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m8.5 14.5 2.5 2.5 4.8-5"
      />
    </svg>
  );
}
