import { Geist } from "next/font/google";
import "./globals.css";

const uiFont = Geist({ variable: "--font-ui", subsets: ["latin"] });

export const metadata = {
  title: "Ajaia Docs",
  description: "Write and share documents with your team.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${uiFont.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
