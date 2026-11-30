import { useEffect, useState } from 'react';

interface Petal {
  id: number;
  x: number;
  delay: number;
  duration: number;
  size: number;
  animType: number;
  opacity: number;
  hueShift: number;
}

export default function Petals() {
  const [petals, setPetals] = useState<Petal[]>([]);

  useEffect(() => {
    const newPetals: Petal[] = [];
    for (let i = 0; i < 22; i++) {
      newPetals.push({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 14,
        duration: 9 + Math.random() * 11,
        size: 11 + Math.random() * 13,
        animType: (i % 3) + 1,
        opacity: 0.35 + Math.random() * 0.48,
        hueShift: Math.floor(Math.random() * 20) - 10,
      });
    }
    setPetals(newPetals);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-20 overflow-hidden">
      {petals.map((petal) => (
        <div
          key={petal.id}
          className="petal"
          style={{
            left: `${petal.x}%`,
            width: `${petal.size}px`,
            height: `${petal.size}px`,
            opacity: petal.opacity,
            filter: `hue-rotate(${petal.hueShift}deg) drop-shadow(0 0 6px rgba(255,163,205,0.45))`,
            animation: `petal-fall-${petal.animType} ${petal.duration}s linear -${petal.delay}s infinite`,
          }}
        >
          <svg viewBox="0 0 32 32" className="w-full h-full">
            <path
              d="M16 2 C22 7, 27 14, 24 22 C21 28, 16 30, 16 26 C16 30, 11 28, 8 22 C5 14, 10 7, 16 2 Z"
              fill="url(#petalGrad)"
            />
            <defs>
              <linearGradient id="petalGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffe4f1" />
                <stop offset="55%" stopColor="#f9a8d4" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ))}
    </div>
  );
}
