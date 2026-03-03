import { cn } from "@/lib/utils"
import { forwardRef, type HTMLAttributes } from "react"

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  intensity?: "light" | "medium" | "heavy"
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, intensity = "medium", children, ...props }, ref) => {
    const intensityStyles = {
      light: "bg-white/[0.03] border-white/[0.06] backdrop-blur-md",
      medium: "bg-white/[0.05] border-white/[0.09] backdrop-blur-xl",
      heavy: "bg-white/[0.08] border-white/[0.14] backdrop-blur-2xl",
    }

    return (
      <div
        ref={ref}
        className={cn(
          "rounded-2xl border shadow-lg shadow-black/30",
          intensityStyles[intensity],
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }
)
GlassCard.displayName = "GlassCard"
