"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface Category {
  name: string;
  image: string;
}

interface Props {
  categories: Category[];
  votedCategories: string[];
  onSelect: (category: string) => void;
}

export default function CategorySlider({
  categories,
  votedCategories,
  onSelect,
}: Props) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;

    const scrollAmount = 380;

    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0F0E0B] text-[#F8F7F4]">

      {/* Gold Ambient Background */}
      <div className="absolute left-[-150px] top-[-150px] h-[320px] w-[320px] rounded-full bg-[#F5B731]/10 blur-3xl" />
      <div className="absolute bottom-[-150px] right-[-150px] h-[320px] w-[320px] rounded-full bg-[#E0A322]/10 blur-3xl" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />

      {/* Back Button */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => router.back()}
        className="fixed left-6 top-6 z-50 flex items-center gap-2 rounded-full border border-[#2B2821] bg-[#1A1814]/80 px-4 py-2 text-sm text-[#F8F7F4] backdrop-blur-xl transition hover:border-[#F5B731]/40 hover:bg-[#2B2821]"
      >
        <ArrowLeft size={16} />
        Back
      </motion.button>

      {/* Header */}
      <div className="relative z-10 px-4 pt-24 md:px-10">
        <h1 className="text-4xl font-black text-[#F8F7F4] md:text-6xl">
          Choose Category
        </h1>

        <p className="mt-2 text-[#A39E93]">
          Swipe or use arrows to navigate
        </p>
      </div>

      {/* Arrow Navigation */}
      <div className="absolute left-4 top-1/2 z-20">
        <button
          onClick={() => scroll("left")}
          className="rounded-full border border-[#2B2821] bg-[#1A1814]/80 p-3 text-[#F5B731] backdrop-blur-xl transition hover:border-[#F5B731]/50 hover:bg-[#2B2821]"
        >
          <ChevronLeft />
        </button>
      </div>

      <div className="absolute right-4 top-1/2 z-20">
        <button
          onClick={() => scroll("right")}
          className="rounded-full border border-[#2B2821] bg-[#1A1814]/80 p-3 text-[#F5B731] backdrop-blur-xl transition hover:border-[#F5B731]/50 hover:bg-[#2B2821]"
        >
          <ChevronRight />
        </button>
      </div>

      {/* Category Slider */}
      <div className="relative z-10 mt-10">
        <div
          ref={scrollRef}
          className="scrollbar-hide flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-4 pb-14 md:px-10"
        >
          {categories.map((cat) => {
            const isVoted = votedCategories.includes(cat.name);

            return (
              <motion.button
                key={cat.name}
                whileHover={{ scale: isVoted ? 1 : 1.05 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => !isVoted && onSelect(cat.name)}
                disabled={isVoted}
                className="relative h-[480px] min-w-[300px] cursor-pointer snap-center overflow-hidden rounded-[28px] border border-[#2B2821] md:min-w-[360px]"
              >
                {/* Image */}
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="absolute inset-0 h-full w-full scale-110 object-cover"
                />

                {/* Overlays */}
                <div className="absolute inset-0 bg-[#0F0E0B]/60" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0B]/95 via-[#0F0E0B]/20 to-[#0F0E0B]/60" />

                {/* Content */}
                <div className="absolute inset-0 flex flex-col justify-end p-6 text-left">
                  <h2 className="text-xl font-bold text-[#F8F7F4] md:text-2xl">
                    {cat.name}
                  </h2>

                  <p className="mt-2 text-sm text-[#A39E93]">
                    {isVoted ? "Already Voted" : "Tap to vote"}
                  </p>

                  {isVoted && (
                    <div className="absolute right-4 top-4 rounded-full border border-[#F5B731]/40 bg-[#F5B731]/15 px-3 py-1 text-xs text-[#F5B731]">
                      ✓ Voted
                    </div>
                  )}
                </div>

                {/* Hover Ring */}
                {!isVoted && (
                  <div className="absolute inset-0 rounded-[28px] ring-1 ring-white/10 transition hover:ring-2 hover:ring-[#F5B731]/60" />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}