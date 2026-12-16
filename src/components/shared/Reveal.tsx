"use client";

import React, { useEffect, useRef } from "react";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion/gsap-setup";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Jeda sebelum animasi mulai (detik). */
  delay?: number;
  /** Jarak rise (px). */
  y?: number;
}

/**
 * Reveal-on-scroll ringan: rise + fade sekali main (once) saat section masuk 90% viewport,
 * tanpa filter blur atau will-change permanen.
 */
export function Reveal({ children, className, delay = 0, y = 14 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const { gsap } = ensureGsap();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          delay,
          ease: "power3.out",
          clearProps: "transform,opacity,willChange",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [y, delay]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
