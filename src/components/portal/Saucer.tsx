import React, { useEffect, useState } from 'react';

export const SaucerIcon: React.FC<{ size?: number; className?: string }> = ({ size = 26, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="M10 14c0-4 2.5-7 6-7s6 3 6 7" />
    <ellipse cx="16" cy="17" rx="13" ry="5" />
    <path d="M11 24l-2 4M16 25v4M21 24l2 4" stroke="#F25E00" />
  </svg>
);

/** Last tap position, so an added painting can fly from the button to the saucer. */
let origin = { x: 0, y: 0 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { origin = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
}

/** Animates the artwork into [data-saucer]. Resolves when it lands (or at once if it can't run). */
export const flyToSaucer = (image?: string): Promise<void> => {
  const target = document.querySelector<HTMLElement>('[data-saucer]');
  if (!image || !target || !('animate' in Element.prototype) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  const to = target.getBoundingClientRect();
  const from = origin.x || origin.y ? origin : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const el = document.createElement('img');
  el.src = image; el.alt = ''; el.className = 'pt-flyer';
  el.style.left = `${from.x - 32}px`; el.style.top = `${from.y - 32}px`;
  document.body.appendChild(el);
  const dx = to.left + to.width / 2 - from.x, dy = to.top + to.height / 2 - from.y;
  return new Promise((done) => {
    const finish = () => {
      if (!el.isConnected) return;
      el.remove();
      target.classList.remove('pt-catch'); void target.offsetWidth; target.classList.add('pt-catch');
      done();
    };
    el.animate(
      [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(.8) rotate(12deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(40deg)`, opacity: 0.3 }],
      { duration: 750, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' },
    ).onfinish = finish;
    setTimeout(finish, 1100); // background tabs can stall animations
  });
};
