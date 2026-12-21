import { Sparkles } from 'lucide-react';

export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      {/* Flowing soft aurora gradient ribbon */}
      <div className="ambient-aurora" />

      {/* Animated drifting architectural dot pattern */}
      <div className="ambient-dot-grid absolute inset-0" />

      {/* Vibrant slow-sweeping translucent color orbs */}
      <div className="ambient-orb ambient-orb-primary" />
      <div className="ambient-orb ambient-orb-lavender" />
      <div className="ambient-orb ambient-orb-mint" />

      {/* Subtle floating translucent photo-layer accents in desktop margins */}
      <div className="hidden lg:block">
        <div className="ambient-layer-card ambient-layer-checker ambient-layer-1" />
        <div className="ambient-layer-card ambient-layer-2" />
        <div className="ambient-layer-card ambient-layer-checker ambient-layer-3" />
        <div className="ambient-layer-card ambient-layer-4" />

        <Sparkles className="ambient-sparkle ambient-sparkle-1 w-5 h-5" />
        <Sparkles className="ambient-sparkle ambient-sparkle-2 w-4 h-4" />
        <Sparkles className="ambient-sparkle ambient-sparkle-3 w-4 h-4" />
        <Sparkles className="ambient-sparkle ambient-sparkle-4 w-5 h-5" />
        <Sparkles className="ambient-sparkle ambient-sparkle-5 w-3.5 h-3.5" />
      </div>
    </div>
  );
}
