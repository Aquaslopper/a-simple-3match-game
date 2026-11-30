import { useEffect, useState } from 'react';

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

export default function Sparkles() {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  useEffect(() => {
    const items: Sparkle[] = [];
    for (let i = 0; i < 16; i++) {
      items.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: 3 + Math.random() * 5,
        delay: Math.random() * 6,
        duration: 2.4 + Math.random() * 3.6,
      });
    }
    setSparkles(items);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-20 overflow-hidden">
      {sparkles.map((s) => (
        <div
          key={s.id}
          className="sparkle absolute rounded-full"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            background: 'radial-gradient(circle, rgba(255,244,196,0.95) 0%, rgba(252,211,77,0.6) 45%, rgba(252,211,77,0) 75%)',
            boxShadow: '0 0 8px rgba(253, 224, 71, 0.55)',
            animation: `sparkle ${s.duration}s ease-in-out -${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
