import React from "react";
import { resolveSystemAsset } from "./bannerUtils";

/**
 * BannerSimpleLeftLarBis — Banner LarBis con alineación a la izquierda y fondo #EDECEF
 *
 * Características de diseño:
 * - Fondo detrás del componente: #EDECEF exacto según diseño.
 * - Contenedor con ancho máximo de 1400px consistente con la suite LarBis.
 * - Radio de borde del card: rounded-[28px] md:rounded-[32px] con esquinas suavemente curvadas.
 * - Contenido alineado a la izquierda (text-left, items-start) con espaciado cómodo desde el borde izquierdo.
 * - Título en Epilogue Semibold/Bold en color blanco puro con drop-shadow sutil.
 * - Subtítulo / Descripción opcional encima o debajo del título.
 * - Botón "Descubre más" tipo pastilla con efecto frosted glass (bg-[#E8E8EA]/85 backdrop-blur-md hover:bg-white) alineado a la izquierda.
 * - Overlay degradado hacia la izquierda para garantizar legibilidad óptima sobre la imagen de fondo.
 */
const BannerSimpleLeftLarBis = ({ data = {} }) => {
    const {
        background = data?.background || data?.image || data?.banner,
        class: customClass = "",
        class_container = "",
        class_title = "",
        class_button = "",
    } = data;

    const imageUrl =
        resolveSystemAsset(background) ||
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80";

    // Título dinámico con fallback a "Conoce FATBOY"
    const rawTitle = data?.title || data?.name;
    const titleText =
        rawTitle &&
            rawTitle !== "Calefacción de Diseño para tus Espacios Preferidos" &&
            rawTitle !== "Banner Simple LarBis" &&
            rawTitle !== "Conoce FATBOYS"
            ? rawTitle
            : "Conoce FATBOY";

    // Subtítulo o descripción opcional
    const subtitleText = data?.subtitle || data?.description || data?.caption || null;

    // Texto y link del botón ("Descubre más")
    const buttonText =
        data?.button_text && data?.button_text !== "Ver Calefactores"
            ? data.button_text
            : "Descubre más";
    const buttonLink = data?.button_link || "/catalogo";

    return (
        <section
            id={data?.element_id || null}
            className={`w-full py-8 sm:py-12 md:py-16 !bg-[#EDECEF] ${customClass}`}
        >
            {/* Import de fuente Google Font Epilogue */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,600&display=swap');
            `}</style>

            <div className={`max-w-[1400px] 3xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 ${class_container}`}>
                <div className="relative w-full h-[320px] sm:h-[400px] md:h-[460px] lg:h-[490px] rounded-[28px] md:rounded-[32px] overflow-hidden shadow-sm hover:shadow-md border border-neutral-200/50 group flex items-center justify-start transition-shadow duration-500">
                    {/* Imagen de fondo con escala suave al hacer hover */}
                    <img
                        src={imageUrl}
                        alt={titleText || "Banner LarBis"}
                        className="absolute inset-0 !w-full !h-full !object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src =
                                "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80";
                        }}
                    />

                    {/* Gradient & Vignette Overlay orientado a la izquierda para garantizar contraste cinematográfico */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-black/10 z-10 transition-opacity duration-500 group-hover:from-black/65 group-hover:via-black/40" />

                    {/* Contenido alineado a la Izquierda */}
                    <div className="relative z-20 flex flex-col items-start justify-center text-left pl-8 sm:pl-14 md:pl-20 lg:pl-24 pr-6 max-w-2xl space-y-3 sm:space-y-4">
                        {/* Subtítulo si existe */}
                        {subtitleText && (
                            <p
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-white/80 font-medium text-xs sm:text-sm tracking-wide uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]"
                            >
                                {subtitleText}
                            </p>
                        )}

                        {/* Título en Epilogue Semibold (600) / Bold alineado a la izquierda */}
                        {titleText && (
                            <h2
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className={`font-semibold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] text-3xl sm:text-[32px] md:text-[36px] lg:text-6xl ${class_title}`}
                            >
                                {titleText}
                            </h2>
                        )}

                        {/* Botón CTA Frosted Glass alineado a la izquierda */}
                        {buttonText && (
                            <div className="pt-1 sm:pt-2">
                                <a
                                    href={buttonLink || "#"}
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className={`inline-flex items-center justify-center px-8 sm:px-9 py-2.5 sm:py-3 rounded-[12px] sm:rounded-[14px] bg-[#E8E8EA]/85 hover:bg-white text-neutral-900 text-base sm:text-xl font-semibold backdrop-blur-md shadow-md hover:shadow-lg transition-all duration-300 active:scale-95 border border-white/60 ${class_button}`}
                                >
                                    {buttonText}
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BannerSimpleLeftLarBis;
