import { Geist, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const uiFont = Geist({ variable: "--font-ui", subsets: ["latin"] });
const documentFont = Source_Serif_4({
  variable: "--font-document",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata = {
  title: "Ajaia Docs",
  description: "Write and share documents with your team.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${uiFont.variable} ${documentFont.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
