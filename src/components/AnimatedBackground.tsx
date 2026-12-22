import { Sparkles } from 'lucide-react';

export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      {/* Flowing soft lavender-to-blush aurora wash */}
      <div className="ambient-aurora" />

      {/* Subtle drifting architectural dot pattern */}
      <div className="ambient-dot-grid absolute inset-0" />

      {/* Signature lavender, blush-rose, and violet translucent glows */}
      <div className="ambient-orb ambient-orb-primary" />
      <div className="ambient-orb ambient-orb-lavender" />
      <div className="ambient-orb ambient-orb-mint" />

      {/* Restrained floating cutout layer cards in wide desktop margins */}
      <div className="hidden xl:block">
        <div className="ambient-layer-card ambient-layer-checker ambient-layer-1" />
        <div className="ambient-layer-card ambient-layer-2" />
        <div className="ambient-layer-card ambient-layer-checker ambient-layer-3" />

        <Sparkles className="ambient-sparkle ambient-sparkle-1 w-4 h-4" />
        <Sparkles className="ambient-sparkle ambient-sparkle-2 w-4 h-4" />
        <Sparkles className="ambient-sparkle ambient-sparkle-3 w-4 h-4" />
      </div>
    </div>
  );
}
