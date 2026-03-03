"use client"

export function AuroraBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Base dark gradient */}
      <div className="absolute inset-0 bg-background" />

      {/* Aurora blob 1 - cyan/teal top-left */}
      <div
        className="absolute -top-[20%] -left-[15%] w-[70%] h-[60%] rounded-full aurora-blob-1"
        style={{
          background: "radial-gradient(ellipse at center, rgba(6, 182, 212, 0.12) 0%, rgba(6, 182, 212, 0.04) 40%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />

      {/* Aurora blob 2 - purple/indigo center-right */}
      <div
        className="absolute top-[20%] -right-[10%] w-[60%] h-[50%] rounded-full aurora-blob-2"
        style={{
          background: "radial-gradient(ellipse at center, rgba(139, 92, 246, 0.10) 0%, rgba(139, 92, 246, 0.03) 40%, transparent 70%)",
          filter: "blur(90px)",
        }}
      />

      {/* Aurora blob 3 - pink/rose bottom-center */}
      <div
        className="absolute -bottom-[15%] left-[20%] w-[65%] h-[45%] rounded-full aurora-blob-3"
        style={{
          background: "radial-gradient(ellipse at center, rgba(236, 72, 153, 0.08) 0%, rgba(236, 72, 153, 0.02) 40%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />

      {/* Aurora blob 4 - amber accent */}
      <div
        className="absolute top-[50%] left-[10%] w-[40%] h-[35%] rounded-full aurora-blob-1"
        style={{
          background: "radial-gradient(ellipse at center, rgba(245, 158, 11, 0.06) 0%, transparent 60%)",
          filter: "blur(70px)",
          animationDelay: "-5s",
        }}
      />

      {/* Subtle grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  )
}
