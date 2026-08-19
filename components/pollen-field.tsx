import { useEffect, useRef } from "react";

type Grain = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  wobble: number;
  phase: number;
  alpha: number;
  tone: number;
};

function spawn(w: number, h: number): Grain {
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.6 + Math.random() * 2.4,
    vx: 0.08 + Math.random() * 0.22,
    vy: -0.04 - Math.random() * 0.14,
    wobble: 0.4 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.18 + Math.random() * 0.45,
    tone: Math.random(),
  };
}

export function PollenField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let grains: Grain[] = [];
    let raf = 0;
    let alive = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = reduce ? 28 : Math.min(90, Math.floor((w * h) / 18000));
      grains = Array.from({ length: count }, () => spawn(w, h));
    };

    const draw = (t: number) => {
      if (!alive) return;
      ctx.clearRect(0, 0, w, h);
      for (const g of grains) {
        if (!reduce) {
          g.phase += 0.008 + g.wobble * 0.004;
          g.x += g.vx + Math.sin(g.phase) * 0.18;
          g.y += g.vy + Math.cos(g.phase * 0.7) * 0.08;
          if (g.x > w + 8) g.x = -8;
          if (g.x < -8) g.x = w + 8;
          if (g.y < -8) g.y = h + 8;
          if (g.y > h + 8) g.y = -8;
        }
        const pulse = reduce ? 1 : 0.75 + Math.sin(t * 0.0015 + g.phase) * 0.25;
        const a = g.alpha * pulse;
        const gold = g.tone > 0.35;
        ctx.beginPath();
        ctx.fillStyle = gold
          ? `rgba(232, 196, 112, ${a})`
          : `rgba(244, 226, 176, ${a * 0.85})`;
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
        if (g.r > 1.6) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 236, 190, ${a * 0.35})`;
          ctx.arc(g.x - g.r * 0.25, g.y - g.r * 0.25, g.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduce) draw(0);
    else raf = requestAnimationFrame(draw);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-[2]"
      aria-hidden
    />
  );
}
