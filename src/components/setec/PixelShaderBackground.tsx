/**
 * Fundo de pixels pontilhados (o mesmo shader da Hero do site público):
 * manchas de tinta roxa que se desfazem em pontinhos sobre o fundo escuro.
 * Deriva bem devagar sozinho e o mouse ou o dedo dão um empurrão no desenho.
 * Pausa com a aba oculta; com "reduzir movimento" fica parado.
 */
import { useEffect, useRef } from "react";

const BACK = "#0b0a10";
const FRONT = "#9b5cf6";
/** Ritmo do movimento sozinho (1 = tempo real do shader). */
const DRIFT = 0.12;
/** Quanto o desenho "anda" para cada tela de distância que o ponteiro percorre. */
const FLOW = 3600;
/** Momento inicial do shader: escolhido por ter manchas bonitas. */
const START_FRAME = 6000;

export function PixelShaderBackground({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    // Só no navegador: o pacote usa WebGL
    import("@paper-design/shaders").then((paper) => {
      if (disposed) return;
      const lite = window.matchMedia("(max-width: 767px)").matches;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let mount: InstanceType<typeof paper.ShaderMount>;
      try {
        mount = new paper.ShaderMount(
          el,
          paper.ditheringFragmentShader,
          {
            u_fit: paper.ShaderFitOptions.cover,
            u_scale: lite ? 0.75 : 0.6,
            u_rotation: -25,
            u_originX: 0.5,
            u_originY: 0.5,
            u_offsetX: 0,
            u_offsetY: 0,
            u_worldWidth: 0,
            u_worldHeight: 0,
            u_colorBack: paper.getShaderColorFromString(BACK),
            u_colorFront: paper.getShaderColorFromString(FRONT),
            u_shape: paper.DitheringShapes.warp,
            u_type: paper.DitheringTypes["4x4"],
            u_pxSize: lite ? 3 : 4,
          },
          undefined,
          0,
          START_FRAME,
          1,
          lite ? 1280 * 800 : 1920 * 1080 * 2,
        );
      } catch {
        return; // sem WebGL: fica o fundo escuro
      }

      const target = { x: 0.5, y: 0.5 };
      const pos = { x: 0.5, y: 0.5 };
      let frame = START_FRAME;
      let raf = 0;
      let last = 0;

      const tick = (now: number) => {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const k = 1 - Math.exp(-dt * 3.2);
        const dx = (target.x - pos.x) * k;
        const dy = (target.y - pos.y) * k;
        pos.x += dx;
        pos.y += dy;
        const moving = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.0005;
        frame += Math.hypot(dx, dy) * FLOW + (still ? 0 : dt * 1000 * DRIFT);
        (mount as unknown as { currentFrame: number }).currentFrame = frame;
        mount.setUniforms({
          u_offsetX: (pos.x - 0.5) * 0.06,
          u_offsetY: -(pos.y - 0.5) * 0.06,
        });
        if ((moving || !still) && !document.hidden) raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (raf || document.hidden) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      };
      const stop = () => {
        cancelAnimationFrame(raf);
        raf = 0;
      };

      const onPointer = (e: PointerEvent) => {
        target.x = e.clientX / window.innerWidth;
        target.y = e.clientY / window.innerHeight;
        start();
      };
      const onVisibility = () => (document.hidden ? stop() : !still && start());
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      if (!still) start();

      cleanup = () => {
        stop();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", onVisibility);
        mount.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <div ref={ref} className="absolute inset-0" style={{ backgroundColor: BACK }} />
      {/* Escurece o centro e as bordas para o conteúdo ler bem sobre os pixels */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 50% at 50% 50%, rgba(11,10,16,0.55), transparent 75%), radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(11,10,16,0.7))",
        }}
      />
    </div>
  );
}
