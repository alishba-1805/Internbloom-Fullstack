"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import type { NavLink } from "@/types";

export default function Navbar({ links, showRegister }: { links: NavLink[]; showRegister: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  function closeMenu() {
    setIsOpen(false);
  }

  function isActive(href: string) {
    return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  }

  return (
    <header className="site-header">
      <nav aria-label="Main" className="container-page" onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          closeMenu();
          menuButton.current?.focus();
        }
      }}>
        <div className="flex h-[4.25rem] items-center justify-between gap-4">
          <Link href="/" onClick={closeMenu} className="site-brand">
            <Image src="/icon.svg" alt="" width={34} height={34} loading="eager" />
            InternBloom
          </Link>

          <button ref={menuButton} type="button" onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen} aria-controls="nav-links"
            className="btn btn-secondary !px-4 md:hidden">
            {isOpen ? "Close" : "Menu"}
          </button>

          <ul className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="site-nav-link" aria-current={isActive(link.href) ? "page" : undefined}>
                  {link.label}
                </Link>
              </li>
            ))}
            {showRegister && <li className="ml-2">
              <Link href="/register" className="btn btn-primary !min-h-9 !px-4">Create account</Link>
            </li>}
          </ul>
        </div>

        <ul id="nav-links" hidden={!isOpen} className="site-mobile-links space-y-1 pb-4 md:hidden">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={closeMenu} className="site-nav-link"
                aria-current={isActive(link.href) ? "page" : undefined}>
                {link.label}
              </Link>
            </li>
          ))}
          {showRegister && <li><Link href="/register" onClick={closeMenu} className="btn btn-primary mt-2 w-full">Create account</Link></li>}
        </ul>
      </nav>
    </header>
  );
}
