"use client";

import Link from "next/link";
import { useEffect, useRef, type PointerEvent } from "react";

type SceneField = { name: string; count: number };

export default function CareerScene({ fields }: { fields: SceneField[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = ((event.clientX - bounds.left) / bounds.width - 0.5) * 24;
    const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 18;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      stage.current?.style.setProperty("--tilt-x", `${-vertical}deg`);
      stage.current?.style.setProperty("--tilt-y", `${horizontal}deg`);
    });
  }

  function reset() {
    cancelAnimationFrame(frame.current);
    stage.current?.style.removeProperty("--tilt-x");
    stage.current?.style.removeProperty("--tilt-y");
  }

  return (
    <div className="career-scene" onPointerMove={move} onPointerLeave={reset}>
      <div className="career-scene-stage" ref={stage}>
        <div className="scene-cube" aria-hidden="true">
          {["front", "back", "top", "bottom", "left", "right"].map(face =>
            <span className={`cube-face cube-${face}`} key={face} />
          )}
        </div>
        {fields.length > 0 && <ul className="scene-fields" aria-label="Explore popular career fields">
          {fields.map(({ name, count }) => <li key={name}>
            <Link href={`/internships?field=${encodeURIComponent(name)}`}>
              <span className="scene-node" aria-hidden="true" />
              <span>{name}<small>{count} open {count === 1 ? "role" : "roles"}</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
          </li>)}
        </ul>}
      </div>
    </div>
  );
}
