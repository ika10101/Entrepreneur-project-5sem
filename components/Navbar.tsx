
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navItems = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Programmes", href: "/programmes" },
  { name: "Gallery", href: "/gallery" },
  { name: "Admissions", href: "/admissions" },
  { name: "Contact", href: "/contact" },
  { name: "Student Portal", href: "/student-portal" },
  { name: "Staff Access", href: "/admin/login", section: "/admin" },
];

// A link is highlighted on its own page and, if it has a section, anywhere inside it.
function isActive(pathname: string, item: { href: string; section?: string }) {
  if (pathname === item.href) return true;
  const prefix = item.section ?? item.href;
  return prefix !== "/" && pathname.startsWith(prefix);
}

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#B28A45]/50 bg-[#571C2B] shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">

        <Link
          href="/"
          className="flex items-center gap-3"
          onClick={() => setMenuOpen(false)}
        >
          <Image
            src="/gallery/logo.jpg"
            alt="Nrithya Dhama Logo"
            width={76}
            height={76}
            priority
            className="h-[64px] w-[64px] rounded-full bg-white object-contain p-1"
          />

          <div>
            <h1 className="font-serif text-2xl font-bold tracking-wide text-[#F4EBDD] md:text-3xl">
              Nrithya Dhama
            </h1>
            <p className="text-[10px] tracking-[0.22em] text-[#D6B46A] md:text-xs">
              TEMPLE OF FINE ARTS
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => {
            const active = isActive(pathname, item);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`border-b-2 pb-2 text-sm transition-colors ${
                  active
                    ? "border-[#D6B46A] text-[#D6B46A]"
                    : "border-transparent text-[#F4EBDD] hover:border-[#D6B46A] hover:text-[#D6B46A]"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="text-3xl text-[#F4EBDD] lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "×" : "☰"}
        </button>
      </div>

      {menuOpen && (
        <nav className="border-t border-[#B28A45]/40 bg-[#571C2B] px-6 py-4 lg:hidden">
          <div className="flex flex-col gap-4">
            {navItems.map((item) => {
              const active = isActive(pathname, item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`text-sm ${
                    active
                      ? "font-semibold text-[#D6B46A]"
                      : "text-[#F4EBDD] hover:text-[#D6B46A]"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
