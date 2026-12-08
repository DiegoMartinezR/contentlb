import React, { useRef, useState, useEffect } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import CardProductLarBis from "./Components/CardProductLarBis";
import ProductVideosLarBis from "./ProductVideosLarBis";
import RecentlyViewedHelper from "../../../Utils/RecentlyViewedHelper";

/**
 * ProductLarBis — Componente Carrusel de Productos para LarBis (3.5 Columnas: 3 + 1/2).
 * Título de sección en Epilogue SemiBold centrado, botones de navegación circulares (← →),
 * y tarjetas de alta fidelidad según diseño de referencia.
 *
 * Soporta filtro "recently_viewed":
 * - Muestra productos recientemente vistos por el usuario desde localStorage (sin requerir login).
 * - Muestra así sea 1 solo producto recientemente visto.
 * - Si no ha visto nada o es el primer producto que ve: fallback a productos con boolean 'most_view = true'
 *   y título del campo title de configuración.
 * - Si ya tiene productos vistos: muestra los productos vistos y título "Visto recientemente".
 */
const ProductLarBis = ({
    items = [],
    data = {},
    cart = [],
    setCart,
    filteredData = null,
    filters = null,
}) => {
    // Si se activa la opción de solo videos, delegar a ProductVideosLarBis
    if (data?.only_videos || data?.type === "videos" || data?.mode === "videos") {
        return <ProductVideosLarBis items={items} data={data} cart={cart} setCart={setCart} />;
    }

    const navigationPrevRef = useRef(null);
    const navigationNextRef = useRef(null);

    // Determinar si el filtro "recently_viewed" está activo
    const activeFilters = Array.isArray(filters)
        ? filters
        : Array.isArray(data?.filters)
        ? data.filters
        : typeof data?.filters === "string"
        ? [data.filters]
        : [];

    const isRecentlyViewed =
        activeFilters.includes("recently_viewed") ||
        data?.filter === "recently_viewed" ||
        data?.type === "recently_viewed";

    // Detectar producto actual si estamos en una página de detalle de producto (ej: /product/{slug})
    const currentItem =
        filteredData?.Item ||
        filteredData?.item ||
        (filteredData && typeof filteredData === "object"
            ? Object.values(filteredData).find(
                  (x) => x && typeof x === "object" && (x.id || x.slug)
              )
            : null);
    const currentProductId = currentItem?.id || null;
    const currentProductSlug = currentItem?.slug || null;

    // Estado para productos vistos recientemente desde localStorage
    const [recentProducts, setRecentProducts] = useState(() => {
        if (!isRecentlyViewed) return [];
        return RecentlyViewedHelper.getRecentlyViewed(
            currentProductId,
            currentProductSlug
        );
    });

    useEffect(() => {
        if (!isRecentlyViewed) return;

        const loadRecent = () => {
            const list = RecentlyViewedHelper.getRecentlyViewed(
                currentProductId,
                currentProductSlug
            );
            setRecentProducts(list);
        };

        loadRecent();

        const handleUpdate = () => {
            loadRecent();
        };

        window.addEventListener("recently-viewed-updated", handleUpdate);
        return () => {
            window.removeEventListener("recently-viewed-updated", handleUpdate);
        };
    }, [isRecentlyViewed, currentProductId, currentProductSlug]);

    // Comprobación de si hay productos vistos previamente por el usuario (así sea 1)
    const hasPreviousViews = isRecentlyViewed && recentProducts && recentProducts.length > 0;

    // Productos a mostrar:
    // Si isRecentlyViewed y hay productos vistos previamente: mostrar recentProducts.
    // Si no ha visto nada o es el primer producto que ve: mostrar items del servidor (fallback most_view = true).
    const displayItems = isRecentlyViewed
        ? hasPreviousViews
            ? recentProducts
            : items
        : items;

    // Título a mostrar:
    // Si isRecentlyViewed y hay productos vistos previamente: "Visto recientemente"
    // Si es el primer producto que ve o no ha visto nada: data?.title || "Best Sellers"
    const displayTitle = isRecentlyViewed
        ? hasPreviousViews
            ? "Visto recientemente"
            : (data?.title || "Best Sellers")
        : (data?.title || "Best Sellers");

    if (!displayItems || displayItems.length === 0) return null;

    return (
        <section
            id={data?.element_id || null}
            className={`max-w-[2000px] mx-auto py-12 md:py-20 bg-white overflow-hidden ${data?.class || ""}`}
        >
            {/* Header: Title Centered & Circular Navigation Controls on Right (dentro del contenedor) */}
            <div className="max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="relative flex items-center justify-between mb-8 sm:mb-10">
                    {/* Dummy left spacer to keep title perfectly centered */}
                    <div className="w-10 sm:w-24 hidden sm:block pointer-events-none" />

                    {/* Section Title — Epilogue SemiBold */}
                    <div className="flex-1 text-center">
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-4xl md:text-5xl xl:text-[52px] font-semibold text-neutral-900 text-center"
                        >
                            {displayTitle}
                        </h2>
                        {data?.description && !hasPreviousViews && (
                            <p
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-sm text-neutral-500 font-light mt-1.5 max-w-xl mx-auto"
                            >
                                {data.description}
                            </p>
                        )}
                    </div>

                    {/* Swiper Navigation Circular Buttons (← →) */}
                    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                        <button
                            ref={navigationPrevRef}
                            type="button"
                            aria-label="Anterior"
                            className="w-9 h-9 sm:w-12 sm:h-12 rounded-full border border-neutral-300 bg-white text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed shadow-none"
                        >
                            <ArrowLeft className="w-6 h-6 stroke-[1.8]" />
                        </button>
                        <button
                            ref={navigationNextRef}
                            type="button"
                            aria-label="Siguiente"
                            className="w-9 h-9 sm:w-12 sm:h-12 rounded-full border border-neutral-300 bg-white text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed shadow-none"
                        >
                            <ArrowRight className="w-6 h-6 stroke-[1.8]" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Swiper Carousel: Alineado a la izquierda con el contenedor, extendido a la derecha en todo el ancho */}
            <div className="w-full px-6 sm:pr-0 sm:pl-6 lg:pl-[max(2rem,calc((100%-1400px)/2))] 2xl:pl-10">
                <Swiper
                    modules={[Navigation, Autoplay]}
                    spaceBetween={20}
                    slidesPerView={1}
                    navigation={{
                        prevEl: navigationPrevRef.current,
                        nextEl: navigationNextRef.current,
                    }}
                    onInit={(swiper) => {
                        setTimeout(() => {
                            if (
                                navigationPrevRef.current &&
                                navigationNextRef.current
                            ) {
                                swiper.params.navigation.prevEl =
                                    navigationPrevRef.current;
                                swiper.params.navigation.nextEl =
                                    navigationNextRef.current;
                                swiper.navigation.init();
                                swiper.navigation.update();
                            }
                        });
                    }}
                    breakpoints={{
                        480: { slidesPerView: 2, spaceBetween: 16 },
                        768: { slidesPerView: 2.5, spaceBetween: 30 },
                        1024: { slidesPerView: 3.5, spaceBetween: 40 },
                        1280: { slidesPerView: 3.5, spaceBetween: 40 },
                    }}
                    className="w-full !pt-2 !pb-6 !overflow-hidden"
                >
                    {displayItems.map((prod, i) => (
                        <SwiperSlide key={prod.id || prod.slug || i} className="!h-auto flex flex-col">
                            <CardProductLarBis
                                product={prod}
                                cart={cart}
                                setCart={setCart}
                            />
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </section>
    );
};

export default ProductLarBis;
