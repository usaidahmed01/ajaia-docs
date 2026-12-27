import SessionProvider from "@/components/SessionProvider";

export default function DocumentsLayout({ children }) {
  return <SessionProvider>{children}</SessionProvider>;
}
