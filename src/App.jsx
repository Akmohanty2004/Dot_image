import React from 'react';
import ParticleCanvas from './components/ParticleCanvas';

const App = () => (
  <main className="fixed inset-0 w-screen h-screen bg-black overflow-hidden select-none">
    <ParticleCanvas />
  </main>
);

export default App;
