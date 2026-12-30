import React from 'react';
import { useLocation } from 'react-router-dom';
import Starfield from './Starfield';
import { SaucerIcon } from './Saucer';

/** A slim orbiting sky that ties inner pages to the home portal. */
const SpaceBand: React.FC = () => {
  if (useLocation().pathname === '/') return null;
  return (
    <div className="pt-space pt-band" aria-hidden>
      <Starfield density={55} />
      <span className="pt-band-ring" />
      <span className="pt-band-planet" />
      <span className="pt-band-ship"><SaucerIcon size={34} /></span>
    </div>
  );
};

export default SpaceBand;
