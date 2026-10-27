import React, { useState, useRef, useMemo, useEffect } from "react";
import { ArrowLeft, ArrowRight, Play, X, ShoppingBag, Check, Volume2, VolumeX } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import Number2Currency, { CurrencySymbol } from "../../../Utils/Number2Currency";
import Swal from "sweetalert2";

/**
 * Videos demo por defecto si los productos en base de datos aún no tienen videos asignados en linkvideo.
 */
const DEFAULT_LIFESTYLE_VIDEOS = [
    {
        id: "demo-1",
        title: "Perrito descansando con aire puro",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        cover: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=800&auto=format&fit=crop",
    },
    {
        id: "demo-2",
        title: "Momentos en familia con aire limpio",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        cover: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=800&auto=format&fit=crop",
    },
    {
        id: "demo-3",
        title: "Hogar acogedor y libre de alergias",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        cover: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?q=80&w=800&auto=format&fit=crop",
    },
    {
        id: "demo-4",
        title: "Jugando en casa con aire purificado",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
        cover: "https://images.unsplash.com/photo-1534361960057-19889db98a1e?q=80&w=800&auto=format&fit=crop",
    },
];

/**
 * Helper para formatear precios: enteros sin decimales si es exacto, o con 2 decimales
 */
const formatPrice = (val) => {
    const num = Number(val) || 0;
    const rounded = Math.round(num * 100) / 100;
    const hasDecimals = rounded % 1 !== 0;
    return rounded.toLocaleString("en-US", {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
    });
};

/**
 * Helper para obtener URL de imagen de producto
 */
const getProductImageUrl = (prod) => {
    if (!prod) return "/assets/img/noimage/no_img.jpg";
    if (prod.image) {
        return prod.image.startsWith("http")
            ? prod.image
            : `/storage/images/item/${prod.image}`;
    }
    return "/assets/img/noimage/no_img.jpg";
};

/**
 * Helper para detectar tipo de video (YouTube, Vimeo, MP4 directo) y obtener URLs de embed / thumbnails
 */
const parseVideoSource = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== "string") return null;
    const url = rawUrl.trim();

    // YouTube
    const ytMatch = url.match(
        /(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (ytMatch && ytMatch[1]) {
        const id = ytMatch[1];
        return {
            type: "youtube",
            id,
            embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
            thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
            url,
        };
    }

    // Vimeo
    const vimeoMatch = url.match(
        /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+))/
    );
    if (vimeoMatch && vimeoMatch[1]) {
        const id = vimeoMatch[1];
        return {
            type: "vimeo",
            id,
            embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
            thumbnail: `https://vumbnail.com/${id}.jpg`,
            url,
        };
    }

    // Archivo de video directo (mp4, webm, etc.) o URL regular
    return {
        type: "direct",
        embedUrl: url,
        thumbnail: null,
        url,
    };
};

/**
 * Extrae videos del campo `linkvideo` de cada Item (Item.php cast array).
 * Si el video tiene un producto anexado mediante item_id, lo asocia; si no, queda en null.
 */
const extractVideosFromItems = (items) => {
    if (!items || !Array.isArray(items) || items.length === 0) return [];

    const extracted = [];

    items.forEach((item, itemIdx) => {
        let lv = item?.linkvideo;
        if (!lv) return;

        // Si viene como string JSON, parsearlo
        if (typeof lv === "string") {
            try {
                lv = JSON.parse(lv);
            } catch (e) {
                lv = [lv];
            }
        }

        const videoList = Array.isArray(lv) ? lv : [lv];

        videoList.forEach((v, vIdx) => {
            if (!v) return;

            let url = "";
            let coverFromObj = null;
            let titleFromObj = null;
            let attachedProduct = null;

            if (typeof v === "string") {
                url = v;
                attachedProduct = null;
            } else if (typeof v === "object") {
                url = v.url || v.link || v.src || "";
                coverFromObj = v.cover || v.poster || v.thumbnail || null;
                titleFromObj = v.title || v.name || null;

                if (v.item_id) {
                    const found = items.find((i) => String(i.id) === String(v.item_id));
                    if (found) {
                        attachedProduct = found;
                    } else if (v.item_name) {
                        attachedProduct = {
                            id: v.item_id,
                            name: v.item_name,
                            image: v.item_image,
                            price: v.item_price,
                            discount: v.item_discount,
                            final_price: v.item_final_price || v.item_price,
                            slug: v.item_slug,
                            sku: v.item_sku || null,
                            summary: v.item_summary || null,
                        };
                    }
                } else if (v.product) {
                    attachedProduct = v.product;
                }
            }

            if (!url || typeof url !== "string" || !url.trim()) return;

            const parsed = parseVideoSource(url);
            if (!parsed) return;

            // Determinar imagen de preview
            let cover = coverFromObj;
            if (!cover && parsed.thumbnail) {
                cover = parsed.thumbnail;
            }
            if (!cover && attachedProduct?.image) {
                cover = attachedProduct.image.startsWith("http")
                    ? attachedProduct.image
                    : `/storage/images/item/${attachedProduct.image}`;
            }

            extracted.push({
                id: `prod-${item.id || itemIdx}-video-${vIdx}`,
                url: parsed.url,
                embedUrl: parsed.embedUrl,
                type: parsed.type,
                idVideo: parsed.id,
                cover,
                title: titleFromObj || attachedProduct?.name || item.name || "Video de Producto",
                product: attachedProduct,
            });
        });
    });

    return extracted;
};

/**
 * Tarjeta individual de video en el carrusel:
 * - Reproducción automática silenciosa (muted) al hacer hover.
 * - Limpia sin elementos superpuestos.
 * - Al hacer clic, abre el modal vertical con sonido y barra de progreso.
 */
const VideoCardItem = ({ video, onSelect }) => {
    const videoRef = useRef(null);
    const [imgSrc, setImgSrc] = useState(video.cover || null);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        setImgSrc(video.cover || null);
    }, [video.cover]);

    const handleImgError = () => {
        if (video.type === "youtube" && video.idVideo) {
            setImgSrc(`https://img.youtube.com/vi/${video.idVideo}/hqdefault.jpg`);
        } else if (video.product?.image) {
            const fallback = video.product.image.startsWith("http")
                ? video.product.image
                : `/storage/images/item/${video.product.image}`;
            if (imgSrc !== fallback) {
                setImgSrc(fallback);
            }
        }
    };

    const handleMouseEnter = () => {
        setIsHovered(true);
        if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.play().catch(() => {});
        }
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
        }
    };

    return (
        <div
            onClick={onSelect}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="group relative w-full aspect-[9/16] rounded-[24px] sm:rounded-[28px] md:rounded-[36px] overflow-hidden cursor-pointer select-none bg-neutral-900 shadow-md hover:shadow-xl transition-all duration-300"
        >
            {/* Si es video directo: elemento <video> con mute para hover instantáneo */}
            {video.type === "direct" && video.url ? (
                <>
                    <video
                        ref={videoRef}
                        src={video.url}
                        muted
                        playsInline
                        loop
                        preload="metadata"
                        className={`w-full h-full object-cover transition-opacity duration-300 ${
                            isHovered ? "opacity-100" : "opacity-0"
                        }`}
                    />
                    {!isHovered && imgSrc && (
                        <img
                            src={imgSrc}
                            alt={video.title || "Preview de video"}
                            className="absolute inset-0 w-full h-full object-cover object-center"
                            loading="lazy"
                            onError={handleImgError}
                        />
                    )}
                </>
            ) : isHovered && video.type === "youtube" && video.idVideo ? (
                /* YouTube en hover: reproducir sin sonido sin zoom */
                <iframe
                    src={`https://www.youtube.com/embed/${video.idVideo}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&loop=1&playlist=${video.idVideo}&playsinline=1`}
                    className="w-full h-full border-0 pointer-events-none"
                    allow="autoplay"
                />
            ) : isHovered && video.type === "vimeo" && video.idVideo ? (
                /* Vimeo en hover: reproducir sin sonido sin zoom */
                <iframe
                    src={`https://player.vimeo.com/video/${video.idVideo}?autoplay=1&muted=1&background=1&loop=1`}
                    className="w-full h-full border-0 pointer-events-none"
                    allow="autoplay"
                />
            ) : imgSrc ? (
                /* Imagen de preview estática */
                <img
                    src={imgSrc}
                    alt={video.title || "Preview de video"}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                    onError={handleImgError}
                />
            ) : (
                <div className="w-full h-full bg-gradient-to-br from-neutral-800 to-neutral-950 flex items-center justify-center">
                    <Play className="w-10 h-10 text-white/30" />
                </div>
            )}

            {/* Overlay degradado cinematográfico sutil */}
            <div className={`absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10 transition-opacity duration-300 pointer-events-none ${
                isHovered ? "opacity-20" : "opacity-100"
            }`} />

            {/* Botón Play Circular Centrado (se desvanece suavemente cuando el video se reproduce en hover) */}
            <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                isHovered ? "opacity-0" : "opacity-100"
            }`}>
                <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-black/60 backdrop-blur-xs text-white flex items-center justify-center shadow-xl border border-white/20 transition-all duration-300 group-hover:scale-110 group-hover:bg-black/80">
                    <Play className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 fill-white text-white translate-x-0.5" />
                </div>
            </div>
        </div>
    );
};

/**
 * ProductVideosLarBis — Carrusel de Videos de Productos
 * Modal vertical estilo smartphone (TikTok / Stories 9:16) con barra de progreso, sonido y card inferior.
 */
const ProductVideosLarBis = ({ items = [], data = {}, cart = [], setCart }) => {
    const navigationPrevRef = useRef(null);
    const navigationNextRef = useRef(null);
    const modalVideoRef = useRef(null);
    const iframeRef = useRef(null);

    const [activeVideo, setActiveVideo] = useState(null);
    const [previewProduct, setPreviewProduct] = useState(null);
    const [isAddedToCart, setIsAddedToCart] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);

    // Reiniciar estado de mute y progreso al abrir video
    useEffect(() => {
        if (activeVideo) {
            setIsMuted(false);
            if (modalVideoRef.current) {
                modalVideoRef.current.muted = false;
            }
        }
    }, [activeVideo]);

    // Función para mutear / desmutear de manera continua sin reiniciar la reproducción
    const toggleMute = (e) => {
        if (e) e.stopPropagation();
        const nextMuted = !isMuted;
        setIsMuted(nextMuted);

        if (activeVideo?.type === "youtube" && iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage(
                JSON.stringify({
                    event: "command",
                    func: nextMuted ? "mute" : "unMute",
                    args: [],
                }),
                "*"
            );
        } else if (activeVideo?.type === "vimeo" && iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage(
                JSON.stringify({
                    method: "setVolume",
                    value: nextMuted ? 0 : 1,
                }),
                "*"
            );
        } else if (modalVideoRef.current) {
            modalVideoRef.current.muted = nextMuted;
        }
    };

    // Cerrar modales con tecla Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                if (previewProduct) {
                    setPreviewProduct(null);
                } else if (activeVideo) {
                    setActiveVideo(null);
                }
            }
        };
        if (activeVideo || previewProduct) {
            window.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
        }
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "unset";
        };
    }, [activeVideo, previewProduct]);

    // Timer de barra de progreso para videos en iframe (YouTube / Vimeo)
    useEffect(() => {
        if (!activeVideo) {
            setProgress(0);
            return;
        }

        if (activeVideo.type === "youtube" || activeVideo.type === "vimeo") {
            const duration = 20000; // 20s ciclo historia
            const startTime = Date.now();
            const interval = setInterval(() => {
                const elapsed = (Date.now() - startTime) % duration;
                setProgress((elapsed / duration) * 100);
            }, 100);
            return () => clearInterval(interval);
        }
    }, [activeVideo]);

    // Extraer videos reales de los items (Item.php -> linkvideo)
    const videosList = useMemo(() => {
        const realVideos = extractVideosFromItems(items);
        if (realVideos.length > 0) return realVideos;

        // Fallback demo si los productos en DB aún no tienen videos asignados
        const fallbackItem = items?.[0] || null;
        return DEFAULT_LIFESTYLE_VIDEOS.map((demo, idx) => {
            const parsed = parseVideoSource(demo.url);
            return {
                ...demo,
                embedUrl: parsed?.embedUrl || demo.url,
                type: parsed?.type || "direct",
                // Asignar producto de prueba solo a los primeros para poder contrastar con los que no tienen producto
                product: idx < 2 ? (fallbackItem || {
                    id: demo.id,
                    name: demo.title,
                    price: 249.00,
                    final_price: 199.00,
                    discount: 50.00,
                    image: demo.cover,
                }) : null,
            };
        });
    }, [items]);

    // Mostrar flechas si hay más de 1 video (en mobile/tablet son necesarias para avanzar; en desktop si hay más de 4)
    const hasMoreThanOneVideo = videosList.length > 1;
    const hasMoreThanFourVideos = videosList.length > 4;

    // Agregar al carrito desde el preview simplificado
    const handleAddToCartFromPreview = (productToAdd) => {
        if (!productToAdd) return;

        if (typeof setCart === "function") {
            const newCart = Array.isArray(cart) ? structuredClone(cart) : [];
            const index = newCart.findIndex((x) => x.id === productToAdd.id);
            if (index === -1) {
                newCart.push({ ...productToAdd, quantity: 1 });
            } else {
                newCart[index].quantity = (newCart[index].quantity || 1) + 1;
            }
            setCart(newCart);

            setIsAddedToCart(true);
            setTimeout(() => setIsAddedToCart(false), 2000);

            if (window.Toast) {
                window.Toast.fire({
                    icon: "success",
                    title: `Se añadió "${productToAdd.name}" al carrito`,
                });
            } else {
                Swal.fire({
                    toast: true,
                    position: "top-end",
                    icon: "success",
                    title: `Se añadió al carrito`,
                    text: productToAdd.name,
                    showConfirmButton: false,
                    timer: 2500,
                });
            }
        } else {
            window.location.href = `/product/${productToAdd.slug || productToAdd.id}`;
        }
    };

    // Precios del producto en preview lateral
    const previewPriceNum = Number(previewProduct?.price) || 0;
    const previewFinalPriceNum = Number(previewProduct?.final_price || previewProduct?.price) || 0;
    const previewHasDiscount = Boolean(
        previewProduct?.discount && Number(previewProduct.discount) > 0 && previewFinalPriceNum < previewPriceNum
    );
    const previewDiscountPercent = previewHasDiscount
        ? Math.round(((previewPriceNum - previewFinalPriceNum) / previewPriceNum) * 100)
        : 0;

    // Características del producto en preview lateral
    const previewFeatures = useMemo(() => {
        if (!previewProduct?.features) return [];
        if (Array.isArray(previewProduct.features)) return previewProduct.features;
        if (typeof previewProduct.features === "string") {
            try {
                const parsed = JSON.parse(previewProduct.features);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [previewProduct.features];
            }
        }
        return [];
    }, [previewProduct]);

    return (
        <section
            id={data?.element_id || null}
            className={`max-w-[2000px] mx-auto pt-12 md:pt-16 lg:pt-20 xl:pt-24 bg-white overflow-hidden ${data?.class || ""}`}
        >
            {/* Título opcional si viene configurado en data */}
            {data?.title && (
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-10 text-center">
                    <h2
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-2xl sm:text-3xl md:text-4xl xl:text-5xl font-semibold text-neutral-900 tracking-tight text-center"
                    >
                        {data.title}
                    </h2>
                    {data?.description && (
                        <p
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-sm sm:text-base text-neutral-500 font-light mt-2 max-w-xl mx-auto"
                        >
                            {data.description}
                        </p>
                    )}
                </div>
            )}

            {/* Contenedor del Carrusel de Videos con Flechas en los Extremos */}
            <div className="relative max-w-[1480px] mx-auto px-2 sm:px-4 md:px-6 lg:px-8">
                <div className="flex items-center gap-2 sm:gap-3.5 md:gap-4 lg:gap-5">
                    {/* Flecha Izquierda Exterior */}
                    {hasMoreThanOneVideo && (
                        <button
                            ref={navigationPrevRef}
                            type="button"
                            aria-label="Video anterior"
                            className="shrink-0 z-20 w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border border-neutral-300 bg-white/95 backdrop-blur-md text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                        >
                            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
                        </button>
                    )}

                    {/* Contenedor Swiper Flexible */}
                    <div className="flex-1 min-w-0">
                        <Swiper
                            modules={[Navigation]}
                            spaceBetween={16}
                            slidesPerView={1}
                            navigation={
                                hasMoreThanOneVideo
                                    ? {
                                        prevEl: navigationPrevRef.current,
                                        nextEl: navigationNextRef.current,
                                    }
                                    : false
                            }
                            onInit={(swiper) => {
                                if (hasMoreThanOneVideo) {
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
                                }
                            }}
                            breakpoints={{
                                640: {
                                    slidesPerView: 2,
                                    spaceBetween: 16,
                                },
                                768: {
                                    slidesPerView: 3,
                                    spaceBetween: 20,
                                },
                                1024: {
                                    slidesPerView: 4,
                                    spaceBetween: 24,
                                },
                                1280: {
                                    slidesPerView: 4,
                                    spaceBetween: 24,
                                },
                            }}
                            className="w-full !pb-4 !overflow-hidden"
                        >
                            {videosList.map((video, index) => (
                                <SwiperSlide key={video.id || index} className="!h-auto">
                                    <VideoCardItem
                                        video={video}
                                        onSelect={() => setActiveVideo(video)}
                                    />
                                </SwiperSlide>
                            ))}
                        </Swiper>
                    </div>

                    {/* Flecha Derecha Exterior */}
                    {hasMoreThanOneVideo && (
                        <button
                            ref={navigationNextRef}
                            type="button"
                            aria-label="Siguiente video"
                            className="shrink-0 z-20 w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border border-neutral-300 bg-white/95 backdrop-blur-md text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                        >
                            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
                        </button>
                    )}
                </div>
            </div>

            {/* Modal de Visualización Vertical (Estilo Smartphone / Historia de TikTok 9:16) */}
            {activeVideo && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-4 md:p-6 animate-fadeIn"
                    onClick={() => setActiveVideo(null)}
                >
                    {/* Contenedor Vertical de Smartphone con Proporción Exacta 9:16 y Desplazamiento Suave si se abre el Preview */}
                    <div
                        style={{
                            aspectRatio: "9 / 16",
                            height: "min(86vh, 820px)",
                            width: "auto",
                            maxWidth: "calc(min(86vh, 820px) * 9 / 16)",
                        }}
                        className={`relative w-full rounded-[28px] sm:rounded-[36px] overflow-hidden bg-black shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-white/20 flex flex-col justify-between mx-auto transition-transform duration-500 ease-out ${
                            previewProduct
                                ? "translate-x-0 md:-translate-x-[210px] lg:-translate-x-[225px]"
                                : "translate-x-0"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* 1. Barra de Progreso Superior (Estilo Historia TikTok) */}
                        <div className="absolute top-3.5 left-4 right-14 z-30">
                            <div className="w-full h-1 bg-white/30 backdrop-blur-xs rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-white rounded-full transition-all duration-100 ease-linear"
                                    style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                                />
                            </div>
                        </div>

                        {/* 2. Botones de Control Superior: Mute/Unmute y Cerrar */}
                        <div className="absolute top-2.5 right-3 z-30 flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={toggleMute}
                                aria-label={isMuted ? "Activar sonido" : "Silenciar"}
                                className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-colors backdrop-blur-sm cursor-pointer"
                            >
                                {isMuted ? (
                                    <VolumeX className="w-4 h-4" />
                                ) : (
                                    <Volume2 className="w-4 h-4" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveVideo(null)}
                                aria-label="Cerrar video"
                                className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-colors backdrop-blur-sm cursor-pointer"
                            >
                                <X className="w-4 h-4 stroke-[2.5]" />
                            </button>
                        </div>

                        {/* 3. Reproductor de Video Vertical sin Zoom (Exacto 9:16) */}
                        <div className="absolute inset-0 w-full h-full overflow-hidden bg-black flex items-center justify-center">
                            {activeVideo.type === "youtube" ? (
                                <iframe
                                    ref={iframeRef}
                                    src={`https://www.youtube.com/embed/${activeVideo.idVideo}?autoplay=1&loop=1&playlist=${activeVideo.idVideo}&playsinline=1&controls=0&rel=0&modestbranding=1&enablejsapi=1`}
                                    title={activeVideo.title || "Video"}
                                    className="w-full h-full border-0 block"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : activeVideo.type === "vimeo" ? (
                                <iframe
                                    ref={iframeRef}
                                    src={`https://player.vimeo.com/video/${activeVideo.idVideo}?autoplay=1&loop=1&api=1`}
                                    title={activeVideo.title || "Video"}
                                    className="w-full h-full border-0 block"
                                    allow="autoplay; fullscreen"
                                    allowFullScreen
                                />
                            ) : (
                                <video
                                    ref={modalVideoRef}
                                    src={activeVideo.url}
                                    autoPlay
                                    playsInline
                                    loop
                                    muted={isMuted}
                                    onTimeUpdate={(e) => {
                                        if (e.target.duration > 0) {
                                            setProgress((e.target.currentTime / e.target.duration) * 100);
                                        }
                                    }}
                                    className="w-full h-full object-contain bg-black"
                                />
                            )}
                        </div>

                        {/* 4. Overlay Degradado Inferior (solo si tiene producto anexado) */}
                        {activeVideo.product && (
                            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none z-20" />
                        )}

                        {/* 5. Card de Producto Anexado en la Parte Inferior (solo si tiene producto anexado) */}
                        {activeVideo.product && (
                            <div className="absolute bottom-4 left-3 right-3 sm:left-4 sm:right-4 z-30 pointer-events-auto">
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setPreviewProduct(activeVideo.product);
                                    }}
                                    className="w-full bg-white/95 backdrop-blur-xl border border-white/90 shadow-[0_16px_36px_rgba(0,0,0,0.40)] rounded-[20px] p-2.5 sm:p-3 text-neutral-900 transition-all duration-300 hover:scale-[1.01] cursor-pointer"
                                >
                                    {/* Fila de Información del Producto */}
                                    <div className="flex items-center gap-2.5">
                                        {/* Thumbnail */}
                                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border border-neutral-100 p-1 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
                                            <img
                                                src={getProductImageUrl(activeVideo.product)}
                                                alt={activeVideo.product.name || "Producto"}
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = "/assets/img/noimage/no_img.jpg";
                                                }}
                                            />
                                        </div>

                                        {/* Textos */}
                                        <div className="flex-1 min-w-0">
                                            <span
                                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                className="text-[9px] tracking-wider uppercase font-semibold text-neutral-400 block mb-0.5"
                                            >
                                                Producto en el video
                                            </span>
                                            <h4
                                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                className="font-semibold text-neutral-900 text-xs sm:text-[13px] leading-tight line-clamp-1"
                                                title={activeVideo.product.name}
                                            >
                                                {activeVideo.product.name}
                                            </h4>

                                            {/* Precios */}
                                            <div className="mt-1 flex items-baseline gap-1.5">
                                                <span
                                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                    className="text-xs sm:text-sm font-bold text-neutral-900"
                                                >
                                                    {CurrencySymbol()} {formatPrice(activeVideo.product.final_price || activeVideo.product.price)}
                                                </span>
                                                {activeVideo.product.discount > 0 && (
                                                    <span
                                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                        className="text-[11px] text-neutral-400 line-through font-normal"
                                                    >
                                                        {CurrencySymbol()} {formatPrice(activeVideo.product.price)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Botón para Abrir Drawer Preview */}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setPreviewProduct(activeVideo.product);
                                        }}
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="w-full mt-2 sm:mt-2.5 py-1.5 sm:py-2 px-3 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all shadow-sm hover:shadow active:scale-[0.99] group/btn cursor-pointer"
                                    >
                                        <span>Ver detalle del producto</span>
                                        <svg
                                            className="w-3 h-3 transition-transform duration-300 group-hover/btn:translate-x-0.5"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 5l7 7-7 7"
                                            />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Preview Lateral desde la Derecha (Slide-in Drawer) */}
            <div
                role="dialog"
                aria-modal="true"
                className={`fixed inset-0 z-[100000] transition-opacity duration-300 ${
                    previewProduct ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                }`}
            >
                {/* Backdrop difuminado (oscuro en mobile como antes, sutil en tablet y desktop para ver el video desplazado) */}
                <div
                    className={`fixed inset-0 transition-opacity ${
                        activeVideo
                            ? "bg-black/60 backdrop-blur-xs md:bg-black/15 md:backdrop-blur-none"
                            : "bg-black/60 backdrop-blur-xs"
                    }`}
                    onClick={() => setPreviewProduct(null)}
                />

                {/* Panel Drawer pegado a la derecha con animación slide (10% menos ancho) */}
                <div
                    className={`fixed inset-y-0 right-0 w-full max-w-[414px] sm:max-w-[440px] bg-white shadow-[-16px_0_40px_rgba(0,0,0,0.25)] flex flex-col z-10 transition-transform duration-300 ease-out transform ${
                        previewProduct ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    {/* Header del Drawer */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-white sticky top-0 z-20">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <h3
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-base sm:text-lg font-semibold text-neutral-900 tracking-tight"
                            >
                                Detalle del producto
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPreviewProduct(null)}
                            aria-label="Cerrar vista rápida"
                            className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900 flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5 stroke-[2]" />
                        </button>
                    </div>

                    {/* Contenido con scroll del Drawer */}
                    {previewProduct && (
                        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                            {/* Imagen Principal Cuadrada */}
                            <div className="relative w-full aspect-square rounded-2xl bg-neutral-50 border border-neutral-100 p-6 flex items-center justify-center overflow-hidden group">
                                {previewHasDiscount && (
                                    <div
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="absolute top-4 left-4 z-10 bg-red-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm tracking-wide"
                                    >
                                        -{previewDiscountPercent}% OFF
                                    </div>
                                )}
                                <img
                                    src={getProductImageUrl(previewProduct)}
                                    alt={previewProduct.name || "Producto"}
                                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = "/assets/img/noimage/no_img.jpg";
                                    }}
                                />
                            </div>

                            {/* Información del Producto */}
                            <div className="space-y-3">
                                {/* Badges: Categoría / Marca / SKU */}
                                <div className="flex items-center gap-2 flex-wrap text-xs text-neutral-400">
                                    {previewProduct.category?.name && (
                                        <span className="bg-neutral-100 text-neutral-700 px-2.5 py-0.5 rounded-full font-medium">
                                            {previewProduct.category.name}
                                        </span>
                                    )}
                                    {previewProduct.brand?.name && (
                                        <span className="bg-neutral-100 text-neutral-700 px-2.5 py-0.5 rounded-full font-medium">
                                            {previewProduct.brand.name}
                                        </span>
                                    )}
                                    {previewProduct.sku && (
                                        <span className="uppercase tracking-wider font-mono text-[11px] text-neutral-400">
                                            SKU: {previewProduct.sku}
                                        </span>
                                    )}
                                </div>

                                {/* Título del Producto */}
                                <h2
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="text-xl sm:text-2xl font-bold text-neutral-900 leading-snug"
                                >
                                    {previewProduct.name}
                                </h2>

                                {/* Calificación con estrellas y badge de stock */}
                                <div className="flex items-center gap-2 pt-1 flex-wrap">
                                    <div className="flex items-center text-[#FFCC00] text-sm">
                                        <span>★</span>
                                        <span>★</span>
                                        <span>★</span>
                                        <span>★</span>
                                        <span>★</span>
                                    </div>
                                    <span className="text-xs font-medium text-neutral-500">
                                        4.9 (128 reseñas)
                                    </span>
                                    <span className="text-neutral-300">•</span>
                                    <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                                        <Check className="w-3.5 h-3.5" /> En stock
                                    </span>
                                </div>

                                {/* Precios */}
                                <div className="pt-2 flex items-baseline gap-3">
                                    <span
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight"
                                    >
                                        {CurrencySymbol()} {formatPrice(previewFinalPriceNum)}
                                    </span>
                                    {previewHasDiscount && (
                                        <span
                                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                                            className="text-base sm:text-lg font-medium text-neutral-400 line-through"
                                        >
                                            {CurrencySymbol()} {formatPrice(previewPriceNum)}
                                        </span>
                                    )}
                                </div>

                                {/* Resumen / Descripción simplificada */}
                                {previewProduct.summary && (
                                    <p
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="text-sm text-neutral-600 leading-relaxed pt-2 border-t border-neutral-100"
                                    >
                                        {previewProduct.summary}
                                    </p>
                                )}

                                {/* Lista de características destacadas si existen */}
                                {previewFeatures.length > 0 && (
                                    <div className="pt-3 border-t border-neutral-100">
                                        <h4
                                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                                            className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2"
                                        >
                                            Características destacadas
                                        </h4>
                                        <ul className="space-y-1.5">
                                            {previewFeatures.slice(0, 4).map((feat, fIdx) => (
                                                <li key={fIdx} className="flex items-start gap-2 text-xs sm:text-sm text-neutral-700">
                                                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                                    <span>{typeof feat === "object" ? feat.feature || feat.title || JSON.stringify(feat) : feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Footer con Acciones Pegado al Fondo */}
                    {previewProduct && (
                        <div className="px-6 py-4 border-t border-neutral-100 bg-white sticky bottom-0 z-20 space-y-2.5">
                            <button
                                type="button"
                                onClick={() => handleAddToCartFromPreview(previewProduct)}
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="w-full py-3.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg active:scale-[0.99] cursor-pointer"
                            >
                                {isAddedToCart ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        <span>¡Añadido al carrito!</span>
                                    </>
                                ) : (
                                    <>
                                        <ShoppingBag className="w-4 h-4" />
                                        <span>Añadir al carrito</span>
                                    </>
                                )}
                            </button>

                            <a
                                href={`/product/${previewProduct.slug || previewProduct.id}`}
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="w-full py-2.5 px-4 rounded-xl border border-neutral-200 hover:border-neutral-900 text-neutral-800 hover:text-neutral-900 font-medium text-sm flex items-center justify-center gap-2 transition-all text-center"
                            >
                                <span>Ver producto completo</span>
                                <ArrowRight className="w-4 h-4" />
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default ProductVideosLarBis;
