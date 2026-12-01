import React, { useEffect, useRef } from 'react';
import { WoodColor, WOOD_COLORS } from '../data/woodData';

interface ColourRulerProps {
  currentColorId: string;
  onSelectColor: (color: WoodColor) => void;
}

// Lives outside the component so the position survives remounts.
let colourRulerX = 0;

export const ColourRuler: React.FC<ColourRulerProps> = ({ currentColorId, onSelectColor }) => {
  const colourRulerRef = useRef<HTMLDivElement>(null);
  const rulerSetRef = useRef<HTMLDivElement>(null);
  const rulerPointerRef = useRef<{ pointerId: number; startX: number; lastX: number; dragging: boolean } | null>(null);
  const rulerResumeAtRef = useRef(0);

  const applyRulerOffset = (delta: number) => {
    const ruler = colourRulerRef.current;
    const setWidth = rulerSetRef.current?.offsetWidth ?? 0;
    if (!ruler || !setWidth) return;
    colourRulerX = (((colourRulerX + delta) % setWidth) - setWidth) % setWidth;
    ruler.style.transform = `translateX(${colourRulerX}px)`;
  };

  const pauseColourRuler = () => {
    rulerResumeAtRef.current = performance.now() + 500;
  };

  useEffect(() => {
    let frameId = 0;
    let lastTime = performance.now();
    const tick = (time: number) => {
      const dt = Math.min(time - lastTime, 100);
      lastTime = time;
      const setWidth = rulerSetRef.current?.offsetWidth ?? 0;
      if (time >= rulerResumeAtRef.current && !rulerPointerRef.current?.dragging) {
        applyRulerOffset((-setWidth / 60000) * dt);
      } else {
        applyRulerOffset(0);
      }
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    rulerPointerRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      dragging: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const pointer = rulerPointerRef.current;
    if (!pointer || pointer.pointerId !== event.pointerId) return;

    if (!pointer.dragging && Math.abs(event.clientX - pointer.startX) < 8) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    applyRulerOffset(event.clientX - pointer.lastX);
    pointer.lastX = event.clientX;
    pauseColourRuler();
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (rulerPointerRef.current?.pointerId !== event.pointerId) return;
    if (rulerPointerRef.current.dragging) {
      event.preventDefault();
    }
    rulerPointerRef.current = null;
  };

  return (
    <div
      className="xl:hidden h-[70px] w-full overflow-hidden bg-white/10 px-4"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onDragStart={(event) => event.preventDefault()}
    >
      <div
        ref={colourRulerRef}
        className="flex h-full w-max items-center will-change-transform"
        style={{ transform: `translateX(${colourRulerX}px)`, touchAction: 'pan-y' }}
      >
        {[0, 1].map((setIndex) => (
          <div
            key={setIndex}
            ref={setIndex === 0 ? rulerSetRef : undefined}
            className="flex min-w-max items-center gap-3 pr-3"
            aria-hidden={setIndex === 1}
          >
            {WOOD_COLORS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectColor(w)}
                tabIndex={setIndex === 0 ? 0 : -1}
                className={`flex min-h-12 items-center gap-3 rounded-lg px-3 py-1 text-sm transition-all ${
                  setIndex === 0 ? 'cursor-pointer' : 'pointer-events-none'
                } ${
                  currentColorId === w.id
                    ? 'border border-white/40 bg-white/10 font-semibold text-black'
                    : 'text-black hover:bg-white/10 hover:text-black'
                }`}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded border border-black/20"
                  style={{ backgroundColor: w.sampleHex }}
                />
                <span className="truncate text-sm uppercase tracking-wider">{w.name}</span>
                {currentColorId === w.id && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D8BD8F]" />
                )}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
