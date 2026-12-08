import React, { useState, useRef, useEffect } from "react";
import Number2Currency, { CurrencySymbol } from "../../../Utils/Number2Currency";

/**
 * CategoryLarBis - Mosaico de Categorías LarBis (3 columnas alternadas)
 *
 * Características de diseño e interacción:
 * - Radio borde idéntico a CollectionLarBis.jsx: rounded-[24px] con border border-neutral-100/60
 * - Tipografía en Epilogue SemiBold (600) con tamaños text-[24px] sm:text-[28px] md:text-[30px]
 * - Separación entre bloques idéntica a CollectionLarBis: gap-3.5 (14px)
 * - Funcionalidad para ocultar título: data?.hide_title o cat?.hide_title
 * - Posicionamiento de texto en la parte izquierda superior o inferior: data?.text_position ("top" | "bottom")
 * - Layout alternado de 3 columnas con alturas asimétricas estilo Bento/Mosaico
 * - Punto de enfoque interactivo (Hotspot) cuando la categoría tiene un producto asignado (featured_item)
 * - Al hacer clic en el punto o en el bloque con producto: NO redirige al catálogo filtrado,
 *   sino que abre un card emergente con la imagen, título, precio y botón al detalle del producto.
 * - Si NO tiene producto asignado: el bloque redirige al catálogo filtrado por esa categoría.
 */

const defaultCategories = [
    {
        id: 1,
        name: "Winix T500 Wifi",
        slug: "winix-t500-wifi",
        subtitle: "Hasta 50m2",
        text_position: "top",
        image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 23,
        focus_point_y: 42,
        featured_item: {
            id: "winix-t500-1",
            name: "Purificador de Aire Winix T500 Wifi",
            slug: "purificador-winix-t500-wifi",
            price: 799.0,
            final_price: 649.0,
            image: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=600&q=80",
        },
    },
    {
        id: 2,
        name: "Winix T500 Wifi",
        slug: "winix-t500-bano",
        subtitle: "Hasta 50m2",
        text_position: "top",
        image: "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 52,
        focus_point_y: 19,
        featured_item: {
            id: "winix-techo-2",
            name: "Ventilador Purificador Techo Winix",
            slug: "ventilador-techo-winix",
            price: 420.0,
            image: "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=600&q=80",
        },
    },
    {
        id: 3,
        name: "Winix T500 Wifi",
        slug: "winix-t500-dormitorio",
        subtitle: "Hasta 50m2",
        text_position: "bottom",
        image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 87,
        focus_point_y: 47,
        featured_item: {
            id: "winix-sleep-3",
            name: "Torre Purificadora Winix Sleep T500",
            slug: "torre-winix-sleep-t500",
            price: 799.0,
            final_price: 649.0,
            image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80",
        },
    },
    {
        id: 4,
        name: "EliteMini AI370",
        slug: "elitemini-ai370",
        subtitle: "The Next-Gen AMD Strix Point AI Mini-PC",
        text_position: "top",
        image: "https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 50,
        focus_point_y: 50,
        featured_item: null, // Sin producto asignado -> Redirige al catálogo filtrado
    },
    {
        id: 5,
        name: "Meaco Arete One",
        slug: "meaco-arete-one-cozy",
        subtitle: "10 L para 40m2",
        text_position: "top",
        image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 54,
        focus_point_y: 56,
        featured_item: {
            id: "meaco-10l-5",
            name: "Deshumidificador Meaco Arete One 10L",
            slug: "deshumidificador-meaco-arete-one-10l",
            price: 899.0,
            image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80",
        },
    },
    {
        id: 6,
        name: "Meaco Arete One",
        slug: "meaco-arete-one-portatil",
        subtitle: "10 L para 40m2",
        text_position: "bottom",
        image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80",
        focus_point_x: 85,
        focus_point_y: 86,
        featured_item: {
            id: "meaco-20l-6",
            name: "Deshumidificador Portátil Meaco Arete One 20L",
            slug: "deshumidificador-portatil-meaco-20l",
            price: 850.0,
            final_price: 720.0,
            image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80",
        },
    },
];

const CategoryLarBis = ({ items = [], data = {} }) => {
    const rawList = Array.isArray(items) && items.length > 0 ? items : defaultCategories;
    const [activeCardId, setActiveCardId] = useState(null);
    const hoverTimeoutRef = useRef(null);

    const clearHoverTimeout = () => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
        }
    };

    const handleOpenPopover = (cardKey) => {
        clearHoverTimeout();
        setActiveCardId(cardKey);
    };

    const handleClosePopover = () => {
        clearHoverTimeout();
        hoverTimeoutRef.current = setTimeout(() => {
            setActiveCardId(null);
        }, 300);
    };

    useEffect(() => {
        return () => clearHoverTimeout();
    }, []);

    const getCategoryImageUrl = (cat) => {
        const img = cat?.image || cat?.banner || cat?.imagen;
        if (!img)
            return "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80";
        if (img.startsWith("http://") || img.startsWith("https://")) return img;
        if (img.startsWith("/storage/")) return img;
        if (img.startsWith("storage/")) return `/${img}`;
        if (img.startsWith("/")) return img;
        return `/storage/images/category/${img}`;
    };

    const getProductImageUrl = (prod) => {
        const img = prod?.image || prod?.banner || prod?.imagen;
        if (!img) return "/assets/img/noimage/no_img.jpg";
        if (img.startsWith("http://") || img.startsWith("https://")) return img;
        if (img.startsWith("/storage/")) return img;
        if (img.startsWith("storage/")) return `/${img}`;
        if (img.startsWith("/")) return img;
        return `/storage/images/item/${img}`;
    };

    // Distribuir las categorías en 3 columnas para lograr la grilla tipo mosaico alternada
    const col1 = [];
    const col2 = [];
    const col3 = [];

    rawList.forEach((item, index) => {
        const colIndex = index % 3;
        if (colIndex === 0) col1.push({ ...item, origIndex: index });
        else if (colIndex === 1) col2.push({ ...item, origIndex: index });
        else col3.push({ ...item, origIndex: index });
    });

    // Helper para determinar la altura según la posición en cada columna
    // Columna 0: Par = Tall, Impar = Medium
    // Columna 1: Par = Medium, Impar = Tall
    // Columna 2: Par = Tall, Impar = Medium
    const getCardHeight = (colIndex, itemPosInCol) => {
        if (colIndex === 0 || colIndex === 2) {
            return itemPosInCol % 2 === 0
                ? "h-[450px] sm:h-[480px] lg:h-[520px]"
                : "h-[300px] sm:h-[330px] lg:h-[368px]";
        } else {
            return itemPosInCol % 2 === 0
                ? "h-[300px] sm:h-[330px] lg:h-[368px]"
                : "h-[450px] sm:h-[480px] lg:h-[520px]";
        }
    };

    // Determinar si el título está oculto a nivel de componente o categoría
    const isComponentTitleHidden =
        data?.hide_title === true ||
        data?.hide_title === "1" ||
        data?.hide_title === 1 ||
        data?.hide_title === "true" ||
        data?.show_title === false ||
        data?.show_title === "0";

    // Posición del texto configurada a nivel de componente ("top" o "bottom", por defecto "bottom")
    const componentPositionRaw = String(
        data?.text_position || data?.title_position || "bottom"
    )
        .toLowerCase()
        .trim();

    const isComponentTopPosition =
        componentPositionRaw === "top" ||
        componentPositionRaw === "top-left" ||
        componentPositionRaw === "superior" ||
        componentPositionRaw === "arriba";

    const renderCard = (cat, colIndex, posInCol) => {
        if (!cat) return null;
        const cardKey = cat.id || cat.slug || `${colIndex}-${posInCol}`;
        const heightClass = getCardHeight(colIndex, posInCol);

        // Ocultar título si está configurado en data o individualmente en la categoría
        const isItemTitleHidden =
            cat?.hide_title === true ||
            cat?.hide_title === 1 ||
            cat?.hide_title === "1" ||
            cat?.hide_title === "true";

        const showTitle = !isComponentTitleHidden && !isItemTitleHidden;

        // Posición del texto para este card (admite override por categoría)
        const itemPositionRaw = cat?.text_position
            ? String(cat.text_position).toLowerCase().trim()
            : null;

        const isTop = itemPositionRaw
            ? itemPositionRaw === "top" ||
            itemPositionRaw === "top-left" ||
            itemPositionRaw === "superior" ||
            itemPositionRaw === "arriba"
            : isComponentTopPosition;

        const titleText = cat.name || cat.title || "";
        const subtitleText = cat.subtitle || cat.description || "";
        const showButton = Boolean(cat.button_text);
        const buttonText = cat.button_text || "Descubre más";

        // Producto asignado a la categoría
        const featuredProduct = cat.featured_item || cat.featuredItem;
        const hasFocusProduct = Boolean(
            featuredProduct && (featuredProduct.id || featuredProduct.name)
        );

        // Coordenadas del punto de enfoque (default: 50% centro)
        const focusX =
            cat?.focus_point_x !== null && cat?.focus_point_x !== undefined && cat?.focus_point_x !== ""
                ? Number(cat.focus_point_x)
                : 50;
        const focusY =
            cat?.focus_point_y !== null && cat?.focus_point_y !== undefined && cat?.focus_point_y !== ""
                ? Number(cat.focus_point_y)
                : 50;

        const isCardOpen = activeCardId === cardKey;

        // Precios del producto
        const priceNum = Number(featuredProduct?.price) || 0;
        const discountNum = Number(featuredProduct?.discount) || 0;
        const finalPriceNum =
            Number(featuredProduct?.final_price) ||
            (discountNum > 0 && discountNum < priceNum ? discountNum : priceNum);
        const hasDiscount = discountNum > 0 && discountNum < priceNum;

        const productUrl = featuredProduct
            ? featuredProduct.slug
                ? `/product/${featuredProduct.slug}`
                : `/product/${featuredProduct.id}`
            : "#";

        // Manejador del clic en el bloque
        const handleCardClick = (e) => {
            if (hasFocusProduct) {
                // Si tiene producto asignado: NO redirigir al catálogo, abrir/cerrar el card emergente
                e.preventDefault();
                e.stopPropagation();
                setActiveCardId((prev) => (prev === cardKey ? null : cardKey));
            }
            // Si no tiene producto asignado, el link normal a /catalogo?category=... actúa por defecto
        };

        // Configuración de posición del Popover flotante cerca al Punto de Enfoque
        const isAbove = focusY > 50;
        const isRight = focusX > 62;
        const isLeft = focusX < 38;

        const popoverStyle = {};
        if (isAbove) {
            popoverStyle.bottom = `calc(${100 - focusY}% + 14px)`;
        } else {
            popoverStyle.top = `calc(${focusY}% + 14px)`;
        }

        if (isRight) {
            popoverStyle.right = "12px";
            popoverStyle.left = "auto";
        } else if (isLeft) {
            popoverStyle.left = "12px";
            popoverStyle.right = "auto";
        } else {
            popoverStyle.left = `${focusX}%`;
            popoverStyle.transform = "translateX(-50%)";
        }

        const caretPosition = {
            left: isRight ? "auto" : isLeft ? "26px" : "50%",
            right: isRight ? "26px" : "auto",
            transform: isRight || isLeft ? "none" : "translateX(-50%)",
        };

        // Contenido común del card (imagen de fondo, overlays, títulos)
        const cardInner = (
            <>
                {/* Background Category Image con escala suave al hacer hover */}
                <img
                    src={getCategoryImageUrl(cat)}
                    alt={titleText || "Categoría"}
                    className="absolute inset-0 !w-full !h-full !object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                            "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80";
                    }}
                />

                {/* Overlay Degradado adaptable a la posición del texto (solo si hay título o botón) */}
                {(showTitle || showButton) && (
                    <div
                        className={`absolute inset-0 ${isTop
                            ? "bg-gradient-to-b from-black/85 via-black/30 to-transparent"
                            : "bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                            } z-10 transition-opacity duration-500 group-hover:from-black/90 pointer-events-none`}
                    />
                )}

                {/* Content Overlay: Posicionado a la izquierda superior o inferior */}
                <div
                    className={`absolute inset-0 z-20 flex flex-col ${isTop
                        ? "justify-start items-start text-left pt-6 sm:pt-8 md:pt-10"
                        : "justify-end items-start text-left pb-6 sm:pb-8 md:pb-10"
                        } px-6 sm:px-8 md:px-10 pointer-events-none`}
                >
                    {/* Title — Epilogue SemiBold (Mismo tamaño que CollectionLarBis) */}
                    {showTitle && titleText && (
                        <h3
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="font-semibold text-white tracking-tight leading-[1.15] drop-shadow-md max-w-xl text-lg md:text-xl"
                        >
                            {titleText}
                        </h3>
                    )}

                    {/* Subtitle / Description if exists and title is visible */}
                    {showTitle && subtitleText && (
                        <p
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="mt-1 text-xs sm:text-sm text-neutral-200 font-light opacity-90 line-clamp-2 max-w-md"
                        >
                            {subtitleText}
                        </p>
                    )}

                    {/* Optional Action Button */}
                    {showButton && (
                        <div className="mt-3 sm:mt-4 pointer-events-auto">
                            <span
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="inline-flex items-center gap-1.5 font-medium text-[13px] bg-white text-neutral-900 px-4 py-2 rounded-full shadow-sm hover:bg-neutral-100 hover:shadow-md transition-all duration-300"
                            >
                                {buttonText}
                                <svg
                                    className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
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
                            </span>
                        </div>
                    )}
                </div>

                {/* Hotspot Target Pin (Punto de Enfoque interactivo tipo diana/radar) */}
                {hasFocusProduct && (
                    <button
                        type="button"
                        aria-label={`Ver producto ${featuredProduct.name || "destacado"}`}
                        onMouseEnter={() => handleOpenPopover(cardKey)}
                        onMouseLeave={handleClosePopover}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            clearHoverTimeout();
                            setActiveCardId((prev) => (prev === cardKey ? null : cardKey));
                        }}
                        style={{
                            left: `${Math.min(Math.max(focusX, 6), 94)}%`,
                            top: `${Math.min(Math.max(focusY, 6), 94)}%`,
                            transform: "translate(-50%, -50%)",
                        }}
                        className={`absolute z-30 group/pin p-2 sm:p-2.5 outline-none focus:outline-none transition-transform duration-300 cursor-pointer ${
                            isCardOpen ? "scale-125" : "hover:scale-115 active:scale-95"
                        }`}
                    >
                        {/* Outer Glow / Pulse Ring */}
                        <span className="relative flex items-center justify-center">
                            <span className="absolute -inset-2.5 rounded-full border border-white/70 animate-ping opacity-60 pointer-events-none" />
                            <span
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white/95 backdrop-blur-md shadow-[0_2px_14px_rgba(0,0,0,0.35)] flex items-center justify-center transition-all duration-300 ${
                                    isCardOpen
                                        ? "bg-white/60 shadow-[0_0_20px_rgba(255,255,255,0.9)]"
                                        : "bg-white/35 group-hover/pin:bg-white/50 group-hover/pin:shadow-[0_0_20px_rgba(255,255,255,0.8)]"
                                }`}
                            >
                                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-white shadow-sm" />
                            </span>
                        </span>
                    </button>
                )}

                {/* Floating Product Card Popover (posicionado directamente cerca al punto de enfoque) */}
                {hasFocusProduct && isCardOpen && (
                    <div
                        onClick={(e) => e.stopPropagation()}
                        onMouseEnter={() => handleOpenPopover(cardKey)}
                        onMouseLeave={handleClosePopover}
                        style={popoverStyle}
                        className="absolute z-40 w-[275px] sm:w-[295px] max-w-[calc(100%-24px)] transition-all duration-300 animate-in fade-in zoom-in-95 pointer-events-auto"
                    >
                        {/* Zona de puente invisible para que el cursor no pierda el hover al desplazarse del pin al card */}
                        <div
                            className={`absolute left-0 right-0 ${
                                isAbove ? "-bottom-5 h-6" : "-top-5 h-6"
                            } pointer-events-auto bg-transparent`}
                        />
                        <div className="relative bg-white/95 backdrop-blur-xl border border-white/90 shadow-[0_16px_36px_rgba(0,0,0,0.30)] rounded-[20px] p-3 sm:p-3.5 text-neutral-900 transition-all">
                            {/* Conector / Caret apuntando al punto de enfoque */}
                            <div
                                style={{
                                    left: caretPosition.left,
                                    right: caretPosition.right,
                                    transform: caretPosition.transform,
                                }}
                                className={`absolute w-3 h-3 bg-white/95 backdrop-blur-xl rotate-45 border-white/90 ${
                                    isAbove
                                        ? "-bottom-1.5 border-r border-b"
                                        : "-top-1.5 border-l border-t"
                                }`}
                            />

                            {/* Close Button */}
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    clearHoverTimeout();
                                    setActiveCardId(null);
                                }}
                                className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-500 hover:text-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <svg
                                    className="w-3 h-3"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2.5}
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>
                            </button>

                            {/* Product Info Row */}
                            <div className="flex items-center gap-2.5 pr-4">
                                {/* Thumbnail */}
                                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white border border-neutral-100 p-1 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
                                    <img
                                        src={getProductImageUrl(featuredProduct)}
                                        alt={featuredProduct.name || "Producto"}
                                        className="w-full h-full object-contain"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = "/assets/img/noimage/no_img.jpg";
                                        }}
                                    />
                                </div>

                                {/* Texts */}
                                <div className="flex-1 min-w-0">
                                    <span
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="text-[9px] tracking-wider uppercase font-semibold text-neutral-400 block mb-0.5"
                                    >
                                        Producto destacado
                                    </span>
                                    <h4
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="font-semibold text-neutral-900 text-xs sm:text-[13px] leading-tight line-clamp-2"
                                        title={featuredProduct.name}
                                    >
                                        {featuredProduct.name}
                                    </h4>

                                    {/* Pricing */}
                                    <div className="mt-1 flex items-baseline gap-1.5">
                                        <span
                                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                                            className="text-xs sm:text-sm font-bold text-neutral-900"
                                        >
                                            {CurrencySymbol()} {Number2Currency(finalPriceNum)}
                                        </span>
                                        {hasDiscount && (
                                            <span
                                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                className="text-[11px] text-neutral-400 line-through font-normal"
                                            >
                                                {CurrencySymbol()} {Number2Currency(priceNum)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Redirect Button to Product Detail */}
                            <a
                                href={productUrl}
                                onClick={(e) => e.stopPropagation()}
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="w-full mt-2.5 py-1.5 sm:py-2 px-3 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all shadow-sm hover:shadow active:scale-[0.99] group/btn"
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
                                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                                    />
                                </svg>
                            </a>
                        </div>
                    </div>
                )}
            </>
        );

        // Si tiene producto asignado: el bloque actúa como botón interactivo sin redirigir al catálogo
        if (hasFocusProduct) {
            return (
                <div
                    key={cardKey}
                    onClick={handleCardClick}
                    onMouseLeave={() => {
                        if (isCardOpen) {
                            handleClosePopover();
                        }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleCardClick(e);
                        }
                    }}
                    className={`relative block overflow-hidden group border border-neutral-100/60 rounded-[24px] transition-all duration-500 shadow-sm hover:shadow-xl w-full cursor-pointer select-none ${heightClass}`}
                >
                    {cardInner}
                </div>
            );
        }

        // Si NO tiene producto asignado: redirige normalmente al catálogo filtrado por la categoría
        return (
            <a
                key={cardKey}
                href={`/tienda?category=${cat.slug || cat.id}`}
                className={`relative block overflow-hidden group border border-neutral-100/60 rounded-[24px] transition-all duration-500 shadow-sm hover:shadow-xl w-full ${heightClass}`}
            >
                {cardInner}
            </a>
        );
    };

    return (
        <section
            id={data?.element_id || null}
            className={`w-full py-10 sm:py-14 md:py-16 ${data?.background || "bg-sections-color"
                } ${data?.class || ""}`}
        >
            {/* Import de fuente Google Font Epilogue */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,600&display=swap');
            `}</style>

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Desktop & Tablet 3-Column Staggered Mosaic con gap-3.5 idéntico a CollectionLarBis */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {/* Column 1 */}
                    <div className="flex flex-col gap-3.5">
                        {col1.map((cat, pos) => renderCard(cat, 0, pos))}
                    </div>

                    {/* Column 2 */}
                    <div className="flex flex-col gap-3.5">
                        {col2.map((cat, pos) => renderCard(cat, 1, pos))}
                    </div>

                    {/* Column 3 */}
                    <div className="flex flex-col gap-3.5">
                        {col3.map((cat, pos) => renderCard(cat, 2, pos))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default CategoryLarBis;
