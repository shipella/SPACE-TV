"use client"

import { useRef, useEffect } from "react"
import { cn } from "@/lib/utils"

interface CategoryFilterProps {
  categories: string[]
  activeCategory: string
  onSelect: (category: string) => void
}

export function CategoryFilter({ categories, activeCategory, onSelect }: CategoryFilterProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      const container = scrollRef.current
      const el = activeRef.current
      const scrollLeft = el.offsetLeft - container.offsetWidth / 2 + el.offsetWidth / 2
      container.scrollTo({ left: scrollLeft, behavior: "smooth" })
    }
  }, [activeCategory])

  return (
    <div
      ref={scrollRef}
      className="flex gap-2 overflow-x-auto scrollbar-none pb-1 -mx-5 px-5"
      role="tablist"
      aria-label="Channel categories"
    >
      {categories.map((cat) => {
        const isActive = cat === activeCategory
        return (
          <button
            key={cat}
            ref={isActive ? activeRef : null}
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(cat)}
            className={cn(
              "shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition-all whitespace-nowrap",
              "border active:scale-95",
              isActive
                ? "bg-white/[0.1] border-white/[0.12] text-foreground"
                : "bg-white/[0.02] border-white/[0.04] text-foreground/35 hover:text-foreground/60 hover:bg-white/[0.04]"
            )}
          >
            {cat}
          </button>
        )
      })}
    </div>
  )
}
