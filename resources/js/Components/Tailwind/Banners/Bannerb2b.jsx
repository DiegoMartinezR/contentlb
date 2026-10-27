import React from "react";
import { resolveSystemAsset } from "./bannerUtils";

/**
 * Bannerb2b — Banner B2B de 3 imágenes (2 a la izquierda apiladas + 1 a la derecha alta)
 * Replicando con alta fidelidad y precisión visual el diseño proporcionado.
 *
 * Estructura de imágenes:
 * - image: Imagen izquierda superior
 * - background: Imagen Izquierda inferior
 * - image_right: Imagen derecha
 */
const Bannerb2b = ({ data = {} }) => {
    const {
        class_section = "",
        class_container = "",
        class_title = "",
    } = data;

    // Título dinámico: en caso no se agregue un título, toma el nombre del archivo del componente ("Bannerb2b")
    const rawTitle = data?.name || data?.title;
    const title =
        rawTitle && rawTitle !== "Banner Simple"
            ? rawTitle
            : "Bannerb2b";

    // Resolución de imágenes
    const topLeftSrc = resolveSystemAsset(data?.image || data?.data?.image);
    const bottomLeftSrc = resolveSystemAsset(
        data?.background || data?.data?.background
    );
    const rightSrc = resolveSystemAsset(
        data?.image_right || data?.data?.image_right
    );

    const fontStyle = {
        fontFamily:
            "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    const buttonLink = data?.button_link || null;

    // Componente interno para renderizar cada card de imagen
    const ImageCard = ({ src, alt, label, className = "", aspectClass = "" }) => {
        const content = (
            <div
                className={`relative w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-200/60 bg-[#DCE7EC] shadow-sm transition-all duration-500 hover:shadow-md group flex items-center justify-center ${aspectClass} ${className}`}
            >
                {src ? (
                    <img
                        src={src}
                        alt={alt || label}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.parentElement.classList.add("bg-[#DCE7EC]");
                        }}
                    />
                ) : (
                    // Placeholder visual idéntico al diseño de referencia (bloque suave celeste grisáceo)
                    <div className="w-full h-full min-h-[180px] lg:min-h-0 bg-[#DCE7EC] flex flex-col items-center justify-center p-6 text-center select-none group-hover:bg-[#d4e1e7] transition-colors duration-300">
                        <div className="w-12 h-12 rounded-full bg-white/40 flex items-center justify-center mb-2 text-[#6e8894] shadow-sm">
                            <svg
                                className="w-6 h-6 stroke-current"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                                />
                            </svg>
                        </div>
                        <span className="text-xs font-medium text-[#5a7683] tracking-wide">
                            {label}
                        </span>
                    </div>
                )}
            </div>
        );

        if (buttonLink) {
            return (
                <a
                    href={buttonLink}
                    className="block w-full h-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-400 rounded-2xl sm:rounded-3xl"
                    aria-label={label}
                >
                    {content}
                </a>
            );
        }

        return content;
    };

    return (
        <section
            id={data?.element_id || null}
            className={`w-full py-12 sm:py-16 md:py-20 bg-[#F8F8F7] ${class_section}`}
            style={fontStyle}
        >
            <div className={`max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 ${class_container}`}>
                {/* Título Principal Centrado */}
                {title && (
                    <div className="text-center mb-8 sm:mb-12 md:mb-14">
                        <h2
                            className={`text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold text-neutral-900 tracking-tight leading-tight ${class_title}`}
                        >
                            {title}
                        </h2>
                    </div>
                )}

                {/* Grid de 3 Imágenes: 2 Apiladas Izquierda + 1 Alta Derecha */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-stretch">
                    {/* Columna Izquierda: 2 imágenes apiladas (dicta la altura total) */}
                    <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8">
                        {/* Imagen Superior Izquierda */}
                        <div className="w-full">
                            <ImageCard
                                src={topLeftSrc}
                                alt={title}
                                label="Imagen izquierda superior"
                                aspectClass="aspect-[16/10]"
                            />
                        </div>

                        {/* Imagen Inferior Izquierda */}
                        <div className="w-full">
                            <ImageCard
                                src={bottomLeftSrc}
                                alt={title}
                                label="Imagen izquierda inferior"
                                aspectClass="aspect-[16/10]"
                            />
                        </div>
                    </div>

                    {/* Columna Derecha: 1 imagen alta que tiene SIEMPRE exactamente la misma altura total que las dos imágenes izquierdas más el gap */}
                    <div className="relative w-full aspect-[16/10] sm:aspect-[4/3] lg:aspect-auto lg:h-full">
                        <div className="lg:absolute lg:inset-0 w-full h-full">
                            <ImageCard
                                src={rightSrc}
                                alt={title}
                                label="Imagen derecha"
                                className="w-full h-full"
                                aspectClass="w-full h-full"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Bannerb2b;
