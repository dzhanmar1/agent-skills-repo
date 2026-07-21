"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";

export default function Header() {
  const pathname = usePathname();
  const isNewSkillPage = pathname === "/skill/new";

  return (
    <header className="header">
      <Link href="/" className="header-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Zap className="logo-icon" size={24} color="var(--gold)" />
        <h1>AI Skills Base</h1>
      </Link>
      {!isNewSkillPage && (
        <Link href="/skill/new" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
          + New Skill
        </Link>
      )}
    </header>
  );
}
