import React from 'react';
import { createPortal } from 'react-dom';
import Vortex from './Vortex';

/** The "swallowed by the galaxy" moment between the home page and the shop. */
const Warp: React.FC = () =>
  createPortal(
    <div className="pt-warp" aria-hidden>
      <div className="pt-warp-galaxy"><Vortex inner={0.12} speed={5} className="h-full w-full" /></div>
      <div className="pt-warp-hole" />
    </div>,
    document.body,
  );

export default Warp;
