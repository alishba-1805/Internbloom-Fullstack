import Image from "next/image";
import Link from "next/link";
import type { NavLink } from "@/types";

interface FooterProps {
  links: NavLink[];
}

export default function Footer({ links }: FooterProps) {
  return (
    <footer className="site-footer mt-auto text-ink">
      <div className="container-page grid gap-8 py-10 md:grid-cols-2">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight hover:text-leaf">
            <Image src="/icon.svg" alt="" width={28} height={28} />InternBloom
          </Link>
          <p className="mt-1 text-leaf">Your first step towards more.</p>
          <p className="mt-4 max-w-md text-sm leading-6 text-muted">
            A student project with fictional companies and internships.
            Applications are saved in your workspace and reviewed by demo employer accounts.
          </p>
        </div>

        <nav aria-label="Footer" className="md:justify-self-end">
          <ul className="flex flex-wrap gap-x-4 gap-y-2 lg:gap-x-6">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block py-2 text-sm hover:text-leaf hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li><Link href="/login?callbackUrl=%2Femployer" className="inline-block py-2 text-sm hover:text-leaf hover:underline">Employer workspace</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-sm text-muted">
          CS4032 Web Programming · Semester Project · Group 41
        </p>
      </div>
    </footer>
  );
}
