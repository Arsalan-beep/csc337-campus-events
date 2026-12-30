"use client";

import { useState, type PointerEvent } from "react";

interface Props {
  total: number;
  available: number;
  value: number;
  onChange: (seats: number) => void;
}

const MAX_DRAWN = 240;

/**
 * A picture of the room: taken seats, your seats, free seats. Click or drag to choose how many.
 * It is an extra for the mouse and touch. Keyboard and screen reader users have the number field
 * next to it, so the picture itself is hidden from them.
 */
export function SeatPicker({ total, available, value, onChange }: Props) {
  const [hovered, setHovered] = useState(0);
  if (total > MAX_DRAWN) return null;

  const taken = total - available;
  const shown = hovered || value;

  /** The number of seats that ends at the seat under the pointer, or 0. */
  function seatsAt(event: PointerEvent) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const index = Number(target instanceof HTMLElement ? target.dataset.seat : NaN);
    return index >= taken ? index - taken + 1 : 0;
  }

  return (
    <div aria-hidden>
      <div
        data-testid="seat-map"
        className="flex cursor-pointer touch-pan-y flex-wrap select-none"
        onPointerDown={(event) => {
          const seats = seatsAt(event);
          if (seats) onChange(seats);
        }}
        onPointerMove={(event) => {
          const seats = seatsAt(event);
          if (event.buttons > 0 && seats) onChange(seats);
          setHovered(event.pointerType === "mouse" ? seats : 0);
        }}
        onPointerLeave={() => setHovered(0)}
      >
        {Array.from({ length: total }, (_, i) => {
          const isTaken = i < taken;
          const isMine = !isTaken && i < taken + shown;
          const color = isTaken ? "bg-seat-taken" : isMine ? "scale-110 bg-marigold" : "bg-seat-free";
          return (
            // The padding belongs to the seat, so there are no dead gaps while dragging.
            <span key={i} data-seat={i} className={`p-[3px] ${isTaken ? "cursor-not-allowed" : ""}`}>
              <span
                className={`pointer-events-none block rounded-t-md rounded-b-xs transition duration-150 ${total > 60 ? "size-3" : "size-5"} ${color}`}
              />
            </span>
          );
        })}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <Key color="bg-seat-taken" text="Taken" />
        <Key color="bg-marigold" text="Yours" />
        <Key color="bg-seat-free" text="Free" />
      </p>
      <p className="mt-1 text-sm text-muted">Seats are not numbered. Click or drag to choose how many.</p>
    </div>
  );
}

function Key({ color, text }: { color: string; text: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-3 rounded-t-sm rounded-b-xs ${color}`} />
      {text}
    </span>
  );
}
