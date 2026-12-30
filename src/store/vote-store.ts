
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Identifies the country and election currently being explored.
export interface ElectionContext {
  country: string;
  countryCode: string;
  region?: string | null;
  regionCode?: string | null;
  electionId: string;
  electionName: string;
}

interface VoteState {
  selectedCategory: string | null;
  selectedCandidate: string | null;

  // Categories completed in the currently selected election.
  votedCategories: string[];

  // Current country, region and election.
  selectedElectionContext: ElectionContext | null;

  // Completed categories saved separately for each election context.
  completedCategoriesByContext: Record<string, string[]>;

  setSelectedCategory: (cat: string | null) => void;
  setSelectedCandidate: (id: string | null) => void;

  setElectionContext: (context: ElectionContext) => void;
  clearElectionContext: () => void;

  markCategoryAsVoted: (cat: string) => void;
}

// Creates a unique key for each country, election and relevant region.
function getElectionContextKey(context: ElectionContext): string {
  const region = context.regionCode || "national";

  return [
    context.countryCode.toUpperCase(),
    context.electionId,
    region,
  ].join(":");
}

export const useVoteStore = create<VoteState>()(
  persist(
    (set) => ({
      selectedCategory: null,
      selectedCandidate: null,
      votedCategories: [],

      selectedElectionContext: null,
      completedCategoriesByContext: {},

      setSelectedCategory: (cat) =>
        set({ selectedCategory: cat }),

      setSelectedCandidate: (id) =>
        set({ selectedCandidate: id }),

      // Select an election and restore its voting progress.
      setElectionContext: (context) => {
        const key = getElectionContextKey(context);

        set((state) => ({
          selectedElectionContext: context,
          votedCategories:
            state.completedCategoriesByContext[key] || [],
          selectedCategory: null,
          selectedCandidate: null,
        }));
      },

      // Clear the currently selected election.
      clearElectionContext: () =>
        set({
          selectedElectionContext: null,
          selectedCategory: null,
          selectedCandidate: null,
          votedCategories: [],
        }),

      // Save completion under the active election context.
      markCategoryAsVoted: (cat) =>
        set((state) => {
          const context = state.selectedElectionContext;

          if (!context) {
            console.error(
              "Cannot save voting progress: no election context selected."
            );
            return {};
          }

          const key = getElectionContextKey(context);

          const completed =
            state.completedCategoriesByContext[key] || [];

          if (completed.includes(cat)) {
            return {
              selectedCandidate: null,
            };
          }

          const updatedCategories = [...completed, cat];

          return {
            votedCategories: updatedCategories,

            completedCategoriesByContext: {
              ...state.completedCategoriesByContext,
              [key]: updatedCategories,
            },

            selectedCandidate: null,
          };
        }),
    }),
    {
      name: "vote-storage",
      version: 2,

      // Old award-category progress should not carry over into VOTA.
    migrate: (persistedState) => {
  const oldState = persistedState as Partial<VoteState>;

  return {
    ...oldState,
    selectedCategory: null,
    selectedCandidate: null,
    votedCategories: [],
    selectedElectionContext: null,
    completedCategoriesByContext: {},
  };
},
    }
  )
);
