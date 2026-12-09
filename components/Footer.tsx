
import Image from "next/image";
import Link from "next/link";

const quickLinks = [
  ["Home", "/"],
  ["About", "/about"],
  ["Programmes", "/programmes"],
  ["Gallery", "/gallery"],
  ["Admissions", "/admissions"],
  ["Contact", "/contact"],
];

export default function Footer() {
  return (
    <footer className="bg-[#292321] text-[#f4ebdd]">

      {/* Gold divider */}
      <div className="h-1 bg-gradient-to-r from-[#571c2b] via-[#d6b46a] to-[#571c2b]" />

      <div className="mx-auto max-w-7xl px-6 py-12 md:px-10">

        <div className="grid gap-10 md:grid-cols-3">

          {/* Academy Identity */}
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/gallery/logo.jpg"
                alt="Nrithya Dhama logo"
                width={64}
                height={64}
                className="h-14 w-14 rounded-full object-contain"
              />

              <div>
                <h2 className="serif text-2xl font-bold text-[#d6b46a]">
                  Nrithya Dhama
                </h2>
                <p className="text-[9px] tracking-[0.2em] text-[#d8b77b]">
                  TEMPLE OF FINE ARTS
                </p>
              </div>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-[#d7c9b8]">
              A space dedicated to the learning, practice and celebration
              of Indian classical dance and artistic expression.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="serif mb-5 text-xl text-[#d6b46a]">
              Explore
            </h3>

            <div className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm text-[#e9dfd2]">
              {quickLinks.map(([name, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="transition-colors hover:text-[#d6b46a]"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="serif mb-5 text-xl text-[#d6b46a]">
              Get in Touch
            </h3>

            <div className="space-y-4 text-sm leading-6 text-[#d7c9b8]">

              <p>
                <span className="text-[#d6b46a]">Address</span>
                <br />
                4th B Main Road, near Maple Suites Service Apartments,
                HBR Layout 4th Block, Bengaluru, Karnataka 560043
              </p>

              <p>
                <span className="text-[#d6b46a]">Phone</span>
                <br />
                <a href="tel:+919741382911" className="hover:text-white">
                  +91 97413 82911
                </a>
              </p>

              <p>
                <span className="text-[#d6b46a]">Email</span>
                <br />
                <a
                  href="mailto:nrithyadhama1010@gmail.com"
                  className="break-all hover:text-white"
                >
                  nrithyadhama1010@gmail.com
                </a>
              </p>

            </div>
          </div>

        </div>

        {/* Social Links */}
        <div className="mt-10 border-t border-[#d6b46a]/25 pt-7 text-center">

          <p className="mb-4 text-xs tracking-[0.2em] text-[#d6b46a]">
            CONNECT WITH US
          </p>

          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <a
              href="https://www.instagram.com/nrithyadhama_templeof_finearts/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#d6b46a]"
            >
              Instagram
            </a>

            <a
              href="https://www.facebook.com/Nrithyadhama/about/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#d6b46a]"
            >
              Facebook
            </a>

            <a
              href="https://www.youtube.com/@rekharaju4091"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#d6b46a]"
            >
              YouTube
            </a>
          </div>

        </div>

        {/* Copyright and discreet admin access */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#d6b46a]/15 pt-6 text-xs text-[#bfb2a4] md:flex-row">

          <p>
            © 2026 Nrithya Dhama Temple of Fine Arts. All rights reserved.
          </p>

          <Link
            href="/admin/login"
            className="text-[#8f8277] transition-colors hover:text-[#d6b46a]"
          >
            Staff Access
          </Link>

        </div>

      </div>
    </footer>
  );
}
