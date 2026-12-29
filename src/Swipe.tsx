import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronsUp } from "lucide-react";
import { effect } from "./effects";

export function Swipe({
  children,
  next,
  last,
}: {
  children: ReactNode;
  next?: () => void;
  last?: boolean;
}) {
  const drag = useRef<{ id: number; start: number; height: number } | null>(
    null,
  );
  const [lift, setLift] = useState(0);
  const [viewed, setViewed] = useState(false);
  const [holding, setHolding] = useState(false);
  function move(progress: number) {
    setLift(progress);
    if (progress >= 0.84 && !viewed) {
      setViewed(true);
      effect();
    }
  }
  function release(id?: number) {
    if (id !== undefined && drag.current?.id !== id) return;
    drag.current = null;
    setHolding(false);
    setLift(0);
  }
  useEffect(() => {
    const reset = () => release();
    window.addEventListener("blur", reset);
    window.addEventListener("pagehide", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("blur", reset);
      window.removeEventListener("pagehide", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);
  return (
    <>
      <div className="deck">
        {lift > 0 && children}
        <button
          className="swipe"
          aria-label="Desliza la carta hacia arriba y mantén"
          style={{
            transform: "translateY(-" + lift * 100 + "%)",
            transition: holding ? "none" : undefined,
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              id: e.pointerId,
              start: e.clientY,
              height: e.currentTarget.clientHeight,
            };
            setHolding(true);
          }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (!g || g.id !== e.pointerId) return;
            // A short dead zone protects against accidental taps and thumb jitter.
            move(
              Math.min(
                1,
                Math.max(0, (g.start - e.clientY - 36) / (g.height * 0.49)),
              ),
            );
          }}
          onPointerUp={(e) => release(e.pointerId)}
          onLostPointerCapture={(e) => release(e.pointerId)}
          onPointerCancel={(e) => release(e.pointerId)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && !e.repeat && !drag.current) {
              e.preventDefault();
              drag.current = { id: -1, start: 0, height: 1 };
              setHolding(true);
              move(1);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === "ArrowUp") release(-1);
          }}
          onBlur={() => release(-1)}
        >
          <ChevronsUp size={38} />
          Desliza hacia arriba y mantén
        </button>
      </div>
      {next && (
        <button
          className="primary"
          disabled={!viewed || holding}
          onClick={next}
        >
          {last ? "Comenzar partida" : "Siguiente jugador"}
        </button>
      )}
    </>
  );
}
