"use client";

import { useRouter } from "next/navigation";

import SplashScreen from "@/src/components/vote/SplashScreen";
import VotingClosed from "@/src/components/vote/VotingClosed";

import { CATEGORIES } from "@/src/constants/categories";
import { useVoteStore } from "@/src/store/vote-store";

export default function VotePage() {
  const router = useRouter();

  const votedCategories = useVoteStore(
    (state) => state.votedCategories
  );

  const completedCategories = votedCategories.length;
  const totalCategories = CATEGORIES.length;

  const votingEnd = new Date("2026-06-28T06:00:00");
  const now = new Date();

  // Check whether voting has ended
  // if (now >= votingEnd) {
  //   return <VotingClosed />;
  // }

  return (
    <SplashScreen
      completedCategories={completedCategories}
      totalCategories={totalCategories}
      onStart={() => router.push("/categories")}
    />
  );
}