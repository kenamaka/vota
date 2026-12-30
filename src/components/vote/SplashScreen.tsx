
"use client";

import Image from "next/image";
import { motion } from "framer-motion";

import type { ElectionContext } from "@/src/store/vote-store";
import type { ElectionCategory } from "@/types/election";

export interface ElectionOverview extends ElectionContext {
  categories: ElectionCategory[];
  completedCategories: number;
}

interface SplashScreenProps {
  city: string;
  country: string;
  localElection: ElectionOverview | null;
  availableElections: ElectionOverview[];
  onStart: (election: ElectionOverview) => void;
}

export default function SplashScreen({
  city,
  country,
  localElection,
  availableElections,
  onStart,
}: SplashScreenProps) {
  const hasLocalElection =
    localElection !== null &&
    localElection.categories.length > 0;

  const totalCategories =
    localElection?.categories.length ?? 0;

  const completedCategories =
    localElection?.completedCategories ?? 0;

  const remainingCategories = Math.max(
    0,
    totalCategories - completedCategories
  );

  const votingCompleted =
    totalCategories > 0 &&
    remainingCategories === 0;

  const progress =
    totalCategories > 0
      ? (completedCategories / totalCategories) * 100
      : 0;

  return (
    <main className="relative isolate flex min-h-screen w-full flex-col overflow-hidden bg-[#0F0E0B]">

      {/* BACKGROUND */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="https://coeahyxujbefeiwxcbkx.supabase.co/storage/v1/object/public/servics-image/25.jpeg"
          alt="VOTA background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#0F0E0B]/70" />

        <div className="absolute inset-0 bg-gradient-to-b from-[#0F0E0B]/30 via-[#0F0E0B]/55 to-[#0F0E0B]/95" />

        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />

        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />
      </div>

      {/* MAIN CONTENT */}
      <motion.div
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1600px] flex-col items-start justify-center px-5 py-12 sm:px-10 md:items-center md:px-14 md:py-16 lg:px-20"
      >

        {/* HERO */}
        <section className="w-full max-w-3xl text-left md:text-center">

          <div className="mb-8 flex flex-col items-start md:items-center">
            <span className="text-sm font-black tracking-[0.25em] text-white">
              VOTA
            </span>

            <div className="mt-2 h-1 w-10 rounded-full bg-[#F5B731]" />
          </div>

          <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#F5B731]/30 bg-[#0F0E0B]/50 px-5 py-2.5 backdrop-blur-xl">
            <span className="text-xs font-semibold tracking-[0.18em] text-[#F5B731] sm:text-sm">
              GLOBAL PUBLIC OPINION
            </span>

            <span className="h-1.5 w-1.5 rounded-full bg-[#F5B731]" />
          </div>

          <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl md:text-center md:text-7xl lg:text-8xl">
            Your Voice.
            <br />
            <span className="text-[#F5B731]">
              Your Choice.
            </span>
          </h1>

          <p className="mt-7 text-base leading-8 text-[#F8F7F4]/80 sm:text-lg md:mx-auto md:text-center md:text-xl">
            Explore elections, discover candidates, and
            make your opinion count. Your voice matters
            wherever you are.
          </p>

        {/* DETECTED LOCATION */}
<motion.div
  initial={{ opacity: 0, y: 15 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.35, duration: 0.6 }}
  className="mt-9 inline-flex w-full max-w-md items-center gap-4 rounded-2xl border border-[#F5B731]/40 bg-[#0F0E0B]/75 px-5 py-5 text-left shadow-xl shadow-black/20 backdrop-blur-xl md:mx-auto"
>
  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F5B731]/15 text-[#F5B731]">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  </div>

  <div className="min-w-0 flex-1">
    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F5B731] sm:text-xs">
      Your detected location
    </p>

    <h2 className="mt-1 truncate text-2xl font-black leading-tight text-white sm:text-3xl">
      {city || "Location unavailable"}
    </h2>

    <p className="mt-1 text-sm font-semibold text-white/75 sm:text-base">
      {country}
    </p>
  </div>

  <div className="hidden shrink-0 rounded-full border border-green-400/30 bg-green-400/10 px-3 py-1.5 sm:block">
    <span className="text-[10px] font-bold uppercase tracking-wider text-green-400">
      Detected
    </span>
  </div>
</motion.div>
        </section>

        {/* MODE A: LOCAL ELECTION AVAILABLE */}
        {hasLocalElection && localElection && (
          <motion.section
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-12 w-full rounded-[28px] border border-[#E4DFD5] bg-white p-5 shadow-2xl shadow-black/30 sm:p-8 md:mt-14"
          >

            <div className="mb-6">
              <p className="text-sm font-medium text-[#6E6A61]">
                Available election
              </p>

              <h2 className="mt-2 text-xl font-bold text-[#141310] sm:text-2xl">
                {localElection.electionName}
              </h2>

              <p className="mt-1 text-sm text-[#6E6A61]">
                {localElection.country}
                {localElection.region
                  ? ` · ${localElection.region}`
                  : ""}
              </p>
            </div>

            {/* PROGRESS */}
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-[#6E6A61]">
                  Voting progress
                </span>

                <span className="font-bold text-[#141310]">
                  {completedCategories}/{totalCategories}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E4DFD5]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.9 }}
                  className="h-full rounded-full bg-[#F5B731]"
                />
              </div>
            </div>

            {/* CATEGORY TABLE */}
            <div className="overflow-hidden rounded-xl border border-[#E4DFD5]">

              <div className="grid grid-cols-[1fr_110px] gap-3 bg-[#F5F3EE] px-4 py-4 text-xs font-bold uppercase tracking-wider text-[#6E6A61] sm:grid-cols-[1fr_150px]">
                <span>Election Category</span>
                <span className="text-right">Candidates</span>
              </div>

              <div className="max-h-[340px] overflow-y-auto">
                {localElection.categories.map((category) => (
                  <div
                    key={category.id}
                    className="grid grid-cols-[1fr_110px] gap-3 border-t border-[#E4DFD5] px-4 py-4 text-sm sm:grid-cols-[1fr_150px]"
                  >
                    <span className="font-medium text-[#141310]">
                      {category.name}
                    </span>

                    <span className="text-right font-semibold text-[#B27A0A]">
                      {category.candidateCount}
                    </span>
                  </div>
                ))}
              </div>

            </div>

            {/* ACTION BELOW THE TABLE */}
            <div className="mt-6">

              {votingCompleted ? (
                <div className="rounded-xl bg-[#F5F3EE] px-5 py-4 text-center">
                  <p className="font-bold text-[#141310]">
                    All categories completed
                  </p>

                  <p className="mt-1 text-sm text-[#6E6A61]">
                    Thank you for participating.
                  </p>
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  whileHover={{ scale: 1.01 }}
                  onClick={() => onStart(localElection)}
                  className="w-full cursor-pointer rounded-2xl bg-[#F5B731] px-6 py-4 font-bold text-[#141310] shadow-lg shadow-[#F5B731]/20 transition hover:bg-[#E0A322]"
                >
                  {completedCategories > 0
                    ? "Continue Voting"
                    : "Go to Vote"}
                </motion.button>
              )}

              <p className="mt-4 text-center text-xs text-[#6E6A61]">
                Your voice matters. Make every vote count.
              </p>

            </div>

          </motion.section>
        )}

        {/* MODE B: NO LOCAL ELECTION */}
        {!hasLocalElection && (
          <motion.section
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-12 w-full rounded-[28px] border border-[#E4DFD5] bg-white p-5 shadow-2xl shadow-black/30 sm:p-8 md:mt-14"
          >

            <div className="mb-6">
              <p className="text-sm font-medium text-[#6E6A61]">
                Explore other countries
              </p>

              <h2 className="mt-2 text-xl font-bold text-[#141310] sm:text-2xl">
                Available Elections
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#6E6A61]">
                There are currently no available election
                categories for {country}. You can explore
                elections in other countries.
              </p>
            </div>

            {/* COUNTRY TABLE */}
            <div className="overflow-hidden rounded-xl border border-[#E4DFD5]">

              <div className="grid grid-cols-[1fr_75px_85px] gap-2 bg-[#F5F3EE] px-3 py-4 text-[10px] font-bold uppercase tracking-wider text-[#6E6A61] sm:grid-cols-[1fr_140px_120px] sm:px-4 sm:text-xs">
                <span>Countries</span>
                <span className="text-center">
                  Categories
                </span>
                <span className="text-right">
                  Explore
                </span>
              </div>

              <div className="max-h-[380px] overflow-y-auto">

                {availableElections.map((election) => {
                  const total = election.categories.length;

                  const completed = Math.min(
                    election.completedCategories,
                    total
                  );

                  const isComplete =
                    total > 0 && completed >= total;

                  return (
                    <div
                      key={`${election.countryCode}-${election.electionId}-${election.regionCode || "national"}`}
                      className="grid grid-cols-[1fr_75px_85px] items-center gap-2 border-t border-[#E4DFD5] px-3 py-4 sm:grid-cols-[1fr_140px_120px] sm:px-4"
                    >

                      <div>
                        <p className="text-sm font-semibold text-[#141310]">
                          {election.country}
                        </p>

                        <p className="mt-1 text-xs text-[#6E6A61]">
                          {election.electionName}
                        </p>
                      </div>

                      <span className="text-center text-sm font-semibold text-[#141310]">
                        {completed > 0
                          ? `${completed}/${total}`
                          : total}
                      </span>

                      <div className="text-right">
                        <button
                          type="button"
                          disabled={isComplete}
                          onClick={() => onStart(election)}
                          className={`rounded-lg px-3 py-2 text-xs font-bold transition sm:px-4 ${
                            isComplete
                              ? "cursor-not-allowed bg-[#E4DFD5] text-[#6E6A61]"
                              : "cursor-pointer bg-[#F5B731] text-[#141310] hover:bg-[#E0A322]"
                          }`}
                        >
                          {isComplete
                            ? "Completed"
                            : completed > 0
                              ? "Vote"
                              : "Explore"}
                        </button>
                      </div>

                    </div>
                  );
                })}

                {availableElections.length === 0 && (
                  <p className="px-4 py-8 text-center text-sm text-[#6E6A61]">
                    No other elections are currently available.
                  </p>
                )}

              </div>

            </div>

            <p className="mt-5 text-center text-xs text-[#6E6A61]">
              Your voice matters. Make every vote count.
            </p>

          </motion.section>
        )}

      </motion.div>
    </main>
  );
}
