const COLORS = ["#2743d2", "#0b6e5f", "#a33b12", "#7a2f8f"];

export default function Avatar({ name, size = "size-8 text-xs" }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: COLORS[sum % COLORS.length] }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${size}`}
    >
      {initials}
    </span>
  );
}
