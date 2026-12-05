"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function WorkspaceNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return <nav aria-label="Workspace" className="workspace-nav">
    {links.map((link, index) => (
      <Link href={link.href} key={link.href} className="workspace-nav-link"
        aria-current={(index === 0 ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`)) ? "page" : undefined}>{link.label}</Link>
    ))}
  </nav>;
}
