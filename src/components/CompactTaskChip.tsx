import React, { useState } from "react";
import { HudSnapshot } from "../game/types";

interface CompactTaskChipProps {
  hud: HudSnapshot;
  stageTitle: string;
}

export const CompactTaskChip: React.FC<CompactTaskChipProps> = ({
  hud,
  stageTitle,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="pointer-events-auto fixed top-3 left-3 z-40 max-w-[250px]"
      style={{
        top: "calc(0.75rem + env(safe-area-inset-top))",
        left: "calc(0.75rem + env(safe-area-inset-left))",
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-amber-300/35 bg-black/65 px-3 py-1.5 text-left text-[11px] text-amber-100 backdrop-blur-sm active:scale-95"
      >
        <span className="font-semibold text-amber-300">
          {hud.taskIndex + 1}/{hud.totalTasks}
        </span>
        <span className="truncate max-w-[130px]">{hud.currentTaskTitle || stageTitle}</span>
        <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[10px] text-emerald-200">
          {hud.currentTaskProgress}/{hud.currentTaskTarget}
        </span>
        <span className="text-[10px] opacity-75">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-amber-300/25 bg-black/80 p-3 text-xs text-amber-100 backdrop-blur-md">
          <div className="text-[10px] uppercase tracking-wider text-amber-300/80">
            {stageTitle}
          </div>
          <div className="mt-0.5 font-semibold">{hud.currentTaskTitle}</div>
          <p className="mt-1 text-[11px] text-amber-100/75">{hud.currentTaskDesc}</p>
          <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-[11px]">
            {hud.tasks.map((t) => (
              <div
                key={t.id}
                className={t.done ? "line-through opacity-55" : t.active ? "text-amber-300" : "opacity-80"}
              >
                {t.done ? "✓ " : t.active ? "▸ " : "• "}
                {t.title} ({t.progress}/{t.target})
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
