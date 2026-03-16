"use client"

import Image from "next/image"
import * as React from "react"
import { ChevronDown, Search } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"

const panelIntensity = {
  soft: "liquid-panel-soft",
  medium: "liquid-panel-medium",
  strong: "liquid-panel-strong",
} as const

function getSpring(reducedMotion: boolean) {
  return reducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 220, damping: 24, mass: 0.85 }
}

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  intensity?: keyof typeof panelIntensity
  hoverable?: boolean
}

export function GlassPanel({
  className,
  intensity = "medium",
  hoverable = false,
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn("liquid-panel", panelIntensity[intensity], hoverable && "liquid-panel-hover", className)}
      {...props}
    />
  )
}

interface GlassCardProps extends GlassPanelProps {
  children: React.ReactNode
}

export function GlassCard({ className, hoverable = true, intensity = "medium", ...props }: GlassCardProps) {
  return <GlassPanel className={cn("rounded-[30px] p-4", className)} hoverable={hoverable} intensity={intensity} {...props} />
}

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost"
}

export function GlassButton({ className, variant = "secondary", children, ...props }: GlassButtonProps) {
  return (
    <button
      className={cn(
        "liquid-button inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/50 disabled:pointer-events-none disabled:opacity-45",
        variant === "primary" && "liquid-button-primary",
        variant === "secondary" && "liquid-button-secondary",
        variant === "ghost" && "liquid-button-ghost",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

interface GlassIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "sm" | "md" | "lg"
}

export function GlassIconButton({ className, size = "md", children, ...props }: GlassIconButtonProps) {
  return (
    <button
      className={cn(
        "liquid-icon-button inline-flex items-center justify-center rounded-full text-white outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/50 disabled:pointer-events-none disabled:opacity-40",
        size === "sm" && "h-10 w-10",
        size === "md" && "h-12 w-12",
        size === "lg" && "h-16 w-16",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export const GlassInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "liquid-input h-[52px] w-full rounded-[24px] border border-white/12 bg-white/[0.04] px-4 text-sm text-white outline-none placeholder:text-white/36 focus-visible:ring-2 focus-visible:ring-cyan-200/50",
        className,
      )}
      {...props}
    />
  ),
)
GlassInput.displayName = "GlassInput"

interface GlassSearchBarProps extends React.InputHTMLAttributes<HTMLInputElement> {
  trailing?: React.ReactNode
}

export const GlassSearchBar = React.forwardRef<HTMLInputElement, GlassSearchBarProps>(
  ({ className, trailing, onClick, ...props }, ref) => (
    <GlassPanel className={cn("liquid-searchbar flex items-center gap-3 rounded-[28px] px-4 py-3.5", className)} onClick={onClick}>
      <Search className="h-5 w-5 text-white/50" />
      <GlassInput ref={ref} className="h-auto border-0 bg-transparent px-0 shadow-none ring-0 focus-visible:ring-0" onClick={onClick} {...props} />
      {trailing}
    </GlassPanel>
  ),
)
GlassSearchBar.displayName = "GlassSearchBar"

interface GlassTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

export function GlassTab({ className, active, children, ...props }: GlassTabProps) {
  return (
    <GlassButton
      variant={active ? "primary" : "ghost"}
      className={cn("min-h-11 px-4 text-xs uppercase tracking-[0.22em]", active && "shadow-[0_0_28px_rgba(215,248,255,0.16)]", className)}
      {...props}
    >
      {children}
    </GlassButton>
  )
}

interface GlassChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  icon?: React.ReactNode
}

export function GlassChip({ className, active, children, icon, ...props }: GlassChipProps) {
  return (
    <GlassButton variant={active ? "primary" : "ghost"} className={cn("min-h-10 px-4 py-2.5 text-sm font-medium", className)} {...props}>
      {icon}
      {children}
    </GlassButton>
  )
}

interface GlassModalProps {
  open: boolean
  onClose?: () => void
  children: React.ReactNode
  className?: string
  align?: "bottom" | "center"
}

export function GlassModal({ open, onClose, children, className, align = "bottom" }: GlassModalProps) {
  const reducedMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? undefined : { opacity: 0, backdropFilter: "blur(0px)" }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={cn("fixed inset-0 z-50 flex justify-center bg-black/42 p-4 backdrop-blur-md", align === "center" ? "items-center" : "items-end")}
          onClick={onClose}
        >
          <motion.div
            initial={reducedMotion ? undefined : { opacity: 0, y: 24, scale: 0.98, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 24, scale: 0.98, filter: "blur(8px)" }}
            transition={getSpring(Boolean(reducedMotion))}
            className={cn("liquid-panel liquid-panel-strong w-full max-w-xl rounded-[34px] p-5", className)}
            onClick={(event) => event.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function GlassBottomDock({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <GlassPanel className={cn("liquid-bottom-dock rounded-[36px] px-2.5 py-2.5", className)} {...props} />
}

export function GlassPlayerControls({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <GlassPanel className={cn("liquid-player-controls rounded-[32px] p-4", className)} intensity="strong" {...props} />
}

interface GlassSidebarSheetProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean
}

export function GlassSidebarSheet({ open, className, children }: GlassSidebarSheetProps) {
  const reducedMotion = useReducedMotion()

  return (
    <motion.aside
      initial={false}
      animate={open ? { x: 0, opacity: 1 } : { x: "100%", opacity: 0.72 }}
      transition={getSpring(Boolean(reducedMotion))}
      className={cn("liquid-panel liquid-panel-strong fixed bottom-0 right-0 top-0 z-50 w-[86%] max-w-[360px] rounded-l-[34px] p-5", className)}
    >
      {children}
    </motion.aside>
  )
}

interface GlassSectionHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string
  subtitle?: string
  action?: React.ReactNode
}

export function GlassSectionHeader({ title, subtitle, action, className, ...props }: GlassSectionHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)} {...props}>
      <div>
        {subtitle && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/38">{subtitle}</div>}
        <h2 className="text-[28px] font-semibold tracking-[-0.05em] text-white sm:text-[32px]">{title}</h2>
      </div>
      {action}
    </div>
  )
}

interface GlassPosterCardProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  image?: string | null
  title: string
  subtitle?: string
  meta?: React.ReactNode
  size?: "sm" | "md" | "lg"
}

const posterSizeMap = {
  sm: "w-[116px]",
  md: "w-[132px]",
  lg: "w-[152px]",
} as const

export function GlassPosterCard({ image, title, subtitle, meta, size = "md", className, ...props }: GlassPosterCardProps) {
  const reducedMotion = useReducedMotion()

  return (
    <button
      className={cn("group shrink-0 text-left", posterSizeMap[size], className)}
      {...props}
    >
      <motion.div whileHover={!reducedMotion ? { y: -4, scale: 1.02 } : undefined} whileTap={!reducedMotion ? { scale: 0.985 } : undefined} transition={getSpring(Boolean(reducedMotion))}>
      <GlassPanel className="relative aspect-[0.72] overflow-hidden rounded-[28px] p-0" hoverable>
        {image ? (
          <Image src={image} alt={title} fill className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" unoptimized />
        ) : (
          <div className="flex h-full items-center justify-center bg-white/[0.04] px-3 text-center text-[11px] text-white/36">{title}</div>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,8,20,0.02),rgba(2,8,20,0.08)_30%,rgba(2,8,20,0.85)_100%)]" />
        <div className="absolute inset-x-3 bottom-3 rounded-[18px] border border-white/10 bg-black/18 px-3 py-2 backdrop-blur-xl">
          <div className="truncate text-sm font-semibold text-white">{title}</div>
          {subtitle && <div className="truncate text-[11px] text-white/52">{subtitle}</div>}
        </div>
      </GlassPanel>
      </motion.div>
      {meta && <div className="px-1 pt-2 text-[11px] text-white/58">{meta}</div>}
    </button>
  )
}

interface GlassDetailHeroProps extends React.HTMLAttributes<HTMLDivElement> {
  backgroundImage?: string | null
  mediaSlot?: React.ReactNode
  actionSlot?: React.ReactNode
}

export function GlassDetailHero({ backgroundImage, mediaSlot, actionSlot, children, className, ...props }: GlassDetailHeroProps) {
  return (
    <div className={cn("relative overflow-hidden rounded-[38px]", className)} {...props}>
      {backgroundImage && <Image src={backgroundImage} alt="" fill className="object-cover" unoptimized />}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,10,22,0.25),rgba(3,10,22,0.65)_38%,rgba(3,10,22,0.92)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(102,240,255,0.24),transparent_28%)]" />
      <GlassPanel className="relative z-10 m-4 rounded-[32px] p-5 sm:m-5 sm:p-6" intensity="strong">
        <div className="flex gap-4">
          {mediaSlot}
          <div className="min-w-0 flex-1">{children}</div>
        </div>
        {actionSlot && <div className="mt-5">{actionSlot}</div>}
      </GlassPanel>
    </div>
  )
}

export function GlassToast({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <GlassPanel className={cn("rounded-[24px] px-4 py-3 text-sm text-white/88", className)} intensity="strong" {...props} />
}

interface GlassDropdownProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  value?: string
}

export function GlassDropdown({ label, value, className, children, ...props }: GlassDropdownProps) {
  return (
    <GlassButton className={cn("w-full justify-between rounded-[24px] px-4 py-3.5 text-left", className)} {...props}>
      <span className="flex flex-col items-start">
        <span className="text-[11px] uppercase tracking-[0.22em] text-white/38">{label}</span>
        <span className="mt-1 text-sm font-medium text-white">{value || children}</span>
      </span>
      <ChevronDown className="h-4 w-4 text-white/48" />
    </GlassButton>
  )
}

interface GlassToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  checked: boolean
}

export function GlassToggle({ checked, className, ...props }: GlassToggleProps) {
  const reducedMotion = useReducedMotion()

  return (
    <button
      role="switch"
      aria-checked={checked}
      className={cn(
        "relative inline-flex h-11 w-20 items-center rounded-full border border-white/14 bg-white/[0.08] p-1 outline-none transition-all focus-visible:ring-2 focus-visible:ring-white/50",
        checked && "bg-white/[0.22]",
        className,
      )}
      {...props}
    >
      <motion.span
        layout
        transition={getSpring(Boolean(reducedMotion))}
        className={cn("h-9 w-9 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.24)]", checked && "ml-auto bg-slate-950")}
      />
    </button>
  )
}

interface GlassSettingsRowProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode
  label: string
  description?: string
  endSlot?: React.ReactNode
}

export function GlassSettingsRow({ icon, label, description, endSlot, className, ...props }: GlassSettingsRowProps) {
  return (
    <div className={cn("flex items-center gap-3 rounded-[24px] px-4 py-3.5", className)} {...props}>
      {icon && <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.06] text-white/74">{icon}</div>}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-white">{label}</div>
        {description && <div className="mt-1 text-xs leading-5 text-white/44">{description}</div>}
      </div>
      {endSlot}
    </div>
  )
}
