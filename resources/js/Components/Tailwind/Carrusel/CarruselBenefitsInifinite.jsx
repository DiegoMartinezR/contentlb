import React, { useRef } from "react";

/**
 * CarruselBenefitsInifinite - Marquesina de Beneficios LarBis
 * 
 * Características:
 * - Fondo degradado estilizado (#252626 a #a25139)
 * - Marquesina continua infinita con pausa en hover
 * - Efecto de desvanecido suave a los extremos (mask-image)
 * - Tipografía en Epilogue Medium (500)
 * - Icono de estrella delineada (☆) de alta fidelidad visual
 * - Adaptabilidad fluida a todos los dispositivos (Mobile, Tablet, Desktop)
 */

const StarIcon = ({ className = "w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" }) => (
  <svg
    className={`${className} text-white flex-shrink-0 transition-transform duration-300 group-hover/item:scale-110 block`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <g transform="translate(0, 0.5)">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </g>
  </svg>
);

const BenefitIcon = ({ benefit }) => {
  const [hasError, setHasError] = React.useState(false);

  const isImageSymbol =
    !hasError &&
    benefit?.symbol &&
    typeof benefit.symbol === "string" &&
    benefit.symbol.trim() !== "" &&
    benefit.symbol !== "·" &&
    benefit.symbol !== "." &&
    (benefit.symbol.match(/\.(webp|svg|png|jpg|jpeg|gif|avif)$/i) ||
      benefit.symbol.startsWith("/storage/") ||
      benefit.symbol.startsWith("http"));

  if (isImageSymbol) {
    const src =
      benefit.symbol.startsWith("http") || benefit.symbol.startsWith("/storage/")
        ? benefit.symbol
        : `/storage/images/indicator/${benefit.symbol}`;

    return (
      <img
        alt={benefit.name || "Icono"}
        src={src}
        className="w-5 h-5 sm:w-6 sm:h-6 max-h-6 max-w-6 object-contain flex-shrink-0 block transition-transform duration-300 group-hover/item:scale-110"
        onError={() => setHasError(true)}
      />
    );
  }

  return <StarIcon />;
};

const defaultBenefits = [
  { name: "Free Shipping Over $50" },
  { name: "Quality Assurance" },
  { name: "Return within 14 days" },
  { name: "Support 24/7" },
];

const CarruselBenefitsInifinite = ({ items = [], data }) => {
  const containerRef = useRef(null);

  // Filtrar items válidos si provienen de la base de datos
  const validItems =
    Array.isArray(items) && items.length > 0
      ? items.filter(
        (it) => it && it.name && it.name.trim() !== "" && it.name.trim() !== "."
      )
      : [];

  const rawList = validItems.length > 0 ? validItems : defaultBenefits;

  // Garantizar suficientes elementos para un desplazamiento fluido continuo sin huecos
  let displayList = [...rawList];
  while (displayList.length < 8) {
    displayList = [...displayList, ...rawList];
  }

  // Estilo de fondo degradado (#252626 a #a25139)
  const bgGradientStyle = {
    background:
      data?.background ||
      "linear-gradient(90deg, #252626 0%, #a25139 100%)",
  };

  const renderBenefitItem = (benefit, idx, trackKey) => {
    const content = (
      <div className="inline-flex items-center justify-center gap-2 sm:gap-2.5 md:gap-3 group/item transition-transform duration-200">
        <span className="inline-flex items-center justify-center shrink-0">
          <BenefitIcon benefit={benefit} />
        </span>
        <span
          className="inline-flex items-center -mb-1 font-['Epilogue',sans-serif] font-medium text-white text-sm sm:text-sm md:text-[15px] lg:text-base xl:text-lg tracking-[0.01em] whitespace-nowrap select-none drop-shadow-sm"
          style={{ fontFamily: "'Epilogue', sans-serif", fontWeight: 500 }}
        >
          {benefit.name}
        </span>
      </div>
    );

    return (
      <div
        key={`${trackKey}-${idx}`}
        className="inline-flex items-center justify-center mx-5 sm:mx-8 md:mx-10 lg:mx-14 shrink-0"
      >
        {benefit.button_link || benefit.link ? (
          <a
            href={benefit.button_link || benefit.link}
            className="inline-flex items-center justify-center hover:opacity-85 transition-opacity"
            tabIndex={trackKey === "track-2" ? -1 : 0}
          >
            {content}
          </a>
        ) : (
          content
        )}
      </div>
    );
  };

  return (
    <section
      id={data?.element_id || null}
      ref={containerRef}
      role="region"
      aria-label="Beneficios"
      className={`w-full relative overflow-hidden flex items-center py-6 md:py-8 select-none mt-10 lg:mt-20 ${data?.class_container || ""
        }`}
      style={bgGradientStyle}
    >
      {/* Import de fuente Epilogue y animación CSS para la marquesina infinita */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
        @keyframes marquee-scroll-infinite {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .animate-marquee-track {
          animation: marquee-scroll-infinite 35s linear infinite;
        }
        @media (max-width: 640px) {
          .animate-marquee-track {
            animation-duration: 25s;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-marquee-track {
            animation: none !important;
          }
        }
      `}</style>

      {/* Contenedor con efecto de desvanecido en los extremos izquierdo y derecho */}
      <div
        className="w-full relative overflow-hidden flex items-center group"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        }}
      >
        {/* Track 1 */}
        <div className="flex w-max shrink-0 items-center animate-marquee-track group-hover:[animation-play-state:paused]">
          {displayList.map((item, idx) =>
            renderBenefitItem(item, idx, "track-1")
          )}
        </div>

        {/* Track 2 (Espejo para ciclo continuo sin saltos) */}
        <div
          className="flex w-max shrink-0 items-center animate-marquee-track group-hover:[animation-play-state:paused]"
          aria-hidden="true"
        >
          {displayList.map((item, idx) =>
            renderBenefitItem(item, idx, "track-2")
          )}
        </div>
      </div>
    </section>
  );
};

export default CarruselBenefitsInifinite;
