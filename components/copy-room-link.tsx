"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/components/toast";

export default function CopyRoomLink({
  roomId,
  isRoomFull = false,
}: {
  roomId?: string;
  isRoomFull?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [prevIsRoomFull, setPrevIsRoomFull] = useState(isRoomFull);
  const [roomUrl, setRoomUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const { show: showToast } = useToast();

  if (isRoomFull !== prevIsRoomFull) {
    setPrevIsRoomFull(isRoomFull);
    if (isRoomFull && isOpen) {
      setIsOpen(false);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function openModal() {
    setRoomUrl(window.location.href);
    setCopied(false);
    setIsOpen(true);
  }

  async function copyLink() {
    if (!roomUrl) return;
    try {
      await navigator.clipboard.writeText(roomUrl);
      setCopied(true);
      showToast({
        title: "Room link copied",
        description: "Share the link or scan the QR code.",
        variant: "success",
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        title: "Copy failed",
        description: "Use the QR code to share this room instead.",
        variant: "error",
      });
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="theme-outline-button inline-flex h-8 sm:h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer"
        title="Show QR code to share this room"
      >
        <svg className="size-3.5 text-[var(--text-secondary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="5" height="5" x="3" y="3" rx="1" />
          <rect width="5" height="5" x="16" y="3" rx="1" />
          <rect width="5" height="5" x="3" y="16" rx="1" />
          <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
          <path d="M21 21v.01" />
          <path d="M12 7v3a2 2 0 0 1-2 2H7" />
          <path d="M3 12h.01" />
          <path d="M12 3h.01" />
          <path d="M12 16v.01" />
          <path d="M16 12h1" />
          <path d="M21 12v.01" />
          <path d="M12 21v-1" />
        </svg>
        <span className="sm:hidden">Share</span>
        <span className="hidden sm:inline">Share Room</span>
      </button>

      {isOpen && roomUrl
        ? createPortal(
            <div
              className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
              onClick={(event) => {
                if (event.target === event.currentTarget) setIsOpen(false);
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-room-title"
                className="glass-card modal-panel relative w-full max-w-sm rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5"
              >
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex size-2 rounded-full bg-emerald-400" />
                    <h3 id="share-room-title" className="text-sm font-semibold text-[var(--text-primary)]">
                      Scan to Join Room
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close QR code modal"
                    className="flex size-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] text-sm cursor-pointer transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex flex-col items-center gap-3.5 text-center">
                  <div className="flex items-center justify-center rounded-2xl bg-white p-3.5 sm:p-4 shadow-lg">
                    <QRCodeSVG
                      value={roomUrl}
                      size={188}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#070A09"
                      marginSize={2}
                      title="QR code to join this room"
                    />
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] max-w-xs leading-relaxed">
                    Point your co-writer’s camera at this QR code to open the live room immediately.
                  </p>

                  {roomId ? (
                    <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>Room ID:</span>
                      <span className="truncate text-emerald-400 font-semibold">{roomId}</span>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="theme-outline-button inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium cursor-pointer"
                  >
                    {copied ? "Copied!" : "Copy Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="theme-button flex h-9 items-center justify-center rounded-lg px-4 text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
