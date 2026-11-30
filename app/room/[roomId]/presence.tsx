"use client";

import { useToast } from "@/components/toast";
import { useOthers, useSelf, useUpdateMyPresence } from "@/liveblocks.config";
import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/u);
  if (parts.length === 0 || !parts[0]) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

export default function Presence() {
  const others = useOthers();
  const self = useSelf();
  const updateMyPresence = useUpdateMyPresence();
  const { show: showToast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const selfName = self?.presence?.name || self?.info?.name || "You";
  const selfColor = self?.info?.color || "var(--accent)";
  const [nameInput, setNameInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousOthersRef = useRef<Map<number, string> | null>(null);

  const count = others.length + (self ? 1 : 0);

  useEffect(() => {
    const currentMap = new Map<number, string>();
    for (const user of others) {
      const displayName = user.presence?.name || user.info?.name || "Guest Writer";
      currentMap.set(user.connectionId, displayName);
    }

    if (previousOthersRef.current === null) {
      previousOthersRef.current = currentMap;
      return;
    }

    const prevMap = previousOthersRef.current;

    for (const [connectionId, displayName] of currentMap) {
      const prevName = prevMap.get(connectionId);
      if (prevName === undefined) {
        showToast({
          title: `${displayName} joined the room`,
          description: "Ready to collaborate in real time.",
          variant: "join",
        });
      } else if (prevName !== displayName) {
        showToast({
          title: `${prevName} renamed to ${displayName}`,
          variant: "info",
        });
      }
    }

    for (const [connectionId, prevName] of prevMap) {
      if (!currentMap.has(connectionId)) {
        showToast({
          title: `${prevName} left the room`,
          variant: "leave",
        });
      }
    }

    previousOthersRef.current = currentMap;
  }, [others, showToast]);

  useEffect(() => {
    if (!isEditing) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsEditing(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isEditing]);

  function handleOpenEdit() {
    setNameInput(selfName === "You" ? "" : selfName);
    setIsEditing(true);
  }

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    setIsSaving(true);
    // Broadcast live over WebSocket immediately to all peers
    updateMyPresence({ name: trimmed });

    // Persist to cookie in background
    try {
      await fetch("/api/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (trimmed !== selfName) {
        showToast({
          title: "Display name updated",
          description: `You are now shown as ${trimmed}.`,
          variant: "success",
        });
      }
    } catch {
      showToast({
        title: "Updated live only",
        description: "Name synced for this session, but couldn't be saved to cookies.",
        variant: "warning",
      });
    }

    setIsSaving(false);
    setIsEditing(false);
  }

  return (
    <div className="w-full relative">
      <div className="flex items-center justify-between mb-2">
        <label className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          ACTIVE PARTICIPANTS ({count} / 2)
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {/* Current User Card */}
        {self ? (
          <button
            type="button"
            onClick={handleOpenEdit}
            title={`${selfName} (You) — click to edit your name`}
            className="segmented-card is-active group w-full !p-2.5 sm:!px-4 sm:!py-3.5 !gap-2 sm:!gap-3 text-left"
          >
            <div className="custom-radio !hidden sm:!flex">
              <span className="custom-radio-dot" />
            </div>
            <div
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white shadow-sm"
              style={{ backgroundColor: selfColor }}
            >
              {getInitials(selfName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs sm:text-sm font-semibold truncate text-[var(--text-primary)]">
                  {selfName}
                </p>
                <span className="shrink-0 rounded bg-emerald-950/80 px-1 sm:px-1.5 py-0.5 text-[9px] font-semibold text-emerald-400 border border-emerald-800/40">
                  You
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] mt-0.5 group-hover:text-emerald-400 transition-colors truncate">
                <span className="sm:hidden">Tap to edit ✎</span>
                <span className="hidden sm:inline">Click to edit name ✎</span>
              </p>
            </div>
          </button>
        ) : null}

        {/* Other Connected User(s) */}
        {others.map((user) => {
          const name = user.presence?.name || user.info?.name || "Guest Writer";
          const color = user.info?.color || "var(--accent)";
          return (
            <div
              key={`${user.id}-${user.connectionId}`}
              className="segmented-card is-active !p-2.5 sm:!px-4 sm:!py-3.5 !gap-2 sm:!gap-3 !cursor-default"
            >
              <div className="custom-radio !hidden sm:!flex">
                <span className="custom-radio-dot" />
              </div>
              <div
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white shadow-sm"
                style={{ backgroundColor: color }}
              >
                {getInitials(name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs sm:text-sm font-semibold truncate text-[var(--text-primary)]">
                    {name}
                  </p>
                  <span className="shrink-0 rounded bg-teal-950/80 px-1 sm:px-1.5 py-0.5 text-[9px] font-semibold text-teal-400 border border-teal-800/40">
                    Peer
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                  <span className="sm:hidden">Editing live</span>
                  <span className="hidden sm:inline">Synchronized & editing</span>
                </p>
              </div>
            </div>
          );
        })}

        {/* Empty Slot Placeholder if 1 person */}
        {count < 2 ? (
          <div className="segmented-card !p-2.5 sm:!px-4 sm:!py-3.5 !gap-2 sm:!gap-3 opacity-65 border-dashed cursor-default hover:border-[var(--border)]">
            <div className="custom-radio !hidden sm:!flex opacity-40">
              <span className="custom-radio-dot" />
            </div>
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[var(--border)] text-[11px] font-bold text-[var(--text-muted)]">
              +
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] truncate">
                <span className="sm:hidden">Waiting…</span>
                <span className="hidden sm:inline">Waiting for co-writer…</span>
              </p>
              <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                <span className="sm:hidden">Tap Share for QR</span>
                <span className="hidden sm:inline">Share QR code to collaborate</span>
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Inline Quick Rename Modal */}
      {isEditing
        ? createPortal(
            <div
              className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
              onClick={(event) => {
                if (event.target === event.currentTarget) setIsEditing(false);
              }}
            >
              <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="rename-modal-title"
                onSubmit={handleSaveName}
                className="glass-card modal-panel relative w-full max-w-sm rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex size-2 rounded-full bg-emerald-400" />
                    <h3 id="rename-modal-title" className="text-sm font-semibold text-[var(--text-primary)]">
                      Update Your Name
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    aria-label="Close rename modal"
                    className="flex size-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] text-sm cursor-pointer transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="rename-display-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="rename-display-input"
                    ref={inputRef}
                    autoFocus
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={40}
                    placeholder="e.g. Lead Author, Ali, etc."
                    className="theme-input h-11 w-full rounded-xl px-3.5 text-base sm:text-sm outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="theme-outline-button h-9 rounded-lg px-3.5 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || !nameInput.trim()}
                    className="theme-button flex h-9 items-center justify-center rounded-lg px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? "Updating…" : "Update Name"}
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
