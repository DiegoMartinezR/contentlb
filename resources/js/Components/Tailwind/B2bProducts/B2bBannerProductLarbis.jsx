import React, { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import CardProductSearchLarBis from "../Products/Components/CardProductSearchLarBis";
import CartModalRainstar from "../Components/CartModalRainstar";

// Resolver URL de banner
const resolveBannerAsset = (value) => {
    if (!value) return "";
    const sanitized = String(value).trim();
    if (sanitized === "") return "";
    if (/^(https?:)?\/\//i.test(sanitized) || sanitized.startsWith("blob:") || sanitized.startsWith("data:") || sanitized.startsWith("/")) {
        return sanitized;
    }
    return `/storage/images/b2b_banner/${sanitized}`;
};

const B2bBannerProductLarbis = ({ data = {}, items = [], generals = [] }) => {
    // Carrito de compras
    const [cart, setCart] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("cart") || "[]");
        } catch {
            return [];
        }
    });
    const [modalOpen, setModalOpen] = useState(false);
    const [lastAddedItem, setLastAddedItem] = useState(null);

    // Filtrar estrictamente banners visibles de BD que cuenten con sus productos anexados (mínimo 2)
    const validBanners = Array.isArray(items)
        ? items.filter((b) => {
            if (!b) return false;
            const isVisible = b.visible === true || b.visible === 1 || b.visible === "1";
            if (!isVisible) return false;
            if (b.status !== undefined && (b.status === false || b.status === 0 || b.status === "0")) {
                return false;
            }

            // Validar que tenga items anexados válidos (mínimo 2 productos del modelo Item)
            const attachedItems = Array.isArray(b.items)
                ? b.items.filter((item) => Boolean(item && (item.name || item.id)))
                : [];

            return attachedItems.length >= 2;
        })
        : [];

    // Si no hay banners válidos o no tienen sus productos anexados, no se muestra la sección
    if (validBanners.length === 0) {
        return null;
    }

    return (
        <section
            id={data?.element_id || "b2b-banner-products"}
            className={`pt-10 sm:pt-12 md:pt-20 bg-white text-neutral-900 font-['Epilogue',sans-serif] ${data?.class_section || ""}`}
        >
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
                <div className="flex flex-col gap-12 sm:gap-16 lg:gap-20">
                    {validBanners.map((banner, index) => {
                        const bannerImgUrl = resolveBannerAsset(banner.image);
                        const bannerItems = Array.isArray(banner.items) ? banner.items : [];

                        // Alternancia: par (banner izquierda, productos derecha), impar (productos izquierda, banner derecha)
                        const isRight = index % 2 === 1;
                        const isCarousel = bannerItems.length > 2;

                        return (
                            <article
                                key={banner.id || index}
                                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-stretch"
                            >
                                {/* ============================================================ */}
                                {/* COLUMNA DEL BANNER DE IMAGEN                                 */}
                                {/* ============================================================ */}
                                <div
                                    className={`w-full lg:col-span-6 xl:col-span-7 flex flex-col justify-center ${isRight ? "order-1 lg:order-2" : "order-1 lg:order-1"
                                        }`}
                                >
                                    <div className="relative w-full h-full min-h-[260px] sm:min-h-[340px] md:min-h-[400px] lg:min-h-full rounded-[24px] sm:rounded-[32px] overflow-hidden bg-[#DCE7EC] shadow-xs group transition-all duration-300">
                                        {banner.banner_url ? (
                                            <a
                                                href={banner.banner_url}
                                                target={banner.banner_url.startsWith("http") ? "_blank" : "_self"}
                                                rel="noopener noreferrer"
                                                className="w-full h-full block"
                                            >
                                                {bannerImgUrl ? (
                                                    <img
                                                        src={bannerImgUrl}
                                                        alt={banner.title || "Banner B2B"}
                                                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                                                        onError={(e) => {
                                                            e.target.style.display = "none";
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-[#DCE7EC] min-h-[320px] flex items-center justify-center" />
                                                )}
                                            </a>
                                        ) : bannerImgUrl ? (
                                            <img
                                                src={bannerImgUrl}
                                                alt={banner.title || "Banner B2B"}
                                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                                                onError={(e) => {
                                                    e.target.style.display = "none";
                                                }}
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-[#DCE7EC] min-h-[320px] flex items-center justify-center" />
                                        )}
                                    </div>
                                </div>

                                {/* ============================================================ */}
                                {/* COLUMNA DE PRODUCTOS ANEXADOS (2 FIJOS O CARRUSEL >2)        */}
                                {/* ============================================================ */}
                                <div
                                    className={`w-full lg:col-span-6 xl:col-span-5 flex flex-col justify-center ${isRight ? "order-2 lg:order-1" : "order-2 lg:order-2"
                                        }`}
                                >
                                    {isCarousel ? (
                                        /* Carrusel automático con Swiper si son más de 2 productos */
                                        <div className="w-full overflow-hidden">
                                            <Swiper
                                                modules={[Autoplay]}
                                                autoplay={{
                                                    delay: 3500,
                                                    disableOnInteraction: false,
                                                    pauseOnMouseEnter: true,
                                                }}
                                                loop={true}
                                                slidesPerView={2}
                                                spaceBetween={16}
                                                breakpoints={{
                                                    0: {
                                                        slidesPerView: 1.2,
                                                        spaceBetween: 12,
                                                    },
                                                    480: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 16,
                                                    },
                                                }}
                                                className="w-full !pb-2"
                                            >
                                                {bannerItems.map((prod, pIdx) => (
                                                    <SwiperSlide key={prod.id || pIdx} className="!h-auto flex">
                                                        <div className="w-full flex-1 h-full">
                                                            <CardProductSearchLarBis
                                                                product={prod}
                                                                cart={cart}
                                                                setCart={setCart}
                                                            />
                                                        </div>
                                                    </SwiperSlide>
                                                ))}
                                            </Swiper>
                                        </div>
                                    ) : (
                                        /* Grilla de 2 columnas exactamente para 2 productos */
                                        <div className="grid grid-cols-2 gap-3 sm:gap-4 h-full items-stretch">
                                            {bannerItems.map((prod, pIdx) => (
                                                <div key={prod.id || pIdx} className="h-full">
                                                    <CardProductSearchLarBis
                                                        product={prod}
                                                        cart={cart}
                                                        setCart={setCart}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>

            {/* Modal de Carrito */}
            <CartModalRainstar
                modalOpen={modalOpen}
                setModalOpen={setModalOpen}
                item={lastAddedItem}
                cart={cart}
                setCart={setCart}
            />
        </section>
    );
};

export default B2bBannerProductLarbis;
