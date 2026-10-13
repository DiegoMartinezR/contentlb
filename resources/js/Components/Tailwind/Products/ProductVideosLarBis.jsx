import React, { useState, useRef, useMemo, useEffect } from "react";
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

/**
 * Videos demo por defecto si los productos en base de datos aún no tienen videos asignados en linkvideo.
 * Reflejan exactamente el estilo de vida de la referencia (mascotas, familia, hogar limpio con purificador de aire).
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
 * Extrae videos del campo `linkvideo` de cada Item (Item.php cast array)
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

            if (typeof v === "string") {
                url = v;
            } else if (typeof v === "object") {
                url = v.url || v.link || v.src || "";
                coverFromObj = v.cover || v.poster || v.thumbnail || null;
                titleFromObj = v.title || v.name || null;
            }

            if (!url || typeof url !== "string" || !url.trim()) return;

            const parsed = parseVideoSource(url);
            if (!parsed) return;

            // Determinar imagen de preview:
            // 1. Cover explícito en el objeto del video
            // 2. Thumbnail generado del video (YouTube / Vimeo) para mostrar el frame real del video
            // 3. Imagen del producto solo como último recurso
            let cover = coverFromObj;
            if (!cover && parsed.thumbnail) {
                cover = parsed.thumbnail;
            }
            if (!cover && item.image) {
                cover = item.image.startsWith("http")
                    ? item.image
                    : `/storage/images/item/${item.image}`;
            }

            extracted.push({
                id: `prod-${item.id || itemIdx}-video-${vIdx}`,
                url: parsed.url,
                embedUrl: parsed.embedUrl,
                type: parsed.type,
                idVideo: parsed.id,
                cover,
                title: titleFromObj || item.name || "Video de Producto",
                product: item,
            });
        });
    });

    return extracted;
};

/**
 * Tarjeta individual de video con preview de imagen del video y reproducción fluida
 */
const VideoCardItem = ({ video, onSelect }) => {
    const videoRef = useRef(null);
    const [imgSrc, setImgSrc] = useState(video.cover || null);

    // Si video.cover cambia, sincronizar estado local
    useEffect(() => {
        setImgSrc(video.cover || null);
    }, [video.cover]);

    const handleImgError = () => {
        // Fallback de YouTube: si falla maxresdefault, usar hqdefault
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
        if (videoRef.current) {
            videoRef.current.play().catch(() => { });
        }
    };

    const handleMouseLeave = () => {
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0.5;
        }
    };

    return (
        <div
            onClick={onSelect}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="group relative w-full aspect-[9/16] sm:aspect-[10/16] rounded-[24px] sm:rounded-[28px] md:rounded-[50px] overflow-hidden cursor-pointer "
        >
            {/* Imagen Preview del Video (YouTube / Vimeo / Cover) */}
            {imgSrc ? (
                <img
                    src={imgSrc}
                    alt={video.title || "Preview de video"}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                    onError={handleImgError}
                />
            ) : video.type === "direct" && video.url ? (
                /* Para videos directos MP4/WebM sin cover estático: captura el frame del video como preview */
                <video
                    ref={videoRef}
                    src={`${video.url}#t=0.5`}
                    preload="metadata"
                    muted
                    playsInline
                    className="w-full h-full object-cover object-center pointer-events-none transition-transform duration-700 ease-out group-hover:scale-105"
                />
            ) : (
                <div className="w-full h-full bg-gradient-to-br from-neutral-800 to-neutral-950 flex items-center justify-center">
                    <Play className="w-10 h-10 text-white/30" />
                </div>
            )}

            {/* Overlay degradado sutil cinematográfico */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 group-hover:from-black/50 transition-colors duration-300 pointer-events-none" />

            {/* Botón Play Circular Centrado (idéntico a la imagen de referencia) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-13 h-13 sm:w-15 sm:h-15 md:w-16 md:h-16 rounded-full bg-black/60 backdrop-blur-xs text-white flex items-center justify-center shadow-xl border border-white/20 transition-all duration-300 group-hover:scale-110 group-hover:bg-black/80">
                    <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-white translate-x-0.5" />
                </div>
            </div>
        </div>
    );
};

/**
 * ProductVideosLarBis — Carrusel de Videos de Productos
 * - Muestra tarjetas verticales de video tipo reel/lifestyle tal como en la referencia.
 * - Sin textos, precios ni botones dentro de la tarjeta: solo el video y el botón Play circular central.
 * - Si hay MÁS DE 4 videos, muestra las flechas de navegación (← →) al centro y en los extremos.
 * - Si hay 4 o menos videos, OCULTA las flechas de navegación.
 * - Obtiene los videos del campo `linkvideo` de Item.php con preview real del video.
 */
const ProductVideosLarBis = ({ items = [], data = {} }) => {
    const navigationPrevRef = useRef(null);
    const navigationNextRef = useRef(null);
    const [activeVideo, setActiveVideo] = useState(null);

    // Cerrar modal con tecla Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setActiveVideo(null);
            }
        };
        if (activeVideo) {
            window.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
        }
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "unset";
        };
    }, [activeVideo]);

    // Extraer videos reales de los items (Item.php -> linkvideo)
    const videosList = useMemo(() => {
        const realVideos = extractVideosFromItems(items);
        if (realVideos.length > 0) return realVideos;
        // Fallback demo si los productos en DB aún no tienen videos asignados
        return DEFAULT_LIFESTYLE_VIDEOS.map((demo) => {
            const parsed = parseVideoSource(demo.url);
            return {
                ...demo,
                embedUrl: parsed?.embedUrl || demo.url,
                type: parsed?.type || "direct",
            };
        });
    }, [items]);

    // Regla solicitada: Si hay MÁS DE 4 videos mostrar flechas, si hay 4 o menos ocultarlas
    const showNavigationArrows = videosList.length > 4;

    return (
        <section
            id={data?.element_id || null}
            className={`max-w-[2000px] mx-auto pt-12 md:pt-16 xl:pt-20 bg-white overflow-hidden ${data?.class || ""}`}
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

            {/* Contenedor del Carrusel de Videos con flechas en los extremos y al centro vertical */}
            <div className="relative max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
                <Swiper
                    modules={[Navigation]}
                    spaceBetween={16}
                    slidesPerView={1.2}
                    navigation={
                        showNavigationArrows
                            ? {
                                prevEl: navigationPrevRef.current,
                                nextEl: navigationNextRef.current,
                            }
                            : false
                    }
                    onInit={(swiper) => {
                        if (showNavigationArrows) {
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
                        480: {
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

                {/* Flechas de navegación: ÚNICAMENTE si hay MÁS de 4 videos, al centro y en los extremos */}
                {showNavigationArrows && (
                    <>
                        <button
                            ref={navigationPrevRef}
                            type="button"
                            aria-label="Video anterior"
                            className="absolute left-1 sm:left-2 lg:left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border border-neutral-300 bg-white/95 backdrop-blur-md text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                        >
                            <ArrowLeft className="w-5 h-5 stroke-[2]" />
                        </button>
                        <button
                            ref={navigationNextRef}
                            type="button"
                            aria-label="Siguiente video"
                            className="absolute right-1 sm:right-2 lg:right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border border-neutral-300 bg-white/95 backdrop-blur-md text-neutral-800 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                        >
                            <ArrowRight className="w-5 h-5 stroke-[2]" />
                        </button>
                    </>
                )}
            </div>

            {/* Modal de Reproducción de Video */}
            {activeVideo && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 animate-fadeIn"
                    onClick={() => setActiveVideo(null)}
                >
                    {/* Botón Cerrar */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveVideo(null);
                        }}
                        aria-label="Cerrar video"
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-all duration-200 z-10 cursor-pointer shadow-lg active:scale-95"
                    >
                        <X className="w-6 h-6 stroke-[2]" />
                    </button>

                    {/* Contenedor del Reproductor */}
                    <div
                        className="relative w-full max-w-4xl max-h-[90vh] aspect-[9/16] sm:aspect-video rounded-3xl overflow-hidden flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {activeVideo.type === "youtube" || activeVideo.type === "vimeo" ? (
                            <iframe
                                src={activeVideo.embedUrl}
                                title={activeVideo.title || "Video de Producto"}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                            />
                        ) : (
                            <video
                                src={activeVideo.url || activeVideo.embedUrl}
                                controls
                                autoPlay
                                playsInline
                                className="w-full h-full object-contain bg-black"
                            >
                                Tu navegador no soporta reproducción de video HTML5.
                            </video>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
};

export default ProductVideosLarBis;
