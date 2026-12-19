ximport React from 'react';
import { createRoot } from 'react-dom/client';
import ShapeWaves from './ShapeWaves.jsx';

const mount = document.getElementById('hero-waves-root');

if (mount) {
  createRoot(mount).render(
    <ShapeWaves
      text="DIRECTED BY: PARDO"
      fontFamily='Georgia, "Times New Roman", serif'
      fontWeight={700}
      textSize={0.28}
      shapes="mixed"
      cellSize={10}
      dotSize={0.75}
      color="#8fefff"
      hoverColor="#ffffff"
      backgroundColor="#0b0b0c"
      speed={1}
      scale={1}
      contrast={1.1}
      brightness={0.55}
      flow={0}
      direction={0}
      fade={0.18}
      interactive={true}
      splashRadius={52}
      splashStrength={0.65}
      glow={0.45}
      intro={true}
      introDuration={1.6}
      paused={false}
    />
  );
}
