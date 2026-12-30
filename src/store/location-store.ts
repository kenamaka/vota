
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DetectedLocation {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  timezone: string;
}

interface LocationState {
  location: DetectedLocation | null;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
  hydrated: boolean;

  setLocation: (location: DetectedLocation) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setHydrated: (hydrated: boolean) => void;
  clearLocation: () => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: null,
      loading: false,
      error: null,
      lastUpdated: null,
      hydrated: false,

      setLocation: (location) =>
        set({
          location,
          loading: false,
          error: null,
          lastUpdated: Date.now(),
        }),

      setLoading: (loading) => set({ loading }),

      setError: (error) =>
        set({
          error,
          loading: false,
        }),

      setHydrated: (hydrated) => set({ hydrated }),

      clearLocation: () =>
        set({
          location: null,
          loading: false,
          error: null,
          lastUpdated: null,
        }),
    }),
    {
      name: "election-location-storage",
      skipHydration: true,

      partialize: (state) => ({
        location: state.location,
        lastUpdated: state.lastUpdated,
      }),

      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error("Location hydration failed:", error);
        }

        state?.setHydrated(true);
      },
    }
  )
);
