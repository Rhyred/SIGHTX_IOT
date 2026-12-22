import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Glasses — See the world. Feel what's near.",
  description:
    "Everyday eyewear with built-in awareness: it senses what's ahead, responds to touch, and talks back through vibration and sound.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
