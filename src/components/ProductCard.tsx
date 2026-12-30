import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { formatMAD } from '@/data/catalog';
import LazyImage from '@/components/LazyImage';
import { useCart } from '@/contexts/CartContext';
import { useI18n } from '@/contexts/I18nContext';
import { useRatings } from '@/hooks/useRatings';
import { sizeLabels } from '@/components/portal/product';

interface Props {
  product: any;
}

const ProductCard: React.FC<Props> = ({ product }) => {
  const variants = product.variants || [];
  const minPrice = variants.length
    ? Math.min(...variants.map((v: any) => v.price))
    : product.price;

  const { addToCart } = useCart();
  const { lang } = useI18n();
  const en = lang === 'en';
  const rating = useRatings()[product.id];
  const sizes = sizeLabels(product);

  // One choice (or none) can go straight to the saucer; several need the size picker.
  const buy = (e: React.MouseEvent) => {
    if (variants.length > 1) return; // follow the link to choose a size
    e.preventDefault(); e.stopPropagation();
    const v = variants[0];
    addToCart({
      product_id: product.id, variant_id: v?.id, name: product.name, variant_title: v?.title,
      sku: v?.sku || product.sku, price: minPrice, image: product.images?.[0], handle: product.handle,
    });
  };

  const innerRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent) => {
    const el = innerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `rotateX(${(-py * 11).toFixed(2)}deg) rotateY(${(px * 13).toFixed(2)}deg) translateY(-8px) scale(1.02)`;
  };
  const handleLeave = () => {
    const el = innerRef.current;
    if (el) el.style.transform = '';
  };

  return (
    <Link to={`/products/${product.handle}`} className="group block card3d">
      <div
        ref={innerRef}
        className="card3d-inner"
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
      >
        <div className="relative overflow-hidden aspect-square">

          <LazyImage
            src={product.images?.[0]}
            alt={product.name}
            wrapperClassName="card3d-pop w-full h-full"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div className="card3d-glare" />
          {/* bottom gradient + orange accent line */}
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/35 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#F25E00] via-[#FF9438] to-[#E04E00]" />

          {/* quick view chip */}
          <span className="card3d-pop absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-white/90 dark:bg-black/70 text-black dark:text-[#FF9438] flex items-center justify-center opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-md">
            <ArrowUpRight size={16} />
          </span>

          {product.tags?.includes('limited') && (
            <span className="absolute top-3 left-3 z-10 bg-[#0B0B0B] text-[#FF9438] border border-[#F25E00]/50 text-[10px] tracking-[0.15em] uppercase px-3 py-1 rounded-md font-bold shadow">
              حصري
            </span>
          )}
          {product.tags?.includes('new') && !product.tags?.includes('limited') && (
            <span className="absolute top-3 left-3 z-10 bg-[#F25E00] text-white text-[10px] tracking-[0.15em] uppercase px-3 py-1 rounded-md font-bold shadow">
              جديد
            </span>
          )}
          {product.tags?.includes('bestseller') && (
            <span className="absolute bottom-3 left-3 z-10 bg-white text-[#0B0B0B] text-[10px] tracking-[0.15em] uppercase px-3 py-1 rounded-md font-bold shadow">
              الأكثر مبيعاً
            </span>
          )}
        </div>

        <div className="card3d-pop px-3 pt-3 pb-3 md:px-4 md:pb-4">
          <h3 className="font-serif text-sm md:text-base font-bold text-[#141414] dark:text-[#F4F1E9] leading-snug line-clamp-1">{product.name}</h3>
          {rating && (
            <p className="mt-1 text-xs text-[#D4A017]" aria-label={`${rating.avg.toFixed(1)} / 5`}>
              {'★'.repeat(Math.round(rating.avg))}<span className="opacity-30">{'★'.repeat(5 - Math.round(rating.avg))}</span> <span className="text-[#8D8D8D]">({rating.count})</span>
            </p>
          )}
          <p className="pt-price mt-1 text-base font-extrabold text-[#F25E00]">
            {variants.length > 1 ? (en ? 'From ' : 'من ') : ''}{formatMAD(minPrice)}
          </p>
          <p className="min-h-4 truncate text-[11px] text-[#8D8D8D]" dir="ltr">{sizes.join(' · ')}</p>
          <span role="button" tabIndex={variants.length > 1 ? undefined : 0} onClick={buy} onKeyDown={(e) => { if (e.key === 'Enter') buy(e as any); }}
            className="mt-2 block rounded-lg bg-[#F25E00] py-2 text-center text-xs font-bold text-white transition-colors hover:bg-[#d65300]">
            {variants.length > 1 ? (en ? 'Choose size' : 'اختار المقاس') : (en ? 'Add to cart' : 'أضف إلى السلة')}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
