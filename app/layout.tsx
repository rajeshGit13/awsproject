import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daymark - Your daily focus",
  description: "A simple, thoughtful place to plan your day.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
