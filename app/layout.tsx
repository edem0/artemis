import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Artemis — Financial Management",
  description: "A clear view of your business finances.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
