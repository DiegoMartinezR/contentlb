import React from "react";
import { resolveSystemAsset } from "./bannerUtils";

/**
 * BannerLarBis — Componente Banner con texto a la izquierda e imagen al costado derecho.
 * Basado en la estructura wireframe (Subtítulo, Título, Descripción, Botón e Imagen redondeada).
 */
const BannerLarBis = ({ data = {} }) => {
    const {
        title = data?.name || "Luminous Living: Innovative Lighting Designs",
        subtitle = data?.subtitle || "Subtitulo del texto",
        description = data?.description || "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh euismod tincidunt ut laoreet dolore magna aliquam erat volutpat.",
        button_text = data?.button_text || "Tienda",
        button_link = data?.button_link || "/catalogo",
        image = data?.image || data?.background,
        class: customClass = "",
        class_container = "",
        class_title = "",
        class_description = "",
        class_button = "",
    } = data;

    const imageUrl =
        resolveSystemAsset(image) ||
        "/api/cover/thumbnail/null";

    return (
        <section
            className={`pb-6 sm:pb-10 md:pb-14 ${customClass}`}
            style={{
                fontFamily:
                    "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
        >
            <div className="w-full max-w-[1400px] 3xl:max-w-[1600px] mx-auto px-[5%]">
                <div
                    className={`bg-[#FAFAFA] rounded-2xl sm:rounded-3xl lg:rounded-[32px] p-6 sm:p-8 md:p-12 lg:p-14 border border-gray-100 shadow-xs ${class_container}`}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center">
                        {/* Columna de Texto (Izquierda) */}
                        <div className="lg:col-span-6 flex flex-col items-start justify-center space-y-4 md:space-y-6">
                            {subtitle && (
                                <span className="text-sm font-medium text-neutral-600 tracking-wide">
                                    {subtitle}
                                </span>
                            )}

                            {title && (
                                <h2 className={`text-3xl sm:text-3xl lg:text-4xl xl:text-5xl font-semibold font-title text-neutral-dark ${class_title}`}>
                                    {title}
                                </h2>
                            )}

                            {description && (
                                <p className={`text-base md:text-lg text-neutral-light font-paragraph leading-relaxed max-w-xl ${class_description}`}>
                                    {description}
                                </p>
                            )}

                            {button_text && (
                                <div className="pt-2">
                                    <a
                                        href={button_link || "#"}
                                        className={`inline-flex items-center justify-center px-6 py-4 rounded-xl bg-secondary hover:bg-neutral-dark hover:text-white text-neutral-dark font-semibold text-sm transition-all duration-300 shadow-sm hover:shadow-md active:scale-95 ${class_button}`}
                                    >
                                        {button_text}
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* Columna de Imagen (Derecha) */}
                        <div className="lg:col-span-6 w-full">
                            <div className="relative w-full aspect-[4/3] rounded-2xl md:rounded-3xl overflow-hidden shadow-md border border-gray-100 group">
                                <img
                                    src={imageUrl}
                                    alt={title || "Banner LarBis"}
                                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src =
                                            "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1200&q=80";
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BannerLarBis;
