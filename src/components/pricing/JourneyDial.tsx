"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type JourneyDialProps = {
  label: string;
  options: readonly number[];
  index: number;
  onChange: (index: number) => void;
};

const CENTER = 100;
const RADIUS = 80;
const KNOB = 13;
const VIEW_TOP = -(KNOB + 6);

function point(angle: number) {
  const rad = (Math.PI / 180) * angle;
  return {
    x: CENTER + RADIUS * Math.cos(rad),
    y: CENTER + RADIUS * Math.sin(rad),
  };
}

/** The arc between two angles (180 is the left end of the half circle, 360 the right end). */
function arc(from: number, to: number) {
  const a = point(from);
  const b = point(to);
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** A slider bent into a half circle: drag the knob along the curve, or tap the curve or a number. */
export function JourneyDial({
  label,
  options,
  index,
  onChange,
}: JourneyDialProps) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  // While a finger or pointer is down the knob follows it freely (0 to 1 along the curve); on release it glides to the nearest option.
  const [free, setFree] = useState<number | null>(null);
  const last = options.length - 1;
  const stepAt = (i: number) => (last === 0 ? 0 : i / last);
  const shown = free ?? stepAt(index);
  const knob = point(180 + shown * 180);

  /** Which option is closest to where the finger or pointer is on the curve. */
  const pick = (e: PointerEvent) => {
    const el = svg.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const scale = box.width / 200;
    const dx = (e.clientX - box.left) / scale - CENTER;
    const dy = (e.clientY - box.top) / scale + VIEW_TOP - CENTER;
    // Below the centre line the pointer is past an end of the arc: use the nearer end.
    const angle =
      dy >= 0
        ? dx < 0
          ? 180
          : 360
        : (Math.atan2(dy, dx) * 180) / Math.PI + 360;
    const t = Math.min(1, Math.max(0, (angle - 180) / 180));
    setFree(t);
    const next = Math.round(t * last);
    if (next !== index) onChange(next);
  };

  const release = () => {
    dragging.current = false;
    setFree(null);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp")
      onChange(Math.min(index + 1, last));
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown")
      onChange(Math.max(index - 1, 0));
    else if (e.key === "Home") onChange(0);
    else if (e.key === "End") onChange(last);
    else return;
    e.preventDefault();
  };

  return (
    <div className="rounded-xl bg-muted px-4 pb-3 pt-3">
      <p className="text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Number of journeys
      </p>
      <div className="relative mx-auto mt-1 w-full max-w-56">
        <svg
          ref={svg}
          viewBox={`0 ${VIEW_TOP} 200 ${100 + KNOB * 2 + 12}`}
          className="w-full touch-none select-none"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => dragging.current && pick(e)}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <path
            d={arc(180, 360)}
            fill="none"
            strokeWidth={10}
            strokeLinecap="round"
            className="stroke-border"
          />
          <path
            d={arc(180, 360)}
            pathLength={100}
            fill="none"
            strokeWidth={10}
            strokeLinecap="round"
            className="stroke-primary"
            style={{
              strokeDasharray: `${shown * 100} 101`,
              transition:
                free === null ? "stroke-dasharray 250ms ease-out" : "none",
            }}
          />
          {options.map((n, i) => {
            const p = point(180 + stepAt(i) * 180);
            return (
              <circle
                key={n}
                cx={p.x}
                cy={p.y}
                r={3.5}
                className={
                  stepAt(i) <= shown ? "fill-card" : "fill-muted-foreground/50"
                }
              />
            );
          })}
          <g
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
              transition: free === null ? "transform 250ms ease-out" : "none",
            }}
          >
            <g
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-valuemin={options[0]}
              aria-valuemax={options[last]}
              aria-valuenow={options[index]}
              aria-valuetext={`${options[index]} journeys`}
              onKeyDown={onKey}
              className="cursor-grab outline-none focus-visible:[&>circle:first-child]:stroke-highlight active:cursor-grabbing"
            >
              <circle
                cx={0}
                cy={0}
                r={KNOB}
                strokeWidth={3}
                className="fill-card stroke-primary"
                style={{ filter: "drop-shadow(0 2px 4px rgb(0 0 0 / 0.25))" }}
              />
              <circle cx={0} cy={0} r={4} className="fill-primary" />
            </g>
          </g>
        </svg>
        <p
          className="pointer-events-none absolute inset-x-0 bottom-1 text-center font-heading text-4xl font-extrabold leading-none tracking-tight"
          aria-live="polite"
        >
          {options[index]}
          <span className="block pt-1 font-sans text-xs font-semibold tracking-normal text-muted-foreground">
            journeys
          </span>
        </p>
      </div>
      <div className="mt-1 flex items-center justify-between px-1" aria-hidden>
        {options.map((n, i) => (
          <button
            key={n}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(i)}
            className={`min-w-10 rounded-full px-2 py-1 text-sm font-bold ${i === index ? "text-primary" : "text-muted-foreground"}`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
