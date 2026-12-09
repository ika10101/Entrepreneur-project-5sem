
"use client";

import { useState } from "react";
import Image from "next/image";

const photos = Array.from({ length: 16 }, (_, index) => ({
  src: `/gallery/photo-${String(index + 1).padStart(2, "0")}.png`,
  alt: `Nrithya Dhama gallery photograph ${index + 1}`,
}));

const videos = [
  {
    id: "_GmR-b8IeZM",
    title: "Irakkam Var Amal",
    subtitle: "Mohiniyattam by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "hf8M9pVJy8c",
    title: "Kahe Ched Ched Mohe",
    subtitle: "Mohiniyattam by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "NAr5176OOaQ",
    title: "Om Namo Narayanaya",
    subtitle: "Mohiniyattam by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "r--nb5Vz3Rk",
    title: "Thumaka Chalata Rama Chandra",
    subtitle: "Mohiniyattam by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "AcwABBPv_0I",
    title: "Ashtapadi",
    subtitle: "Mohiniyattam by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "Bwh6XKuVzf0",
    title: "Mohiniyattam Performance",
    subtitle: "A performance by Dr Rekha Raju",
    category: "Mohiniyattam",
  },
  {
    id: "1KwI7Ten_18",
    title: "Bharatanatyam Performance",
    subtitle: "Performed by the students of Nrithya Dhama",
    category: "Bharatanatyam",
  },
];

export default function GalleryPage() {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);

  const closePhoto = () => setSelectedPhoto(null);

  return (
    <main className="min-h-screen bg-[#F7F2E9] text-[#302321]">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#571C2B] px-6 py-24 text-center text-[#F7F2E9] md:py-32">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full border border-[#D6B46A]" />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full border border-[#D6B46A]" />
        </div>

        <div className="relative mx-auto max-w-4xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.4em] text-[#D6B46A]">
            Nrithya Dhama · Temple of Fine Arts
          </p>

          <h1 className="font-serif text-5xl leading-tight md:text-7xl">
            Moments in Motion
          </h1>

          <div className="mx-auto my-7 h-px w-24 bg-[#D6B46A]" />

          <p className="mx-auto max-w-2xl text-base leading-8 text-[#F1E4D2] md:text-lg">
            A celebration of movement, devotion, discipline and artistic
            expression. Explore the beautiful moments that bring our
            dance tradition to life.
          </p>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-5xl px-6 py-16 text-center md:py-20">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[#A47B3C]">
          Our Journey
        </p>

        <h2 className="font-serif text-3xl text-[#571C2B] md:text-4xl">
          Preserving Tradition, Creating Memories
        </h2>

        <p className="mx-auto mt-6 max-w-3xl text-sm leading-8 text-[#6E5A50] md:text-base">
          Every performance tells a story. Every rehearsal builds
          dedication. Every student carries forward a beautiful cultural
          legacy. This gallery captures glimpses of the artistic journey
          at Nrithya Dhama.
        </p>
      </section>

      {/* PHOTO GALLERY - FULL IMAGE VISIBLE */}
      <section className="bg-[#EFE6D8] px-5 py-16 md:px-10 md:py-20">
        <div className="mx-auto max-w-7xl">

          <div className="mb-10 text-center">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[#A47B3C]">
              Through Our Lens
            </p>

            <h2 className="font-serif text-3xl text-[#571C2B] md:text-4xl">
              Photo Gallery
            </h2>

            <p className="mt-3 text-sm text-[#806D60]">
              Glimpses of performances, celebrations and cherished moments.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo, index) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => setSelectedPhoto(index)}
                aria-label={`View gallery photograph ${index + 1}`}
                className="group relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-[#E5D9C8] p-2 shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#A47B3C]"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-contain p-2 transition duration-500 group-hover:scale-[1.02]"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO LIGHTBOX */}
      {selectedPhoto !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          onClick={closePhoto}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged gallery photograph"
        >
          <button
            type="button"
            onClick={closePhoto}
            className="absolute right-5 top-5 z-10 text-4xl text-white hover:text-[#D6B46A]"
            aria-label="Close photograph"
          >
            &times;
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedPhoto(
                (selectedPhoto - 1 + photos.length) % photos.length
              );
            }}
            className="absolute left-3 z-10 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 md:left-8"
            aria-label="Previous photograph"
          >
            ‹
          </button>

          <div
            className="relative h-[80vh] w-full max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={photos[selectedPhoto].src}
              alt={photos[selectedPhoto].alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedPhoto((selectedPhoto + 1) % photos.length);
            }}
            className="absolute right-3 z-10 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 md:right-8"
            aria-label="Next photograph"
          >
            ›
          </button>

          <p className="absolute bottom-5 text-sm tracking-widest text-white/80">
            {selectedPhoto + 1} / {photos.length}
          </p>
        </div>
      )}

      {/* VIDEO GALLERY */}
      <section className="bg-[#571C2B] px-5 py-20 text-[#F7F2E9] md:px-10">
        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[#D6B46A]">
              Experience the Art
            </p>

            <h2 className="font-serif text-3xl md:text-4xl">
              Performances & Videos
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#E5D4C6]">
              Discover the beauty of Bharatanatyam and Mohiniyattam
              through performances by Dr Rekha Raju and the students
              of Nrithya Dhama.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <article
                key={video.id}
                className="overflow-hidden border border-[#A47B3C]/40 bg-[#421521] shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
              >
                <div className="relative aspect-video bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${video.id}`}
                    title={video.title}
                    className="absolute inset-0 h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>

                <div className="p-5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#D6B46A]">
                    {video.category}
                  </p>

                  <h3 className="font-serif text-xl text-[#F7F2E9]">
                    {video.title}
                  </h3>

                  <p className="mt-2 text-sm text-[#D5C2B5]">
                    {video.subtitle}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING SECTION */}
      <section className="px-6 py-20 text-center">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-[#A47B3C]">
          The Art Lives On
        </p>

        <h2 className="font-serif text-3xl leading-snug text-[#571C2B] md:text-5xl">
          Where Tradition Meets Expression
        </h2>

        <div className="mx-auto my-7 h-px w-20 bg-[#A47B3C]" />

        <p className="mx-auto max-w-2xl text-sm leading-8 text-[#6E5A50] md:text-base">
          At Nrithya Dhama, dance is more than movement. It is a journey
          of learning, expression and connection with our rich cultural
          heritage.
        </p>

        <a
          href="/contact"
          className="mt-8 inline-block border border-[#571C2B] bg-[#571C2B] px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:border-[#A47B3C] hover:bg-[#A47B3C]"
        >
          Get in Touch
        </a>
      </section>

    </main>
  );
}
