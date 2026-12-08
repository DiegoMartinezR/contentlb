import React, { useState, useEffect } from "react";
import { Heart, ChevronDown, Check, Star } from "lucide-react";
import { CurrencySymbol } from "../../../../Utils/Number2Currency";
import { getActiveCurrency, resolveItemPrices } from "../../../../Utils/PriceHelper";
import WishlistHelper from "../../../../Utils/WishlistHelper";
import ItemsRest from "../../../../Actions/ItemsRest";
import CommentsRest from "../../../../Actions/CommentsRest";
import Swal from "sweetalert2";

const itemsRest = new ItemsRest();
const commentsRest = new CommentsRest();

// Clean string from null / undefined / whitespace
const cleanStr = (val) => {
    if (!val || typeof val !== "string") return null;
    const s = val.trim();
    if (s === "" || s === "null" || s === "undefined" || s === "none") return null;
    return s;
};

// Check if string is a valid hex or CSS color
const cleanHex = (val) => {
    const s = cleanStr(val);
    if (!s) return null;
    if (s.startsWith("#") || s.startsWith("rgb") || s.startsWith("hsl")) return s;
    if (/^[0-9A-Fa-f]{3,8}$/.test(s)) return "#" + s;
    return null;
};

// Obtener código hexadecimal válido o blanco por defecto (#FFFFFF) si no tiene
const getColorHex = (colorValue) => {
    const hex = cleanHex(colorValue);
    if (hex) return hex;
    return "#FFFFFF";
};

// Helper to get swatch styling: single color, double color (split 50/50), or texture image
const getSwatchStyle = (item) => {
    if (!item) return { backgroundColor: "#FFFFFF" };

    const hex1 = cleanHex(item.color_hex);
    const hex2 = cleanHex(item.color_hex_secondary);
    const rawTexture = cleanStr(item.texture);

    const isTexture = item.color_type === "texture" || (!hex1 && rawTexture);
    const isDouble = item.color_type === "double" || (hex1 && hex2);

    // 1. Textura
    if (isTexture && rawTexture) {
        const textureUrl =
            rawTexture.startsWith("http") || rawTexture.startsWith("/") || rawTexture.startsWith("data:")
                ? rawTexture
                : `/storage/images/item/${rawTexture}`;
        return {
            backgroundImage: `url("${textureUrl}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            backgroundColor: "#FFFFFF",
        };
    }

    // 2. Bicolor (2 colores: mitad de un color y mitad de otro)
    if (isDouble) {
        const col1 = hex1 || getColorHex(item.color) || "#FFFFFF";
        const col2 = hex2 || "#FFFFFF";
        return {
            background: `linear-gradient(135deg, ${col1} 50%, ${col2} 50%)`,
        };
    }

    // 3. Monocolor (1 solo color)
    if (hex1) {
        return {
            backgroundColor: hex1,
        };
    }

    // Fallback: si no tiene código hexadecimal, blanco por defecto (#FFFFFF)
    const fallbackHex = getColorHex(item.color);
    return {
        backgroundColor: fallbackHex || "#FFFFFF",
    };
};

// Formatear precios: enteros sin decimales (.00 eliminado) y con 2 decimales solo si existen
const formatPrice = (val) => {
    const num = Number(val) || 0;
    const rounded = Math.round(num * 100) / 100;
    const hasDecimals = rounded % 1 !== 0;
    return rounded.toLocaleString("en-US", {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
    });
};

const CardProductLarBis = ({ product = {}, cart = [], setCart }) => {
    // Current active variant for this card
    const [activeVariant, setActiveVariant] = useState(product);
    const [variantsList, setVariantsList] = useState([]);
    const currentItem = activeVariant || product;
    const [isFavorite, setIsFavorite] = useState(() =>
        WishlistHelper.isInWishlist(currentItem?.id || product?.id || currentItem?.slug || product?.slug)
    );
    const [isAdded, setIsAdded] = useState(false);
    const [dynamicStats, setDynamicStats] = useState(null);

    // Sincronizar estado de favoritos con WishlistHelper en tiempo real
    useEffect(() => {
        const targetId = String(currentItem?.id || product?.id || currentItem?.slug || product?.slug || "");
        if (!targetId) return;

        setIsFavorite(WishlistHelper.isInWishlist(targetId));
        if (WishlistHelper.isAuthenticated() && !WishlistHelper._initialized) {
            WishlistHelper.loadWishlist();
        }

        const handleWishlistUpdated = (e) => {
            const updatedId = e?.detail?.productId ? String(e.detail.productId) : null;
            if (updatedId && updatedId === targetId) {
                setIsFavorite(Boolean(e.detail.added));
            } else if (e?.detail?.wishlist) {
                setIsFavorite(WishlistHelper.isInWishlist(targetId));
            }
        };

        window.addEventListener("wishlist-updated", handleWishlistUpdated);
        return () => window.removeEventListener("wishlist-updated", handleWishlistUpdated);
    }, [currentItem?.id, product?.id, currentItem?.slug, product?.slug]);

    // Cargar reviews de usuarios si no vienen precargadas en el objeto producto
    useEffect(() => {
        if (
            currentItem?.comments !== undefined ||
            product?.comments !== undefined ||
            currentItem?.average_rating !== undefined ||
            product?.average_rating !== undefined ||
            currentItem?.rating !== undefined ||
            product?.rating !== undefined
        ) {
            return;
        }

        const targetId = currentItem?.id || product?.id;
        if (!targetId) return;

        let isMounted = true;
        commentsRest
            .byItem(targetId)
            .then((res) => {
                if (isMounted && res) {
                    setDynamicStats({
                        averageScore: parseFloat(res.averageScore) || 0,
                        totalReviews: res.totalReviews || 0,
                    });
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [currentItem?.id, product?.id]);

    // Sync active variant if product prop changes
    useEffect(() => {
        setActiveVariant(product);
    }, [product?.id]);

    // Load color variants if agrupador exists
    useEffect(() => {
        let isMounted = true;
        const fetchVariants = async () => {
            if (!product?.agrupador) {
                if (cleanHex(product?.color_hex) || cleanStr(product?.texture) || (product?.color && String(product.color).trim() !== "")) {
                    setVariantsList([product]);
                } else {
                    setVariantsList([]);
                }
                return;
            }

            try {
                const variants = await itemsRest.getVariantsByAgrupador(product.agrupador);
                if (isMounted) {
                    const allItems = [product, ...(variants || [])];
                    const uniqueMap = new Map();
                    allItems.forEach((item) => {
                        if (item && item.id && !uniqueMap.has(item.id)) {
                            uniqueMap.set(item.id, item);
                        }
                    });
                    const uniqueList = Array.from(uniqueMap.values());
                    const withColor = uniqueList.filter(
                        (item) =>
                            (item.color && String(item.color).trim() !== "") ||
                            cleanHex(item.color_hex) ||
                            cleanStr(item.texture)
                    );

                    // Deduplicar variantes por color / swatch para no repetir círculos idénticos
                    const seenColors = new Set();
                    const distinctColorVariants = [];
                    withColor.forEach((item) => {
                        const colKey =
                            item.color_type === "texture"
                                ? `texture-${item.texture || item.color || item.id}`
                                : item.color_type === "double"
                                ? `double-${item.color_hex}-${item.color_hex_secondary}`
                                : `single-${item.color_hex || item.color || item.id}`;
                        const cleanKey = String(colKey).trim().toLowerCase();
                        if (!seenColors.has(cleanKey)) {
                            seenColors.add(cleanKey);
                            distinctColorVariants.push(item);
                        }
                    });

                    const listToUse = distinctColorVariants.length > 0 ? distinctColorVariants : uniqueList;
                    setVariantsList(listToUse);

                    // Si el producto master no tiene color definido pero sus variantes sí,
                    // preseleccionar la primera variante para mostrar su imagen, color y precio exacto
                    if (
                        (!product.color || String(product.color).trim() === "") &&
                        !cleanHex(product.color_hex) &&
                        !cleanStr(product.texture) &&
                        distinctColorVariants.length > 0
                    ) {
                        setActiveVariant(distinctColorVariants[0]);
                    }
                }
            } catch (err) {
                console.error("Error loading agrupador variants:", err);
            }
        };

        fetchVariants();
        return () => {
            isMounted = false;
        };
    }, [product?.agrupador, product?.id]);

    // Navigation to product detail (triggered only by photo, title, SKU, or star rating)
    const goToDetail = async (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const target = activeVariant?.id ? activeVariant : product;
        if (target.id) {
            try {
                await itemsRest.updateClicks({ id: target.id });
            } catch (err) {
                console.error("Error actualizando clics de producto:", err);
            }
        }
        if (target.slug) {
            window.location.href = `/product/${target.slug}`;
        } else if (target.id) {
            window.location.href = `/product/${target.id}`;
        }
    };

    // Color swatch click handler
    const handleSelectColor = (e, variant) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveVariant(variant);
    };

    // Wishlist click handler
    const handleToggleFavorite = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = currentItem || product;
        await WishlistHelper.toggleWishlist(target);
    };

    // Moneda activa sincronizada en tiempo real con el selector del Header
    const [activeCurrency, setActiveCurrency] = useState(() => getActiveCurrency());
    useEffect(() => {
        const handleCurrencyChange = (e) => {
            if (e?.detail?.currency) {
                setActiveCurrency(e.detail.currency);
            }
        };
        window.addEventListener('currency-changed', handleCurrencyChange);
        return () => window.removeEventListener('currency-changed', handleCurrencyChange);
    }, []);

    // Add to cart click handler — Agrega la variante seleccionada con su ID, color, imagen y precio exacto
    const handleAddToCart = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const itemToAdd = activeVariant || product;

        if (typeof setCart === "function") {
            const newCart = Array.isArray(cart) ? structuredClone(cart) : [];
            const index = newCart.findIndex((x) => x.id === itemToAdd.id);

            const pricing = resolveItemPrices(itemToAdd, activeCurrency);
            const itemPrice = pricing.price;
            const itemFinalPrice = pricing.finalPrice;
            const itemDiscount = pricing.hasDiscount ? pricing.price - pricing.finalPrice : 0;

            const itemImage =
                itemToAdd.image ||
                itemToAdd.images?.[0]?.url ||
                product.image ||
                product.images?.[0]?.url ||
                "";

            const payload = {
                ...itemToAdd,
                original_price: itemToAdd.original_price ?? itemToAdd.price,
                original_final_price: itemToAdd.original_final_price ?? itemToAdd.final_price,
                original_discount: itemToAdd.original_discount ?? itemToAdd.discount,
                price: itemToAdd.original_price ?? itemToAdd.price,
                discount: itemToAdd.original_discount ?? itemToAdd.discount,
                final_price: itemToAdd.original_final_price ?? itemToAdd.final_price,
                price_usd: itemToAdd.price_usd,
                final_price_usd: itemToAdd.final_price_usd,
                currency: activeCurrency,
                image: itemImage,
            };

            if (index === -1) {
                newCart.push({ ...payload, quantity: 1 });
            } else {
                newCart[index] = {
                    ...newCart[index],
                    ...payload,
                    quantity: Number(newCart[index].quantity || 1) + 1,
                };
            }
            setCart(newCart);

            setIsAdded(true);
            setTimeout(() => setIsAdded(false), 1800);

            const variantLabel = itemToAdd.color ? ` (${itemToAdd.color})` : "";
            if (window.Toast) {
                window.Toast.fire({
                    icon: "success",
                    title: `Se añadió "${itemToAdd.name}"${variantLabel} al carrito`,
                });
            } else if (typeof Swal !== "undefined") {
                Swal.fire({
                    toast: true,
                    position: "top-end",
                    icon: "success",
                    title: `Se añadió al carrito`,
                    text: `${itemToAdd.name}${variantLabel}`,
                    showConfirmButton: false,
                    timer: 2000,
                });
            }
        } else {
            console.warn("setCart function is not provided");
        }
    };

    // Resuelve precios según la moneda activa y la jerarquía de prioridad
    const currentPricing = resolveItemPrices(currentItem, activeCurrency);
    const priceNum = currentPricing.price;
    const finalPriceNum = currentPricing.finalPrice;
    const hasDiscount = currentPricing.hasDiscount;

    // Image URL resolution (prioritizing current active variant image)
    const rawImg =
        currentItem.image ||
        currentItem.images?.[0]?.url ||
        product.image ||
        product.images?.[0]?.url;
    const imageSrc = rawImg
        ? rawImg.startsWith("http") || rawImg.startsWith("/") || rawImg.startsWith("data:")
            ? rawImg
            : `/storage/images/item/${rawImg}`
        : "/assets/img/noimage/no_img.jpg";

    // Multi-badges resolution: support both multiple badges array and single badge relation
    const rawBadges = Array.isArray(currentItem.badges) && currentItem.badges.length > 0
        ? currentItem.badges
        : currentItem.badge
            ? [currentItem.badge]
            : Array.isArray(product.badges) && product.badges.length > 0
                ? product.badges
                : product.badge
                    ? [product.badge]
                    : [];
    const baseBadges = rawBadges.filter((b) => b && b.name);

    // Safe date parser for cross-browser compatibility
    const parseTagDate = (dateStr) => {
        if (!dateStr) return null;
        if (dateStr instanceof Date) return dateStr;
        const cleanStr = typeof dateStr === "string" ? dateStr.trim().replace(" ", "T") : dateStr;
        const parsed = new Date(cleanStr);
        return isNaN(parsed.getTime()) ? new Date(dateStr) : parsed;
    };

    // Active tags resolution complying with real-time date and time range
    const rawItemTags = Array.isArray(currentItem.tags) && currentItem.tags.length > 0
        ? currentItem.tags
        : currentItem.tag
            ? [currentItem.tag]
            : Array.isArray(product.tags) && product.tags.length > 0
                ? product.tags
                : product.tag
                    ? [product.tag]
                    : Array.isArray(currentItem.all_tags) && currentItem.all_tags.length > 0
                        ? currentItem.all_tags
                        : Array.isArray(product.all_tags) && product.all_tags.length > 0
                            ? product.all_tags
                            : [];
    const now = new Date();
    const activeTags = rawItemTags
        .filter((tag) => {
            if (!tag || !tag.name) return false;
            if (tag.status === false || tag.status === 0 || tag.status === "0") return false;
            if (tag.visible === false || tag.visible === 0 || tag.visible === "0") return false;
            if (tag.start_date) {
                const start = parseTagDate(tag.start_date);
                if (start && !isNaN(start.getTime()) && now < start) return false;
            }
            if (tag.end_date) {
                const end = parseTagDate(tag.end_date);
                if (end && !isNaN(end.getTime()) && now > end) return false;
            }
            return true;
        })
        .map((tag) => ({
            id: `tag-${tag.id}`,
            name: tag.name,
            background_color: tag.background_color || "#3b82f6",
            text_color: tag.text_color || "#ffffff",
            icon: tag.icon,
        }));

    const badgesList = [...baseBadges, ...activeTags];

    // Calcular promedio dinámico de estrellas y total de reseñas de usuarios
    const approvedComments = Array.isArray(currentItem?.comments)
        ? currentItem.comments.filter((c) => (c.status === true || c.status === 1) && !c.archived)
        : Array.isArray(product?.comments)
        ? product.comments.filter((c) => (c.status === true || c.status === 1) && !c.archived)
        : null;

    let ratingScore = 0;
    let ratingReviewsCount = 0;

    if (dynamicStats) {
        ratingScore = dynamicStats.averageScore;
        ratingReviewsCount = dynamicStats.totalReviews;
    } else if (approvedComments !== null) {
        ratingReviewsCount = approvedComments.length;
        ratingScore =
            ratingReviewsCount > 0
                ? Number(
                      (
                          approvedComments.reduce((acc, c) => acc + (Number(c.rating) || 0), 0) /
                          ratingReviewsCount
                      ).toFixed(1)
                  )
                : 0;
    } else if (
        currentItem?.average_rating !== undefined ||
        currentItem?.rating !== undefined ||
        product?.average_rating !== undefined ||
        product?.rating !== undefined
    ) {
        const rawScore = currentItem?.average_rating ?? currentItem?.rating ?? product?.average_rating ?? product?.rating;
        const rawCount = currentItem?.reviews_count ?? currentItem?.comments_count ?? product?.reviews_count ?? product?.comments_count;
        ratingScore = parseFloat(rawScore) || 0;
        ratingReviewsCount = parseInt(rawCount) || 0;
    }

    return (
        <div className="group flex flex-col justify-between h-full bg-white select-none">
            {/* 1. Image Container — rectangular vertical (aspect-[4/5]) */}
            <div
                onClick={goToDetail}
                className="relative w-full bg-[#F7F7F8] rounded-[20px] p-5 flex items-center justify-center overflow-hidden cursor-pointer transition-all duration-300 group-hover:bg-[#F2F2F4] aspect-[4/5] min-h-[360px] md:min-h-[420px] lg:min-h-[440px] max-h-[520px]"
            >
                {/* Badges Container (Top-left) — Render multiple badges */}
                {badgesList.length > 0 && (
                    <div className="absolute top-[7%] left-[8%] z-10 flex flex-wrap gap-1.5 max-w-[75%] pointer-events-none">
                        {badgesList.map((badge, idx) => (
                            <span
                                key={badge.id || idx}
                                style={{
                                    backgroundColor: badge.background_color || "#FCE7F3",
                                    color: badge.text_color || "#E11D48",
                                    fontFamily: "'Epilogue', sans-serif",
                                }}
                                className="px-4 py-2.5 rounded-md text-[11px] font-semibold tracking-tight shadow-sm inline-flex items-center gap-1"
                            >
                                {badge.icon && (
                                    <img
                                        src={badge.icon.startsWith("http") || badge.icon.startsWith("/") ? badge.icon : `/storage/images/tag/${badge.icon}`}
                                        alt=""
                                        className="w-3.5 h-3.5 object-contain"
                                    />
                                )}
                                <span>{badge.name}</span>
                            </span>
                        ))}
                    </div>
                )}

                {/* Wishlist Heart Icon (Top-right) */}
                <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label="Agregar a favoritos"
                    className="absolute top-[7%] right-[7%] z-10 p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-white/60 transition-all cursor-pointer"
                >
                    <Heart
                        className={`w-6 h-6 transition-colors ${isFavorite ? "fill-red-500 text-red-500" : "text-neutral-500 hover:text-neutral-800"
                            }`}
                        strokeWidth={1.6}
                    />
                </button>

                {/* Product Image */}
                <img
                    src={imageSrc}
                    alt={currentItem.name || "Producto"}
                    className="w-full h-full object-contain max-h-[460px] transition-transform duration-500 ease-out group-hover:scale-105"
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "/assets/img/noimage/no_img.jpg";
                    }}
                />
            </div>

            {/* 2. Product Details Section — Fixed uniform height structure for all cards */}
            <div className="pt-5 pb-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                    {/* Title — Epilogue SemiBold (Uniform min-height for 2 lines) */}
                    <h3
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-xl  lg:text-xl xl:text-2xl font-semibold text-neutral-900 leading-snug line-clamp-2 min-h-[44px] cursor-pointer hover:text-neutral-600 transition-colors"
                        title={currentItem.name}
                    >
                        {currentItem.name}
                    </h3>

                    {/* SKU — Epilogue Light (Fixed height) */}
                    <p
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-[13px]  text-neutral-400 font-medium tracking-wide cursor-pointer uppercase leading-4 pt-2"
                    >
                        {currentItem.sku ? `SKU: ${currentItem.sku}` : "SKU: 10318"}
                    </p>

                    {/* Star Rating — Interactive click goes to detail (Fixed height) */}
                    <div
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="flex items-center gap-1.5 pt-2 cursor-pointer text-neutral-700"
                    >
                        {/* Estrellas Doradas según estilo de ProductDetailLarbis (#F5B800) */}
                        <div className="flex items-center text-[#F5B800]">
                            {[1, 2, 3, 4, 5].map((starIdx) => {
                                const isFilled =
                                    ratingReviewsCount > 0 &&
                                    starIdx <= Math.round(Number(ratingScore));
                                return (
                                    <Star
                                        key={starIdx}
                                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                                            isFilled
                                                ? "fill-[#F5B800] text-[#F5B800]"
                                                : "fill-transparent text-[#F5B800] stroke-[1.5]"
                                        }`}
                                    />
                                );
                            })}
                        </div>
                        <span className="text-[13px] font-medium text-neutral-700 ml-0.5">
                            {ratingReviewsCount > 0 ? ratingScore : 0} ({ratingReviewsCount})
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-neutral-600 stroke-[2]" />
                    </div>

                    {/* Color Swatches — ALWAYS reserve 32px height so cards have the exact same height even without color variations */}
                    <div className="h-8 min-h-[32px] flex items-center py-4 px-1">
                        {variantsList && (variantsList.length > 1 || (product.agrupador && variantsList.length > 0)) ? (
                            <div className="flex items-center gap-2 flex-wrap">
                                {variantsList.slice(0, 5).map((variant) => {
                                    const isSelected =
                                        (activeVariant?.id || product.id) === variant.id ||
                                        (activeVariant?.color &&
                                            variant.color &&
                                            String(activeVariant.color).trim().toLowerCase() ===
                                                String(variant.color).trim().toLowerCase());
                                    const swatchStyle = getSwatchStyle(variant);

                                    return (
                                        <button
                                            key={variant.id || variant.sku || variant.color}
                                            type="button"
                                            onClick={(e) => handleSelectColor(e, variant)}
                                            title={variant.color || "Color"}
                                            aria-label={`Seleccionar color ${variant.color || ""}`}
                                            className={`relative w-5 h-5 lg:w-6 lg:h-6 rounded-full transition-all duration-200 cursor-pointer flex items-center justify-center ${
                                                isSelected
                                                    ? "ring-1 ring-offset-1 ring-neutral-900 scale-110 shadow-xs"
                                                    : "opacity-85 hover:opacity-100 hover:scale-105"
                                            }`}
                                        >
                                            <span
                                                className="w-full h-full rounded-full border border-neutral-300 block shadow-2xs overflow-hidden"
                                                style={swatchStyle}
                                            />
                                        </button>
                                    );
                                })}
                                {variantsList.length > 5 && (
                                    <button
                                        type="button"
                                        onClick={goToDetail}
                                        title={`Ver +${variantsList.length - 5} colores más`}
                                        aria-label={`Ver +${variantsList.length - 5} colores más`}
                                        className="w-5 h-5 lg:w-6 lg:h-6 rounded-full border border-neutral-300 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-[10px] lg:text-[11px] flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                                    >
                                        +{variantsList.length - 5}
                                    </button>
                                )}
                            </div>) : null}
                    </div>
                </div>

                {/* 3. Pricing & Add To Cart Button — Anclados exactamente a la misma altura */}
                <div className="pt-4 space-y-3 mt-auto">
                    {/* Price — Epilogue SemiBold */}
                    <div
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="flex items-baseline gap-2.5 h-7"
                    >
                        <span className="text-xl md:text-3xl xl:text-[31px] font-semibold text-neutral-900 tracking-tight">
                            {CurrencySymbol(activeCurrency)}
                            {formatPrice(finalPriceNum)}
                        </span>

                        {hasDiscount && (
                            <span className="text-xl md:text-3xl xl:text-[31px] font-semibold text-[#6B6E6D] line-through tracking-tight">
                                {CurrencySymbol(activeCurrency)}
                                {formatPrice(priceNum)}
                            </span>
                        )}
                    </div>

                    {/* Button — Epilogue Medium (Fondo limpio uniforme para todos los cards) */}
                    <button
                        type="button"
                        onClick={handleAddToCart}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className={`w-full py-4 2xl:py-[18px] px-4 border-[1.5px] !mt-3 lg:!mt-5 rounded-[8px] text-base font-normal transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${isAdded
                            ? "bg-neutral-900 text-white border border-neutral-500"
                            : "bg-white text-neutral-800 border border-neutral-500 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 shadow-none"
                            }`}
                    >
                        {isAdded ? (
                            <>
                                <Check className="w-5 h-5" />
                                <span>Añadido</span>
                            </>
                        ) : (
                            <span>Añadir al carrito</span>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CardProductLarBis;
