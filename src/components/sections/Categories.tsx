import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/contexts/I18nContext';
import { BRANDS } from '@/data/styles';
import Planets from '@/components/portal/Planets';
import { matchesCat } from '@/lib/collectionMatch';

interface Cat {
  id: string;
  title: string;
  title_ar?: string | null;
  slug: string;
  parent_id: string | null;
  cover_image?: string | null;
  banner_image?: string | null;
  icon?: string | null;
  is_featured?: boolean;
}

interface Promo {
  id?: string;
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  cta_label?: string;
  cta_link?: string;
  image?: string;
  bg?: string;
  accent?: string;
}

const Categories: React.FC<{ products?: any[] }> = ({ products = [] }) => {
  const { lang } = useI18n();
  const [cats, setCats] = useState<Cat[]>([]);
  const [subcats, setSubcats] = useState<Cat[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);

  useEffect(() => {
    supabase
      .from('pts_categories')
      .select('id,title,title_ar,slug,parent_id,cover_image,banner_image,icon,is_featured')
      .eq('is_visible', true)
      .order('position')
      .then(({ data }) => {
        // Hide archived collections from the storefront (archived column may not exist on old rows)
        const visible = (data as any[] || []).filter((c) => c?.archived !== true);
        // Homepage shows only the collections the owner curated (starred as
        // "Featured" in the Categories admin panel) — everything else is one
        // click away via "View All Collections". Falls back to showing
        // everything if the owner hasn't curated any yet, so the section is
        // never empty on a fresh store.
        const curated = visible.filter((c) => c.is_featured === true);
        const top = visible.filter((c) => !c.parent_id);
        const starred = curated.filter((c) => !c.parent_id);
        setSubcats(visible.filter((c) => c.parent_id) as Cat[]);
        setCats((starred.length > 0 ? starred : top) as Cat[]);
      });

    supabase
      .from('pts_site_settings')
      .select('promotions')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const list = Array.isArray(data?.promotions) ? (data!.promotions as Promo[]) : [];
        setPromos(list.filter((p) => p && p.enabled !== false));
      });
  }, []);

  const items =
    cats.length > 0
      ? cats.map((c, i) => ({
          title: lang === 'ar' && c.title_ar ? c.title_ar : c.title,
          handle: c.slug,
          count: products.filter((p) => [c, ...subcats.filter((x) => x.parent_id === c.id)].some((x) => matchesCat(p, x))).length,
          image: c.cover_image || c.banner_image || c.icon || BRANDS[i % BRANDS.length].image,
        }))
      : BRANDS.map((b) => ({ title: b.title, handle: b.handle, image: b.image, count: 0 }));

  return (
    <>
      {/* ─── PROMOTIONS (owner-controlled via Settings → promotions) ─── */}
      {promos.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-16">
          <div className="grid gap-6 md:grid-cols-1">
            {promos.map((p, i) => (
              <div
                key={p.id || i}
                className="relative overflow-hidden rounded-3xl min-h-[220px] md:min-h-[280px] flex items-center"
                style={{ backgroundColor: p.bg || '#0F0F0F' }}
              >
                {p.image && (
                  <img
                    src={p.image}
                    alt={p.title || 'Promotion'}
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
                <div className="relative z-10 p-8 md:p-12 max-w-xl">
                  <h3 className="font-serif text-3xl md:text-5xl text-white mb-3">{p.title}</h3>
                  {p.subtitle && <p className="text-white/80 mb-6 text-base md:text-lg">{p.subtitle}</p>}
                  {p.cta_label && (
                    <Link
                      to={p.cta_link || '/shop'}
                      className="inline-block px-7 py-3 rounded-full text-sm font-medium tracking-wide text-white transition-transform hover:scale-105"
                      style={{ backgroundColor: p.accent || '#F25E00' }}
                    >
                      {p.cta_label}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Planets items={items} />
    </>
  );
};

export default Categories;
