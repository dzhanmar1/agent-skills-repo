import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent Workspace",
  description: "Convenient Notion-like notes for AI skills",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Agent Workspace</h1>
            <a href="/note/new" className="btn">+ New Note</a>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
