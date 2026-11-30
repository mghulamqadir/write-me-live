"use client";

import { useStatus } from "@/liveblocks.config";

export default function ConnectionStatus() {
  const status = useStatus();
  const isConnected = status === "connected";
  const isConnecting = status === "connecting" || status === "initial";
  const isReconnecting = status === "reconnecting";

  const label = isConnected
    ? "Active Session"
    : isConnecting
      ? "Connecting…"
      : isReconnecting
        ? "Reconnecting…"
        : "Disconnected";

  const shortLabel = isConnected
    ? "Live"
    : isConnecting
      ? "Syncing"
      : isReconnecting
        ? "Retry…"
        : "Offline";

  return (
    <div
      className="status-badge-active shrink-0"
      aria-live="polite"
      title={`Live Connection: ${label}`}
    >
      <span
        className={`size-2 shrink-0 rounded-full ${
          isConnected
            ? "pulse-dot"
            : isConnecting || isReconnecting
              ? "animate-ping bg-amber-400"
              : "bg-red-500"
        }`}
      />
      <span className="font-medium tracking-wide sm:hidden">{shortLabel}</span>
      <span className="hidden font-medium tracking-wide sm:inline">{label}</span>
    </div>
  );
}
