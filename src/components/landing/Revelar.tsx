"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Diz quando um elemento entra na tela (uma vez só). */
export function useNaTela<T extends Element>(margem = "0px 0px -15% 0px") {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visto) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect(); } }, { rootMargin: margem });
    io.observe(el);
    return () => io.disconnect();
  }, [margem, visto]);
  return [ref, visto] as const;
}

/** Sobe e aparece de leve quando entra na tela. */
export function Revelar({ children, atraso = 0, className = "" }: { children: ReactNode; atraso?: number; className?: string }) {
  const [ref, visto] = useNaTela<HTMLDivElement>();
  return (
    <div ref={ref} className={`revelar ${visto ? "revelado" : ""} ${className}`} style={{ transitionDelay: `${atraso}ms` }}>
      {children}
    </div>
  );
}
