import React from "react";

// Helper para formatear títulos: asteriscos (*texto*) para estilo más delgado (no cursiva) y slash (/) para salto de línea
const renderTitle = (text) => {
    if (!text) return "";
    const normalized = String(text)
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/\\n/g, "\n");

    // Dividir por saltos de línea (\n), separador '|', '//' o '/'
    const rawLines = normalized.split(/\r?\n|(?:\s*\|\s*)|\/\/(?!\/)|(?:\s*\/\s*)/g);
    const lines = rawLines.length > 1 ? rawLines.filter((l) => l.trim().length > 0) : rawLines;

    return lines.map((line, lineIdx) => {
        const parts = line.split(/(\*[^*]+\*)/g);
        return (
            <span key={`line-${lineIdx}`} className="block">
                {parts.map((part, index) => {
                    if (part.startsWith("*") && part.endsWith("*")) {
                        return (
                            <span
                                key={`part-${index}`}
                                className="font-normal not-italic inline"
                            >
                                {part.slice(1, -1)}
                            </span>
                        );
                    }
                    return (
                        <span key={`part-${index}`} className="font-semibold not-italic tracking-normal inline">
                            {part}
                        </span>
                    );
                })}
            </span>
        );
    });
};

// Helper para convertir color HEX a RGBA con opacidad personalizada
const hexToRgba = (hex, alpha) => {
    if (!hex) return `rgba(0, 0, 0, ${alpha})`;
    let cleanHex = String(hex).replace("#", "");
    if (cleanHex.length === 3) {
        cleanHex = cleanHex.split("").map((c) => c + c).join("");
    }
    const num = parseInt(cleanHex, 16);
    if (isNaN(num)) return `rgba(0, 0, 0, ${alpha})`;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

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

        const href = (col.button_link && col.button_link.trim() !== "")
            ? col.button_link.trim()
            : `/tienda?collection=${col.slug || col.id}`;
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
                // 3. Dos bloques horizontales apilados a la derecha (misma altura que bloques al 50%)
                containerClasses = "w-full h-[360px] sm:h-[420px] md:h-[480px]";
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
        const buttonText = (col.button_text && col.button_text.trim() !== "")
            ? col.button_text.trim()
            : "Descubre más";

        const contentAlign = col.content_align || "left";
        const verticalAlign = col.vertical_align || "bottom";

        const showOverlay = col.show_overlay !== undefined
            ? (col.show_overlay === true || col.show_overlay == 1 || col.show_overlay === "1")
            : true;
        const overlayColor = col.overlay_color || "#000000";
        const textColor = col.text_color || "#ffffff";
        const customFontSize = (col.title_font_size && Number(col.title_font_size) > 0)
            ? `${col.title_font_size}px`
            : null;
        const overlayOpacity = col.overlay_opacity !== undefined && col.overlay_opacity !== null
            ? Math.min(100, Math.max(0, Number(col.overlay_opacity)))
            : 85;

        // Mapeo de alineación vertical
        let vJustifyClass = "justify-end";
        if (verticalAlign === "top") {
            vJustifyClass = "justify-start";
        } else if (verticalAlign === "middle" || verticalAlign === "center") {
            vJustifyClass = "justify-center";
        }

        let gradientStyle = {};

        if (showOverlay) {
            const peakAlpha = overlayOpacity / 100;
            const midAlpha = Number((peakAlpha * 0.4).toFixed(3));

            if (verticalAlign === "top") {
                gradientStyle = {
                    background: `linear-gradient(to bottom, ${hexToRgba(overlayColor, peakAlpha)} 0%, ${hexToRgba(overlayColor, midAlpha)} 60%, transparent 100%)`,
                };
            } else if (verticalAlign === "middle" || verticalAlign === "center") {
                const centerMid = Number((peakAlpha * 0.65).toFixed(3));
                gradientStyle = {
                    background: `linear-gradient(to top, ${hexToRgba(overlayColor, peakAlpha)} 0%, ${hexToRgba(overlayColor, centerMid)} 50%, ${hexToRgba(overlayColor, peakAlpha)} 100%)`,
                };
            } else {
                // bottom
                gradientStyle = {
                    background: `linear-gradient(to top, ${hexToRgba(overlayColor, peakAlpha)} 0%, ${hexToRgba(overlayColor, midAlpha)} 60%, transparent 100%)`,
                };
            }
        }

        // Mapeo de alineación horizontal
        let hItemsClass = "items-start text-left";
        let alignSelfClass = "mr-auto text-left";
        let btnWrapperClass = "justify-start";

        if (contentAlign === "center") {
            hItemsClass = "items-center text-center";
            alignSelfClass = "mx-auto text-center";
            btnWrapperClass = "justify-center";
        } else if (contentAlign === "right") {
            hItemsClass = "items-end text-right";
            alignSelfClass = "ml-auto text-right";
            btnWrapperClass = "justify-end";
        }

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

                {/* Gradient Overlay for High Readability (if enabled) */}
                {showOverlay && (showTitle || showButton) && (
                    <div
                        className="absolute inset-0 z-10 transition-opacity duration-500 pointer-events-none"
                        style={gradientStyle}
                    />
                )}

                {/* Content Overlay: Positioned according to vertical & horizontal alignment */}
                <div className={`absolute inset-0 z-20 flex flex-col ${vJustifyClass} ${hItemsClass} p-6 sm:p-8 md:p-10 pointer-events-none`}>
                    {/* Title — Epilogue SemiBold (40px) */}
                    {showTitle && titleText && (
                        <h3
                            style={{
                                fontFamily: "'Epilogue', sans-serif",
                                color: textColor,
                                ...(customFontSize ? { fontSize: customFontSize } : {}),
                            }}
                            className={`font-semibold tracking-tight leading-[1.15] drop-shadow-md max-w-xl ${alignSelfClass} ${customFontSize ? "" : titleSizeClasses}`}
                        >
                            {renderTitle(titleText)}
                        </h3>
                    )}

                    {/* Subtitle / Description if exists and title is visible */}
                    {showTitle && col.description && (
                        <p
                            style={{
                                fontFamily: "'Epilogue', sans-serif",
                                color: textColor,
                                opacity: 0.9,
                            }}
                            className={`mt-1 text-xs sm:text-sm font-light line-clamp-1 max-w-md ${alignSelfClass}`}
                        >
                            {col.description}
                        </p>
                    )}

                    {/* Button — Epilogue Medium (13px) */}
                    {showButton && (
                        <div className={`mt-3.5 md:mt-4 pointer-events-auto w-full flex ${btnWrapperClass}`}>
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
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Section Header if configured in Page Builder */}
                {data?.title && (
                    <div className="mb-8 md:mb-10 text-center">
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900"
                        >
                            {renderTitle(data.title)}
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
