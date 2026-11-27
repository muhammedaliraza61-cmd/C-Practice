import React from 'react';

/**
 * Lightweight, compositor-only 3D-inspired translucent geometric accents
 * anchored strictly to the background edges so foreground readability stays crisp.
 */
export const ArcticAmbientDecor: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Top-right soft mint glass sphere */}
      <div
        className="hidden md:block absolute -top-20 right-[-60px] w-72 h-72 rounded-full opacity-55 dark:opacity-20 animate-arctic-float"
        style={{
          background:
            'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.92), rgba(216,240,230,0.65) 45%, rgba(117,201,174,0.22) 85%, transparent)',
          boxShadow: 'inset -12px -16px 32px rgba(40,124,112,0.08)',
        }}
      />

      {/* Mid-right subtle warm peach accent sphere */}
      <div
        className="hidden lg:block absolute top-[44%] right-8 w-24 h-24 rounded-full opacity-50 dark:opacity-20 animate-arctic-float-reverse"
        style={{
          background:
            'radial-gradient(circle at 30% 28%, rgba(255,248,244,0.95), rgba(232,167,140,0.38) 65%, rgba(232,167,140,0.08) 100%)',
          boxShadow: '0 16px 32px -12px rgba(232,167,140,0.28)',
        }}
      />

      {/* Bottom-left frosted mint geometric cube silhouette */}
      <div
        className="hidden md:block absolute -bottom-12 left-[210px] w-44 h-44 rounded-3xl opacity-45 dark:opacity-15 animate-arctic-float"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.82), rgba(216,240,230,0.5) 60%, rgba(117,201,174,0.18))',
          border: '1px solid rgba(255,255,255,0.75)',
          transform: 'rotate(18deg)',
        }}
      />
    </div>
  );
};
