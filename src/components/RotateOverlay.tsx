import React from "react";

export const RotateOverlay: React.FC = () => {
  const handleLandscape = async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock("landscape");
      }
    } catch {
      // Browser block kare to user manually rotate karega
    }
  };

  return (
    <div className="rotate-lock-overlay fixed inset-0 z-50 flex-col items-center justify-center bg-[#040b08] px-6 text-center text-amber-100">
      <div className="mb-3 text-4xl">📱↻</div>
      <h2 className="text-lg font-bold text-amber-300">Landscape Mode Mein Khelein</h2>
      <p className="mt-1 mb-5 max-w-xs text-xs text-amber-100/80">
        Phone ko horizontal rotate karein — game sirf landscape mein best dikhega.
      </p>
      <button
        type="button"
        onClick={handleLandscape}
        className="rounded-full border border-amber-300 bg-amber-500/20 px-5 py-2 text-xs font-semibold text-amber-200 active:scale-95"
      >
        Switch to Landscape
      </button>
    </div>
  );
};
