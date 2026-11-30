import { useEffect, useState } from 'react';
import GameBoard from './components/GameBoard';
import Petals from './components/Petals';
import Sparkles from './components/Sparkles';
import desktopBg from './assets/neo-kyoto-desktop.jpg';
import mobileBg from './assets/neo-kyoto-mobile.jpg';

export default function App() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 900);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const bg = isMobile ? mobileBg : desktopBg;

  return (
    <main className="neo-root">
      <div
        className="neo-bg"
        style={{ backgroundImage: `url(${bg})` }}
      />
      <div className="neo-bg-overlay" />
      <div className="neo-bloom neo-bloom-a" />
      <div className="neo-bloom neo-bloom-b" />
      <div className="neo-bloom neo-bloom-c" />

      <Petals />
      <Sparkles />

      <section className="relative z-10 h-full w-full">
        <GameBoard />
      </section>
    </main>
  );
}
