import { useEffect, useState } from 'react';

interface Petal {
  id: number;
  x: number;
  delay: number;
  duration: number;
  size: number;
  animType: number;
  opacity: number;
}

export default function Petals() {
  const [petals, setPetals] = useState<Petal[]>([]);

  useEffect(() => {
    const newPetals: Petal[] = [];
    for (let i = 0; i < 20; i++) {
      newPetals.push({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 15,
        duration: 8 + Math.random() * 12,
        size: 10 + Math.random() * 14,
        animType: Math.floor(Math.random() * 3) + 1,
        opacity: 0.3 + Math.random() * 0.5,
      });
    }
    setPetals(newPetals);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {petals.map((petal) => (
        <div
          key={petal.id}
          className="petal"
          style={{
            left: `${petal.x}%`,
            fontSize: `${petal.size}px`,
            opacity: petal.opacity,
            animation: `petal-fall-${petal.animType} ${petal.duration}s linear ${petal.delay}s infinite`,
          }}
        >
          🌸
        </div>
      ))}
    </div>
  );
}
