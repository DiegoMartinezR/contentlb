import React from "react";

/**
 * CollectionLarBis — Mosaico Dinámico de Colecciones para LarBis (1 a 4+).
 * 
 * Basado fielmente en el diseño Bento Grid:
 * - 4 colecciones (o bloques de 4):
 *    - Bloque 1 (arriba): Banner panorámico horizontal 100% de ancho.
 *    - Bloque 2 (abajo a la izquierda): Bloque vertical de gran altura.
 *    - Bloques 3 y 4 (abajo a la derecha): Dos bloques rectangulares apilados verticalmente.
 * 
 * Reglas de diseño aplicadas:
 * - Títulos en la esquina inferior izquierda en Epilogue SemiBold (40px en desktop).
 * - Botón alineado debajo del título hacia la izquierda en Epilogue Medium (13px).
 * - Opciones de ocultar título (!col.hide_title) y ocultar botón (!col.hide_button).
 * - Radiobordes ligeramente menos redondeados (rounded-[16px]).
 * - Separación reducida entre bloques (gap-3.5).
 * - Alturas perfectamente alineadas y proporcionadas con la imagen de referencia.
 */
const CollectionLarBis = ({ items = [], data = {} }) => {
    if (!items || items.length === 0) return null;

    // Helper para obtener URL de imagen de colección de forma segura
    const getCollectionImageUrl = (col) => {
        const img = col?.image || col?.banner || col?.imagen;
        if (!img)
            return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80";
        if (img.startsWith("http://") || img.startsWith("https://")) return img;
        if (img.startsWith("/storage/")) return img;
        if (img.startsWith("storage/")) return `/${img}`;
        if (img.startsWith("/")) return img;
        return `/storage/images/collection/${img}`;
    };

    // Función auxiliar para dividir el arreglo en grupos de 4
    const chunkItems = (arr, size = 4) => {
        const chunks = [];
        for (let i = 0; i < arr.length; i += size) {
            chunks.push(arr.slice(i, i + size));
        }
        return chunks;
    };

    const itemGroups = chunkItems(items, 4);

    const renderCard = (col, cardType) => {
        if (!col) return null;

        const href = `/catalogo?collection=${col.slug || col.id}`;
        const imageUrl = getCollectionImageUrl(col);

        // Clases de altura y proporciones según tipo de card para emular con precisión la imagen
        let containerClasses = "";
        let titleSizeClasses = "";

        switch (cardType) {
            case "top":
                // 1. Bloque superior panorámico ancho completo
                containerClasses = "w-full h-[320px] sm:h-[380px] md:h-[440px] lg:h-[460px]";
                titleSizeClasses = "text-[28px] md:text-[30px] xl:text-5xl";
                break;

            case "left":
                // 2. Bloque vertical izquierdo inferior
                containerClasses = "w-full h-full min-h-[520px] sm:min-h-[580px] md:min-h-[670px] lg:min-h-[750px]";
                titleSizeClasses = "text-[28px] md:text-[30px] xl:text-5xl";
                break;

            case "stacked":
                // 3. Dos bloques horizontales apilados a la derecha (+50px aumentados)
                containerClasses = "w-full h-[300px] sm:h-[330px] md:h-[350px] lg:h-[368px]";
                titleSizeClasses = "text-[28px] md:text-[30px] xl:text-5xl";
                break;

            case "half":
                // 4. Bloques al 50% de ancho (para grupos de 2 o 3)
                containerClasses = "w-full h-[360px] sm:h-[420px] md:h-[480px]";
                titleSizeClasses = "text-[28px] md:text-[30px] xl:text-5xl";
                break;

            default:
                containerClasses = "w-full h-[320px]";
                titleSizeClasses = "text-[28px] md:text-[30px]";
                break;
        }

        const showTitle = !col.hide_title;
        const showButton = !col.hide_button;
        const titleText = col.name || col.title || "";
        const buttonText = col.button_text || "Descubre más";

        return (
            <a
                key={col.id || col.slug}
                href={href}
                className={`relative block overflow-hidden group border border-neutral-100/60 rounded-[24px] transition-all duration-500 shadow-sm hover:shadow-xl ${containerClasses}`}
            >
                {/* Background Image */}
                <img
                    src={imageUrl}
                    alt={titleText || "Colección"}
                    className="absolute inset-0 !w-full !h-full !object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                            "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80";
                    }}
                />

                {/* Subtle Bottom Gradient Overlay for High Readability */}
                {(showTitle || showButton) && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent z-10 transition-opacity duration-500 group-hover:from-black/90" />
                )}

                {/* Content Overlay: Positioned strictly at bottom-left */}
                <div className="absolute inset-0 z-20 flex flex-col justify-end items-start text-left p-6 sm:p-8 md:p-10 pointer-events-none">
                    {/* Title — Epilogue SemiBold (40px) */}
                    {showTitle && titleText && (
                        <h3
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className={`font-semibold text-white tracking-tight leading-[1.15] drop-shadow-md max-w-xl ${titleSizeClasses}`}
                        >
                            {titleText}
                        </h3>
                    )}

                    {/* Subtitle / Description if exists and title is visible */}
                    {showTitle && col.description && (
                        <p
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="mt-1 text-xs sm:text-sm text-neutral-200 font-light opacity-90 line-clamp-1 max-w-md"
                        >
                            {col.description}
                        </p>
                    )}

                    {/* Button — Epilogue Medium (13px), aligned to the left beneath the title */}
                    {showButton && (
                        <div className="mt-3.5 md:mt-4 pointer-events-auto">
                            <span
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="inline-flex items-center justify-center px-5 py-2.5 rounded-[8px] bg-white/95 hover:bg-white text-neutral-900 font-medium text-[13px] lg:text-base xl:text-lg tracking-normal transition-all duration-300 shadow-sm group-hover:shadow-md group-hover:scale-[1.02] active:scale-[0.98]"
                            >
                                {buttonText}
                            </span>
                        </div>
                    )}
                </div>
            </a>
        );
    };

    return (
        <section
            id={data?.element_id || null}
            className={`py-0 md:py-0 bg-white ${data?.class || ""}`}
        >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Section Header if configured in Page Builder */}
                {data?.title && (
                    <div className="mb-8 md:mb-10 text-center">
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900"
                        >
                            {data.title}
                        </h2>
                        {data?.description && (
                            <p
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="mt-2 text-sm md:text-base text-neutral-500 font-light max-w-2xl mx-auto"
                            >
                                {data.description}
                            </p>
                        )}
                    </div>
                )}

                {/* Bento Grid Mosaics with reduced gap-3.5 (14px) */}
                <div className="flex flex-col gap-3.5">
                    {itemGroups.map((group, groupIdx) => {
                        const len = group.length;

                        return (
                            <div key={groupIdx} className="flex flex-col gap-3.5">
                                {/* Case 1: Exactly 1 collection */}
                                {len === 1 && renderCard(group[0], "top")}

                                {/* Case 2: 2 collections (50% / 50%) */}
                                {len === 2 && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {renderCard(group[0], "half")}
                                        {renderCard(group[1], "half")}
                                    </div>
                                )}

                                {/* Case 3: 3 collections (1 banner superior + 2 al 50%) */}
                                {len === 3 && (
                                    <>
                                        {renderCard(group[0], "top")}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                            {renderCard(group[1], "half")}
                                            {renderCard(group[2], "half")}
                                        </div>
                                    </>
                                )}

                                {/* Case 4: 4 collections (Layout idéntico al diseño de referencia) */}
                                {len === 4 && (
                                    <>
                                        {/* Top Banner (Bloque 1) */}
                                        {renderCard(group[0], "top")}

                                        {/* Bottom Split (Bloques 2, 3 y 4) */}
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                                            {/* Left Column (Bloque 2: vertical alto) */}
                                            <div className="md:col-span-6 flex flex-col">
                                                {renderCard(group[1], "left")}
                                            </div>

                                            {/* Right Column (Bloques 3 y 4: 2 apilados) */}
                                            <div className="md:col-span-6 flex flex-col gap-3.5 justify-between">
                                                {renderCard(group[2], "stacked")}
                                                {renderCard(group[3], "stacked")}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default CollectionLarBis;
