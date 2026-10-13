import React from 'react';
import { ShieldCheck, Star } from 'lucide-react';

const ClientsSectionRhino = ({ data = {}, items = [], generals = [] }) => {
  const brandLogos = Array.isArray(items) && items.length > 0
    ? items.map(i => (typeof i === 'string' ? i : (i.name || i.title || '')))
    : [];

  if (brandLogos.length === 0 && !data.title) return null;

  return (
    <section className="relative py-20 bg-page-background text-white border-t border-white/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center space-y-12">
        {(data?.section_label || data?.title) && (
          <div className="space-y-3">
            {data?.section_label && (
              <span className="font-mono text-xs text-secondary uppercase tracking-widest">{data.section_label}</span>
            )}
            {data?.title && (
              <h2 className="text-2xl md:text-4xl font-bold tracking-tight">
                {data.title}
              </h2>
            )}
          </div>
        )}

        {/* Marquee Carousel */}
        {brandLogos.length > 0 && (
          <div className="relative flex overflow-x-hidden group">
            <div className="animate-marquee flex items-center space-x-12 whitespace-nowrap py-4">
              {brandLogos.concat(brandLogos).map((brand, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3 rounded-xl border border-white/10 bg-white/[0.02] font-mono text-sm font-semibold text-white/50 hover:text-white hover:border-primary/40 transition-all"
                >
                  {String(brand)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trust Badges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/10 max-w-4xl mx-auto">
          <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/5">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-mono text-white/70">Garantía de Código SLA 100%</span>
          </div>
          <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/5">
            <div className="flex text-yellow-400"><Star className="h-4 w-4 fill-yellow-400" /><Star className="h-4 w-4 fill-yellow-400" /><Star className="h-4 w-4 fill-yellow-400" /><Star className="h-4 w-4 fill-yellow-400" /><Star className="h-4 w-4 fill-yellow-400" /></div>
            <span className="text-xs font-mono text-white/70">5.0 / 5.0 Satisfacción</span>
          </div>
          <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/5">
            <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
            <span className="text-xs font-mono text-white/70">Proyectos a Tiempo Garantizados</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClientsSectionRhino;
