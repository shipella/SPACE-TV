"use client"

import React, { useEffect, useState, useRef, useLayoutEffect, cloneElement } from "react"

const DefaultHomeIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
const DefaultCompassIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" /></svg>
const DefaultBellIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>

export type NavItem = {
  id: string | number
  icon: React.ReactElement
  label?: string
  onClick?: () => void
}

const defaultNavItems: NavItem[] = [
  { id: "default-home", icon: <DefaultHomeIcon />, label: "Home" },
  { id: "default-explore", icon: <DefaultCompassIcon />, label: "Explore" },
  { id: "default-notifications", icon: <DefaultBellIcon />, label: "Notifications" },
]

type LimelightNavProps = {
  items?: NavItem[]
  defaultActiveIndex?: number
  onTabChange?: (index: number) => void
  className?: string
  limelightClassName?: string
  iconContainerClassName?: string
  iconClassName?: string
  orientation?: "horizontal" | "vertical"
  showLabels?: boolean
}

export const LimelightNav = ({
  items = defaultNavItems,
  defaultActiveIndex = 0,
  onTabChange,
  className,
  limelightClassName,
  iconContainerClassName,
  iconClassName,
  orientation = "horizontal",
  showLabels = false,
}: LimelightNavProps) => {
  const [activeIndex, setActiveIndex] = useState(defaultActiveIndex)
  const [isReady, setIsReady] = useState(false)
  const navItemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const limelightRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (items.length === 0) return

    const limelight = limelightRef.current
    const activeItem = navItemRefs.current[activeIndex]

    if (limelight && activeItem) {
      if (orientation === "vertical") {
        const newTop = activeItem.offsetTop + activeItem.offsetHeight / 2 - limelight.offsetHeight / 2
        limelight.style.top = `${newTop}px`
      } else {
        const newLeft = activeItem.offsetLeft + activeItem.offsetWidth / 2 - limelight.offsetWidth / 2
        limelight.style.left = `${newLeft}px`
      }

      if (!isReady) {
        setTimeout(() => setIsReady(true), 50)
      }
    }
  }, [activeIndex, isReady, items, orientation])

  useEffect(() => {
    setActiveIndex(defaultActiveIndex)
  }, [defaultActiveIndex])

  if (items.length === 0) return null

  const handleItemClick = (index: number, itemOnClick?: () => void) => {
    setActiveIndex(index)
    onTabChange?.(index)
    itemOnClick?.()
  }

  return (
    <nav className={`relative inline-flex ${orientation === "vertical" ? "flex-col items-stretch p-2" : "items-center h-16 px-2"} rounded-[28px] border border-white/10 bg-white/[0.08] text-foreground shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-2xl ${className || ""}`}>
      {items.map(({ id, icon, label, onClick }, index) => (
        <button
          type="button"
          key={id}
          ref={(el) => { navItemRefs.current[index] = el }}
          className={`relative z-20 flex cursor-pointer ${orientation === "vertical" ? "min-h-[58px] w-full items-center justify-start gap-3 rounded-[20px] px-4 py-3" : "h-full items-center justify-center p-4"} ${iconContainerClassName || ""}`}
          onClick={() => handleItemClick(index, onClick)}
          aria-label={label}
        >
          {cloneElement(icon as React.ReactElement<{ className?: string }>, {
            className: `h-6 w-6 transition-all duration-200 ease-in-out ${activeIndex === index ? "opacity-100 drop-shadow-[0_0_16px_rgba(255,255,255,0.9)]" : "opacity-40"} ${((icon.props as { className?: string })?.className) || ""} ${iconClassName || ""}`,
          })}
          {showLabels && label ? <span className={`text-sm font-medium ${activeIndex === index ? "text-white" : "text-white/68"}`}>{label}</span> : null}
        </button>
      ))}

      <div
        ref={limelightRef}
        className={`absolute z-10 ${orientation === "vertical" ? "left-0 h-11 w-[5px] rounded-full" : "top-0 h-[5px] w-11 rounded-full"} bg-white shadow-[0_0_24px_rgba(255,255,255,0.95),0_36px_18px_rgba(255,255,255,0.45)] ${isReady ? orientation === "vertical" ? "transition-[top] duration-400 ease-in-out" : "transition-[left] duration-400 ease-in-out" : ""} ${limelightClassName || ""}`}
        style={orientation === "vertical" ? { top: "-999px" } : { left: "-999px" }}
      >
        <div className={orientation === "vertical" ? "pointer-events-none absolute left-[5px] top-[-30%] h-[160%] w-14 bg-gradient-to-r from-white/40 to-transparent [clip-path:polygon(100%_5%,0_25%,0_75%,100%_95%)]" : "pointer-events-none absolute left-[-30%] top-[5px] h-14 w-[160%] bg-gradient-to-b from-white/40 to-transparent [clip-path:polygon(5%_100%,25%_0,75%_0,95%_100%)]"} />
      </div>
    </nav>
  )
}
