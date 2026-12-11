import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "amor fati — a living notebook",
  description: "A colorful public research diary for curious minds.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
