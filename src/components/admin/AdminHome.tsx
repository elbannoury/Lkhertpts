import React from 'react';
import CountUp from './CountUp';
import Starfield from '@/components/portal/Starfield';
import { SaucerIcon } from '@/components/portal/Saucer';

interface Card { id: string; label: string; icon: React.ElementType; count?: number; hint: string }

/** Staff landing page: only the areas this admin was granted. */
const AdminHome: React.FC<{ name: string; cards: Card[]; onOpen: (id: string) => void }> = ({ name, cards, onOpen }) => (
  <div className="space-y-6">
    <div className="relative overflow-hidden rounded-2xl bg-[#0B0B0B] p-6 text-white sm:p-8">
      <Starfield density={50} />
      <div className="relative flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#D4A017]">Welcome back</p>
          <p className="font-serif text-2xl font-bold sm:text-3xl">{name}</p>
        </div>
        <SaucerIcon size={64} className="pt-float shrink-0 drop-shadow-[0_0_14px_#F25E00]" />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c, i) => (
        <button key={c.id} onClick={() => onOpen(c.id)} style={{ animationDelay: `${i * 70}ms` }} className="ops-card rounded-xl border border-[#eadfce] bg-white p-5 text-left">
          <c.icon size={20} className="mb-3 text-[#F25E00]" />
          {c.count !== undefined && <p className="font-serif text-3xl font-bold"><CountUp value={c.count} /></p>}
          <p className="text-sm font-semibold">{c.label}</p>
          <p className="text-xs text-[#8D8D8D]">{c.hint}</p>
        </button>
      ))}
    </div>
  </div>
);

export default AdminHome;
