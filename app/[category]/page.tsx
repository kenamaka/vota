
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";

import { useVoteStore } from "@/src/store/vote-store";
import { useCandidates } from "@/hooks/useCandidates";
import { useLocation } from "@/hooks/useLocation";

import VoteSuccessModal from "@/src/components/mod/VoteModal";
import NomineeCard from "@/src/components/vote/CandidateCard";
import Loader from "@/src/components/vote/Loader";

import { CATEGORIES } from "@/src/constants/categories";

import {
  getFingerprint,
  getDeviceId,
} from "@/lib/fingerprint";

import {
  castVote,
  hasUserVoted,
} from "@/services/vote";

export default function CategoryVotePage() {
  const router = useRouter();
  const params = useParams();

  // =========================
  // CATEGORY FROM URL
  // =========================

  const category = decodeURIComponent(
    params.category as string
  );

  // =========================
  // LOCATION
  // =========================

  const {
    location,
    loading: locationLoading,
    error: locationError,
  } = useLocation();

  // =========================
  // ZUSTAND STORE
  // =========================

  const selectedCandidate = useVoteStore(
    (state) => state.selectedCandidate
  );

  const setSelectedCandidate = useVoteStore(
    (state) => state.setSelectedCandidate
  );

  // =========================
  // LOCAL STATE
  // =========================

  const [showSuccess, setShowSuccess] = useState(false);

  const [fingerprint, setFingerprint] = useState("");
  const [deviceId, setDeviceId] = useState("");

  const [identityReady, setIdentityReady] = useState(false);
  const [identityError, setIdentityError] = useState(false);

  const [loadingVote, setLoadingVote] = useState(false);
  const [checkingVote, setCheckingVote] = useState(true);
  const [alreadyVoted, setAlreadyVoted] = useState(false);

  // =========================
  // FETCH CANDIDATES
  // =========================

  const { candidates, loading } = useCandidates(category);

  // =========================
  // INITIALIZE DEVICE IDS
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const fp = await getFingerprint();
        const dev = getDeviceId();

        if (!cancelled) {
          setFingerprint(fp);
          setDeviceId(dev);
          setIdentityReady(true);
        }
      } catch (error) {
        console.error("Identity initialization failed:", error);

        if (!cancelled) {
          setIdentityError(true);
          toast.error("Unable to initialize voting identity");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  // =========================
  // CHECK COUNTRY-SPECIFIC VOTE
  // =========================

  useEffect(() => {
    if (
      !identityReady ||
      !fingerprint ||
      !deviceId ||
      !location?.countryCode
    ) {
      return;
    }

    let cancelled = false;

    async function checkVote() {
      try {
        setCheckingVote(true);

        const voted = await hasUserVoted(
          fingerprint,
          deviceId,
          category,
          location!.countryCode
        );

        if (!cancelled) {
          setAlreadyVoted(voted);
        }
      } catch (error) {
        console.error("Vote check failed:", error);

        if (!cancelled) {
          toast.error("Unable to check your voting status");
        }
      } finally {
        if (!cancelled) {
          setCheckingVote(false);
        }
      }
    }

    checkVote();

    return () => {
      cancelled = true;
    };
  }, [
    identityReady,
    fingerprint,
    deviceId,
    category,
    location?.countryCode,
  ]);

  // =========================
  // HANDLE VOTE
  // =========================

  async function handleVote() {
    if (!selectedCandidate) {
      toast.error("Please select a nominee");
      return;
    }

    if (!location?.countryCode || !location?.region) {
      toast.error("Your country and state could not be detected");
      return;
    }

    if (!fingerprint || !deviceId) {
      toast.error("Voting identity is not ready");
      return;
    }

    if (alreadyVoted) {
      toast.error("You have already voted in this category in this country");
      return;
    }

    try {
      setLoadingVote(true);

      const res = await castVote(
        selectedCandidate,
        category,
        fingerprint,
        deviceId,
        location.region
      );

      if (!res.success) {
        toast.error(res.message);
        return;
      }

      setAlreadyVoted(true);
      setShowSuccess(true);

    } catch (error) {
      console.error("Voting failed:", error);
      toast.error("Voting failed. Please try again.");
    } finally {
      setLoadingVote(false);
    }
  }

  // =========================
  // LOADING STATE
  // =========================

  if (
    loading ||
    locationLoading ||
    !identityReady ||
    checkingVote
  ) {
    return <Loader />;
  }

  // =========================
  // LOCATION ERROR
  // =========================

  if (locationError || identityError || !location) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#18181B] text-white">
        <div className="text-center px-6">
          <h1 className="text-xl font-bold">
            Unable to prepare voting
          </h1>

          <p className="text-gray-400 mt-2">
            {locationError ||
              "We could not determine your voting location or identity."}
          </p>

          <button
            onClick={() => router.push("/vote")}
            className="mt-6 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700"
          >
            Back to Voting
          </button>
        </div>
      </main>
    );
  }

  // =========================
  // ALREADY VOTED
  // =========================

  if (alreadyVoted) {
    return (
      <main className="flex items-center justify-center min-h-screen bg-[#18181B] text-white">
        <div className="text-center px-6">
          <h1 className="text-2xl font-bold">
            Already Voted
          </h1>

          <p className="text-gray-400 mt-2">
            You have already voted in this category in {location.country}.
          </p>

          <button
            onClick={() => router.push("/vote")}
            className="mt-6 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700"
          >
            Back to Categories
          </button>
        </div>
      </main>
    );
  }

  const categoryData = CATEGORIES.find(
    (c) => c.name === category
  );

  // =========================
  // UI
  // =========================

  return (
    <main className="min-h-screen bg-[#18181B] text-white">

      {/* HERO */}

      <div className="relative h-[300px] md:h-[520px] lg:h-[600px]">
        <img
          src={categoryData?.image || "/fallback.jpg"}
          alt={category}
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-black/60" />

        <div className="absolute bottom-5 left-5">
          <p className="text-sm text-gray-300 uppercase">
            Voting Category
          </p>

          <h1 className="text-2xl md:text-4xl font-bold">
            {category}
          </h1>

          <p className="mt-2 text-sm text-white/80">
            {location.city}, {location.country}
          </p>
        </div>
      </div>

      {/* NOMINEES */}

      <div className="px-4 md:px-10 py-6 pb-32">
        <h2 className="text-lg font-semibold mb-4">
          Select a Nominee
        </h2>

        <div className="space-y-3">
          {candidates.map((c) => (
            <NomineeCard
              key={c.id}
              name={c.name}
              selected={selectedCandidate === c.id}
              onSelect={() => setSelectedCandidate(c.id)}
            />
          ))}
        </div>
      </div>

      {/* VOTE BUTTON */}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/80 backdrop-blur-xl border-t border-white/10">
        <button
          disabled={!selectedCandidate || loadingVote}
          onClick={handleVote}
          className={`w-full py-4 cursor-pointer rounded-xl font-bold transition ${
            !selectedCandidate || loadingVote
              ? "bg-gray-600 cursor-not-allowed"
              : "bg-purple-600 hover:bg-purple-700"
          }`}
        >
          {loadingVote
            ? "Submitting Vote..."
            : "Submit Vote"}
        </button>
      </div>

      {/* SUCCESS MODAL */}

      <VoteSuccessModal
        open={showSuccess}
        category={category}
        onDone={() => {
          setSelectedCandidate(null);
          setShowSuccess(false);
          router.push("/vote");
        }}
      />

    </main>
  );
}
