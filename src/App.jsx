import React from 'react';
import ParticleCanvas from './components/ParticleCanvas';

export default function App() {
  return (
    <main className="fixed inset-0 w-screen h-screen bg-black overflow-hidden select-none">
      <ParticleCanvas />
    </main>
  );
}
