
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const TARGET_DATE = new Date("2027-06-06T00:00:00");

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const initialTime: TimeLeft = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

export default function VotingClosed() {
  const [timeLeft, setTimeLeft] = useState(initialTime);

  useEffect(() => {
    const calculateTime = () => {
      const difference =
        TARGET_DATE.getTime() - Date.now();

      if (difference <= 0) {
        setTimeLeft(initialTime);
        return;
      }

      setTimeLeft({
        days: Math.floor(
          difference / (1000 * 60 * 60 * 24)
        ),
        hours: Math.floor(
          (difference / (1000 * 60 * 60)) % 24
        ),
        minutes: Math.floor(
          (difference / (1000 * 60)) % 60
        ),
        seconds: Math.floor(
          (difference / 1000) % 60
        ),
      });
    };

    calculateTime();

    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  const countdownItems = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Minutes", value: timeLeft.minutes },
    { label: "Seconds", value: timeLeft.seconds },
  ];

  return (
    <main className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#F5F2EB] px-5 py-12 sm:px-8">

      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="https://coeahyxujbefeiwxcbkx.supabase.co/storage/v1/object/public/servics-image/25.jpeg"
          alt="Vota Awards"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#0F0E0B]/75" />

        <div className="absolute inset-0 bg-gradient-to-b from-[#0F0E0B]/40 via-[#0F0E0B]/60 to-[#0F0E0B]/95" />

        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />

        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#F5B731]/10 blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">

        {/* Brand */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <span className="text-2xl font-black tracking-[0.25em] text-white">
            VOTA
          </span>

          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#F5B731]" />
        </motion.div>

        {/* Status Badge */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 inline-flex items-center rounded-full border border-[#F5B731]/30 bg-[#F5B731]/10 px-6 py-3 backdrop-blur-xl"
        >
          <span className="text-xs font-semibold tracking-[0.18em] text-[#F5B731] sm:text-sm">
            THANK YOU FOR VOTING
          </span>
        </motion.div>

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-4xl"
        >
          <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-8xl">
            Voting Has
            <br />
            <span className="text-[#F5B731]">
              Closed.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-[#F8F7F4]/80 sm:text-lg md:text-xl">
            Thank you to everyone who participated in the
            Vota Awards 2026. Voting is now officially
            closed.

            The next voting season begins on{" "}
            <span className="font-bold text-[#F5B731]">
              6 June 2027.
            </span>
          </p>
        </motion.div>

        {/* Countdown */}
        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="mt-12 w-full max-w-3xl"
        >
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#A39E93]">
            Next Voting Season Begins In
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {countdownItems.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/15 bg-white/10 px-3 py-6 shadow-xl backdrop-blur-xl sm:rounded-3xl sm:py-8"
              >
                <h2 className="text-4xl font-black tabular-nums text-[#F5B731] sm:text-5xl md:text-6xl">
                  {String(item.value).padStart(2, "0")}
                </h2>

                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#F8F7F4]/60">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Information Card */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="mt-12 w-full max-w-2xl rounded-[28px] border border-[#F5B731]/20 bg-[#1A1814]/90 p-6 text-left shadow-2xl backdrop-blur-2xl sm:p-8"
        >
          <h3 className="text-lg font-bold text-white">
            The next chapter begins soon.
          </h3>

          <p className="mt-3 text-sm leading-7 text-[#A39E93]">
            Voting has officially ended for the 2026
            edition. Get ready to celebrate another
            season of outstanding achievements when
            Vota returns in 2027.
          </p>

          <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              animate={{ x: ["-100%", "300%"] }}
              transition={{
                repeat: Infinity,
                duration: 2.5,
                ease: "linear",
              }}
              className="h-full w-1/3 rounded-full bg-[#F5B731]"
            />
          </div>
        </motion.section>

        {/* Footer */}
        <p className="mt-10 text-xs tracking-wide text-white/40">
          © 2026 Vota Awards. Celebrating excellence.
        </p>

      </div>
    </main>
  );
}
