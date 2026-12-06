import Image from "next/image";
import Link from "next/link";
import type { NavLink } from "@/types";

const legal = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/cookies", label: "Cookie Policy" },
];

export default function Footer({ links }: { links: NavLink[] }) {
  const quickLinks = [...links, { href: "/contact", label: "Contact" }, { href: "/workspace", label: "My Workspace" }];
  return (
    <footer className="site-footer mt-auto text-ink">
      <div className="container-page footer-grid">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight hover:text-leaf">
            <Image src="/icon.svg" alt="" width={30} height={30} />InternBloom
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6">Connecting ambitious students with meaningful internship opportunities.</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-muted">An independent student academic project. FAST-NUCES does not operate this recruitment service.</p>
        </div>
        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact">Project contact</h2>
          <address className="space-y-2 text-sm not-italic text-muted">
            <p>FAST-NUCES, A.K. Brohi Road, H-11/4, Islamabad, Pakistan.</p>
            <p><a href="tel:+923295033541">03295033541</a></p>
            <p><a href="mailto:i242036@isb.nu.edu.pk">i242036@isb.nu.edu.pk</a></p>
          </address>
        </section>
        <nav aria-label="Quick links">
          <h2>Quick links</h2>
          <ul className="text-sm">{quickLinks.map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Legal">
          <h2>Legal</h2>
          <ul className="text-sm">{legal.map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-sm text-muted">Copyright © 2026 InternBloom. All rights reserved. · CS4032 Group 41</p>
      </div>
    </footer>
  );
}
