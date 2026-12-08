import React from "react";
import { resolveSystemAsset } from "./bannerUtils";

/**
 * BannerSimpleLarBis — Banner LarBis "Conoce FATBOY" / "Calefacción de Diseño para tus Espacios Preferidos"
 *
 * Características de diseño:
 * - Fondo detrás del componente: Blanco puro (!bg-white).
 * - Contenedor con ancho máximo de 1400px consistente con la suite LarBis.
 * - Radio borde del card: rounded-[28px] md:rounded-[32px] con esquinas suavemente curvadas.
 * - Contenido estrictamente centrado vertical y horizontalmente sobre la imagen.
 * - Título en Epilogue Semibold (600) con tamaño exacto de 36px (text-[26px] sm:text-[32px] md:text-[36px]).
 * - Botón "Descubre más" tipo pastilla con efecto glassmorphism frosted (bg-[#E8E8EA]/85 backdrop-blur-md hover:bg-white) y esquinas redondeadas suaves.
 * - Overlay translúcido de contraste para alta legibilidad sobre la escena nocturna/cálida.
 */
const BannerSimpleLarBis = ({ data = {} }) => {
    const {
        background = data?.background || data?.image || data?.banner,
        class: customClass = "",
        class_container = "",
        class_title = "",
        class_button = "",
        class_card = "",
    } = data;

    const imageUrl =
        resolveSystemAsset(background) ||
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80";

    // Manejo de título dinámico o fallback con fidelidad exacta a "Conoce FATBOY"
    const rawTitle = data?.title || data?.name;
    const titleText =
        rawTitle &&
            rawTitle !== "Calefacción de Diseño para tus Espacios Preferidos" &&
            rawTitle !== "Banner Simple LarBis" &&
            rawTitle !== "Conoce FATBOYS"
            ? rawTitle
            : "Conoce FATBOY";

    // Texto y link del botón ("Descubre más")
    const buttonText =
        data?.button_text && data?.button_text !== "Ver Calefactores"
            ? data.button_text
            : "Descubre más";
    const buttonLink = data?.button_link || "/catalogo";

    return (
        <section
            id={data?.element_id || null}
            className={`w-full py-8 sm:py-12 md:py-16 !bg-white ${customClass}`}
        >
            {/* Import de fuente Google Font Epilogue */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,600&display=swap');
            `}</style>

            <div className={`max-w-[1400px] 3xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 ${class_container}`}>
                <div className={`relative w-full h-[320px] sm:h-[400px] md:h-[460px] lg:h-[490px] rounded-[28px] md:rounded-[32px] overflow-hidden shadow-sm hover:shadow-md border border-neutral-100/60 group flex items-center justify-center transition-shadow duration-500 ${class_card}`}>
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

                    {/* Gradient & Vignette Overlay para asegurar alto contraste y atmósfera cinematográfica */}
                    <div className="absolute inset-0 bg-black/30 backdrop-brightness-[0.92] z-10 transition-opacity duration-500 group-hover:bg-black/35" />

                    {/* Contenido Centrado Vertical y Horizontalmente */}
                    <div className="relative z-20 flex flex-col items-center justify-center text-center px-4 sm:px-6 md:px-8 max-w-3xl mx-auto space-y-4 sm:space-y-5">
                        {/* Título en Epilogue Semibold (600) y tamaño de 36px */}
                        {titleText && (
                            <h2
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className={`font-semibold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] text-3xl sm:text-[32px] md:text-[36px] lg:text-6xl max-w-2xl ${class_title}`}
                            >
                                {titleText}
                            </h2>
                        )}

                        {/* Botón CTA Frosted Glass alineado en el centro debajo del título */}
                        {buttonText && (
                            <div>
                                <a
                                    href={buttonLink || "#"}
                                    onClick={data?.onButtonClick || data?.onClick}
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

export default BannerSimpleLarBis;
