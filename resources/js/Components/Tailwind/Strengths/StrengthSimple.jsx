import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";

// Helper para resolver la ruta de la imagen o usar el fallback noimagen.jpg
const resolveStrengthImage = (image) => {
    if (!image || typeof image !== "string" || image.trim() === "") {
        return "/assets/img/noimage/noimagen.jpg";
    }
    const sanitized = image.trim();
    if (
        /^(https?:)?\/\//i.test(sanitized) ||
        sanitized.startsWith("blob:") ||
        sanitized.startsWith("data:")
    ) {
        return sanitized;
    }
    if (sanitized.startsWith("/")) {
        return sanitized;
    }
    return `/storage/images/strength/${sanitized}`;
};

const StrengthSimple = ({ items = [], data = {} }) => {
    // Filtrar estrictamente items válidos y visibles
    const validItems = Array.isArray(items)
        ? items.filter((item) => {
              if (!item) return false;
              if (
                  item.visible !== undefined &&
                  (item.visible === false ||
                      item.visible === 0 ||
                      item.visible === "0")
              ) {
                  return false;
              }
              if (
                  item.status !== undefined &&
                  (item.status === false ||
                      item.status === 0 ||
                      item.status === "0")
              ) {
                  return false;
              }
              return Boolean(item.name || item.image || item.title);
          })
        : [];

    // Si no hay ningún item válido, no se muestra nada
    if (validItems.length === 0) {
        return null;
    }

    const title = data?.title || "How Coway helps other industries";
    const subtitle = data?.subtitle || data?.description || null;

    // Activar loop cuando sean 4 o más items
    const shouldLoop = validItems.length >= 4;

    // Para un loop suave y continuo en Swiper cuando hay 4 o pocos items visibles simultáneamente
    const slideItems =
        shouldLoop && validItems.length < 8
            ? [...validItems, ...validItems]
            : validItems;

    // Estilo tipográfico Epilogue consistente con la identidad de LarBis
    const fontStyle = {
        fontFamily:
            "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    return (
        <section
            id={data?.element_id || null}
            className={`py-12 sm:py-16 md:py-20 xl:py-24 bg-white text-neutral-900 overflow-hidden ${
                data?.class_section || ""
            }`}
            style={fontStyle}
        >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
                {/* Título principal centrado */}
                {title && (
                    <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 md:mb-12">
                        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[38px] font-bold text-neutral-900 tracking-tight leading-tight">
                            {title}
                        </h2>
                        {subtitle && (
                            <p className="mt-2.5 text-sm sm:text-base text-neutral-500 leading-relaxed font-normal">
                                {subtitle}
                            </p>
                        )}
                    </div>
                )}

                {/* Carrusel Swiper acotado a exactamente 4 items visibles */}
                <div className="w-full relative overflow-hidden">
                    <Swiper
                        modules={[Autoplay]}
                        spaceBetween={50}
                        slidesPerView={1}
                        loop={shouldLoop}
                        autoplay={{
                            delay: 2600,
                            disableOnInteraction: false,
                            pauseOnMouseEnter: true,
                        }}
                        speed={750}
                        breakpoints={{
                            480: {
                                slidesPerView: 2,
                                spaceBetween: 16,
                            },
                            768: {
                                slidesPerView: 3,
                                spaceBetween: 18,
                            },
                            1024: {
                                slidesPerView: 4,
                                spaceBetween: 20,
                            },
                        }}
                        className="overflow-hidden"
                    >
                        {slideItems.map((item, index) => {
                            const imageSrc = resolveStrengthImage(item.image);
                            const itemName = item.name || item.title || "";
                            const itemLink = item.link || item.url || null;

                            const CardContent = (
                                <div className="group flex flex-col items-center w-full select-none cursor-pointer">
                                    {/* Contenedor de Imagen oscura con esquinas redondeadas idénticas al diseño */}
                                    <div className="max-w-xs relative w-full aspect-[4/3] rounded-2xl sm:rounded-[22px] md:rounded-[26px] overflow-hidden bg-[#222222] shadow-xs transition-all duration-300  group-hover:shadow-md">
                                        <img
                                            src={imageSrc}
                                            alt={itemName}
                                            className="w-full h-full object-cover object-center block transition-transform duration-500 ease-out group-hover:scale-105 pointer-events-none"
                                            onError={(e) => {
                                                e.target.src =
                                                    "/assets/img/noimage/noimagen.jpg";
                                            }}
                                        />
                                    </div>

                                    {/* Nombre / Título de la industria o fortaleza debajo de la tarjeta */}
                                    {itemName && (
                                        <h3 className="mt-3.5 sm:mt-4 text-base sm:text-lg md:text-xl font-medium text-neutral-800 text-center tracking-tight transition-colors duration-200 group-hover:text-primary">
                                            {itemName}
                                        </h3>
                                    )}
                                </div>
                            );

                            return (
                                <SwiperSlide
                                    key={`${item.id || index}-${index}`}
                                    className="h-auto"
                                >
                                    {itemLink ? (
                                        <a
                                            href={itemLink}
                                            target={
                                                itemLink.startsWith("http")
                                                    ? "_blank"
                                                    : undefined
                                            }
                                            rel={
                                                itemLink.startsWith("http")
                                                    ? "noopener noreferrer"
                                                    : undefined
                                            }
                                            className="block w-full focus:outline-none"
                                        >
                                            {CardContent}
                                        </a>
                                    ) : (
                                        <div className="w-full">
                                            {CardContent}
                                        </div>
                                    )}
                                </SwiperSlide>
                            );
                        })}
                    </Swiper>
                </div>
            </div>
        </section>
    );
};

export default StrengthSimple;
