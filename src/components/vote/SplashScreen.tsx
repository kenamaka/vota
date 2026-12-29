
"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

interface SplashScreenProps {
  completedCategories: number;
  totalCategories: number;
  onStart: () => void;
}

export default function SplashScreen({
  completedCategories,
  totalCategories,
  onStart,
}: SplashScreenProps) {
  const router = useRouter();

  const votingCompleted =
    totalCategories > 0 &&
    completedCategories >= totalCategories;

  const remainingCategories = Math.max(
    0,
    totalCategories - completedCategories
  );

  const progress =
    totalCategories > 0
      ? Math.min(
          100,
          (completedCategories / totalCategories) * 100
        )
      : 0;

  const description = votingCompleted
    ? "You have successfully completed voting in all award categories. Thank you for participating."
    : completedCategories > 0
      ? `You have completed ${completedCategories} of ${totalCategories} categories. Continue voting to submit all your selections.`
      : "Cast your votes across multiple award categories and help your favorite nominees win. Voting takes just 5 minutes.";

  const buttonLabel = votingCompleted
    ? "Voting Completed"
    : completedCategories > 0
      ? "Continue Voting"
      : "View Categories";

  return (
    <main className="relative isolate flex min-h-screen w-full flex-col overflow-hidden bg-[#0F0E0B]">

      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="https://coeahyxujbefeiwxcbkx.supabase.co/storage/v1/object/public/servics-image/25.jpeg"
          alt="Vota Awards Background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#0F0E0B]/70" />

        <div className="absolute inset-0 bg-gradient-to-b from-[#0F0E0B]/30 via-[#0F0E0B]/55 to-[#0F0E0B]/95" />

        {/* Gold Ambient Lighting */}
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />

        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />
      </div>

      {/* Back Button */}
      {votingCompleted && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => router.back()}
          className="absolute left-5 top-5 z-30 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-medium text-white backdrop-blur-xl transition hover:bg-white/20 sm:left-8 sm:top-8"
        >
          Back
        </motion.button>
      )}

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.7,
          ease: "easeOut",
        }}
        className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1600px] flex-col items-start justify-center px-6 py-12 sm:px-10 md:items-center md:px-14 md:py-16 lg:px-20"
      >

        {/* Hero */}
        <section className="w-full max-w-3xl text-left md:text-center">

          {/* Brand */}
          <div className="mb-8 flex flex-col items-start md:items-center">
            <span className="text-sm font-black tracking-[0.25em] text-white">
              VOTA
            </span>

            <div className="mt-2 h-1 w-10 rounded-full bg-[#F5B731]" />
          </div>

          {/* Event Badge */}
          <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#F5B731]/30 bg-[#0F0E0B]/50 px-5 py-2.5 backdrop-blur-xl">
            <span className="text-xs font-semibold tracking-[0.18em] text-[#F5B731] sm:text-sm">
              VOTA AWARDS 2026
            </span>

            <span className="h-1.5 w-1.5 rounded-full bg-[#F5B731]" />
          </div>

          {/* Heading */}
          <h1 className="text-left text-5xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl md:text-center md:text-7xl lg:text-8xl">
            Celebrate
            <br />
            <span className="text-[#F5B731]">
              Excellence.
            </span>
          </h1>

          {/* Description */}
          <p className="mt-7  text-left text-base leading-8 text-[#F8F7F4]/80 sm:text-lg md:mx-auto md:text-center md:text-xl">
            {description}
          </p>

        </section>

        {/* Voting Progress Card */}
        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.2,
            duration: 0.6,
          }}
          className="mt-12 w-full max-w-none rounded-[28px] border border-[#E4DFD5] bg-white p-6 shadow-2xl shadow-black/30 sm:p-8 md:mt-14"
          // className="mt-12 w-full max-w-md rounded-[28px] border border-[#E4DFD5] bg-white p-6 shadow-2xl shadow-black/30 sm:p-8 md:mt-14"
        >

          {/* Card Header */}
          <div className="mb-7">
            <p className="text-sm font-medium text-[#6E6A61]">
              {votingCompleted
                ? "Voting completed"
                : "Your voting progress"}
            </p>

            <h2 className="mt-2 text-xl font-bold text-[#141310]">
              {votingCompleted
                ? "Thank you for participating!"
                : "Ready to cast your vote?"}
            </h2>
          </div>

          {/* Statistics */}
          <div className="mb-7 space-y-5">

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6E6A61]">
                Total Categories
              </span>

              <span className="font-semibold text-[#141310]">
                {totalCategories}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6E6A61]">
                Completed
              </span>

              <span className="font-semibold text-[#B27A0A]">
                {completedCategories}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6E6A61]">
                Remaining
              </span>

              <span className="font-semibold text-[#141310]">
                {remainingCategories}
              </span>
            </div>

          </div>

          {/* Progress */}
          <div className="mb-7">

            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#6E6A61]">
                Voting Progress
              </span>

              <span className="text-sm font-bold text-[#141310]">
                {Math.round(progress)}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E4DFD5]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{
                  duration: 0.9,
                  ease: "easeOut",
                }}
                className="h-full rounded-full bg-[#F5B731]"
              />
            </div>

          </div>

          {/* Action Button */}
          <motion.button
            type="button"
            whileTap={{
              scale: votingCompleted ? 1 : 0.97,
            }}
            whileHover={{
              scale: votingCompleted ? 1 : 1.02,
            }}
            disabled={votingCompleted}
            onClick={onStart}
            className={`flex w-full items-center justify-center rounded-2xl px-6 py-4 text-base font-bold transition-all duration-300 ${
              votingCompleted
                ? "cursor-not-allowed bg-[#E4DFD5] text-[#6E6A61]"
                : "cursor-pointer bg-[#F5B731] text-[#141310] shadow-lg shadow-[#F5B731]/20 hover:bg-[#E0A322]"
            }`}
          >
            {buttonLabel}
          </motion.button>

          <p className="mt-5 text-center text-xs text-[#6E6A61]">
            Your voice matters. Make every vote count.
          </p>

        </motion.section>

      </motion.div>
    </main>
  );
}
