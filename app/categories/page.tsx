
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import CategorySlider from "@/src/components/vote/CategorySlider";
import { CATEGORIES } from "@/src/constants/categories";
import { useVoteStore } from "@/src/store/vote-store";
import { useLocation } from "@/hooks/useLocation";
import { useVotedCategories } from "@/hooks/useVoteCategories";

import { getFingerprint, getDeviceId } from "@/lib/fingerprint";
import { getVoteToken } from "@/services/vote";

export default function CategoriesPage() {
  const router = useRouter();

  const setSelectedCategory = useVoteStore(
    (state) => state.setSelectedCategory
  );

  const { location, loading: locationLoading } = useLocation();

  const [fingerprint, setFingerprint] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [voteToken, setVoteToken] = useState<string | null>(null);

  useEffect(() => {
    async function initializeIdentity() {
      try {
        const fp = await getFingerprint();
        const device = getDeviceId();
        const token = getVoteToken();

        setFingerprint(fp);
        setDeviceId(device);
        setVoteToken(token);
      } catch (error) {
        console.error("Unable to initialize voter identity:", error);
      }
    }

    initializeIdentity();
  }, []);

  const {
    votedCategories,
    loading: votesLoading,
  } = useVotedCategories(
    fingerprint,
    deviceId,
    voteToken,
    location?.countryCode || ""
  );

  const isLoading =
    locationLoading ||
    !fingerprint ||
    !deviceId ||
    !location?.countryCode ||
    votesLoading;

  // Keep the category slider from showing incorrect voting status
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-current border-t-transparent" />
      </div>
    );
  }

  return (
    <CategorySlider
      categories={CATEGORIES}
      votedCategories={votedCategories}
      onSelect={(category) => {
        setSelectedCategory(category);
        router.push(`/${encodeURIComponent(category)}`);
      }}
    />
  );
}
