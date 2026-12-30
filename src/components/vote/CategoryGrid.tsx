

"use client";

import { CATEGORIES } from "@/src/constants/categories";

interface CategorySelectorProps {
  votedCategories: string[];
  onSelect: (category: string) => void;
}


export default function CategorySelector({
  votedCategories,
  onSelect,
}: CategorySelectorProps) {
  return (
    <div className="px-4 md:px-8 lg:px-12 pb-20">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white">
          Select a Category
        </h2>

        <p className="mt-2 text-gray-400">
          You can vote once per category
        </p>
      </div>

      {/* Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => {
          const isVoted =
            votedCategories.includes(category.name);

          return (
            <button
              key={category.name}
              disabled={isVoted}
              // onClick={() => onSelect(category)}
              onClick={() => onSelect(category.name)}
              className={`
                relative rounded-2xl border  p-5 text-left transition-all cursor-pointer
                ${
                  isVoted
                    ? "cursor-not-allowed border-green-500/30 bg-green-500/10 opacity-60"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }
              `}
            >
              {/* Title */}
              <h3 className="text-white font-semibold text-sm leading-snug">
                {category.name}
              </h3>

              {/* Status */}
              <p className="mt-2 text-xs text-gray-400">
                {isVoted
                  ? "Already voted"
                  : "Click to vote"}
              </p>

              {/* Badge */}
              {isVoted && (
                <div className="absolute top-3 right-3 text-green-400 text-xs font-semibold">
                  ✓ Voted
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}