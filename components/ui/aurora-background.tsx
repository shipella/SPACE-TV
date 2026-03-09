"use client"

export function AuroraBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(77,190,255,0.22),transparent_32%),linear-gradient(180deg,#13384d_0%,#08111e_38%,#060b15_100%)]" />
      <div className="absolute inset-0 opacity-[0.16]" style={{ backgroundImage: "linear-gradient(rgba(120,200,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(120,200,255,0.18) 1px, transparent 1px)", backgroundSize: "86px 86px" }} />
      <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 48%, transparent 100%)", backgroundSize: "4px 100%" }} />
      <div className="absolute -top-20 right-[-20%] h-[40%] w-[70%] rounded-full bg-cyan-400/12 blur-[120px]" />
      <div className="absolute bottom-[-15%] left-[-10%] h-[35%] w-[55%] rounded-full bg-sky-500/10 blur-[130px]" />
    </div>
  )
}
