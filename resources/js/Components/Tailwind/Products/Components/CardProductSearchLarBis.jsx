import React, { useState, useEffect } from "react";
import { Heart, ChevronDown, Check } from "lucide-react";
import { CurrencySymbol } from "../../../../Utils/Number2Currency";
import ItemsRest from "../../../../Actions/ItemsRest";
import Swal from "sweetalert2";

const itemsRest = new ItemsRest();

// Helper to map color names to HEX
const getColorHex = (colorValue) => {
    if (!colorValue) return "#CCCCCC";
    const trimmed = String(colorValue).trim();
    if (trimmed.startsWith("#") || trimmed.startsWith("rgb")) {
        return trimmed;
    }
    const colorMap = {
        blanco: "#FFFFFF",
        white: "#FFFFFF",
        negro: "#222222",
        black: "#222222",
        gris: "#9CA3AF",
        gray: "#9CA3AF",
        grey: "#9CA3AF",
        plata: "#E5E7EB",
        silver: "#E5E7EB",
        azul: "#2563EB",
        blue: "#2563EB",
        rojo: "#EF4444",
        red: "#EF4444",
        verde: "#10B981",
        green: "#10B981",
        amarillo: "#FBBF24",
        yellow: "#FBBF24",
        dorado: "#D97706",
        gold: "#D97706",
        rosa: "#EC4899",
        pink: "#EC4899",
        morado: "#8B5CF6",
        purple: "#8B5CF6",
        cafe: "#78350F",
        marron: "#78350F",
        marrón: "#78350F",
        brown: "#78350F",
        naranja: "#F97316",
        orange: "#F97316",
        beige: "#F5F5DC",
    };
    const lower = trimmed.toLowerCase();
    return colorMap[lower] || lower;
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

/**
 * CardProductSearchLarBis — Tarjeta de Producto optimizada para el Dropdown de Búsqueda
 * Diseño compacto (aspect-square, altura equilibrada sin sobreextensión vertical y tipografía adaptada).
 */
const CardProductSearchLarBis = ({ product = {}, cart = [], setCart }) => {
    // Current active variant for this card
    const [activeVariant, setActiveVariant] = useState(product);
    const [variantsList, setVariantsList] = useState([]);
    const [isFavorite, setIsFavorite] = useState(false);
    const [isAdded, setIsAdded] = useState(false);

    // Sync active variant if product prop changes
    useEffect(() => {
        setActiveVariant(product);
    }, [product?.id]);

    // Load color variants if agrupador exists
    useEffect(() => {
        let isMounted = true;
        const fetchVariants = async () => {
            if (!product?.agrupador) {
                if (product?.color) {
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
                        (item) => item.color && String(item.color).trim() !== ""
                    );

                    // Deduplicar variantes por color
                    const seenColors = new Set();
                    const distinctColorVariants = [];
                    withColor.forEach((item) => {
                        const colKey = String(item.color).trim().toLowerCase();
                        if (!seenColors.has(colKey)) {
                            seenColors.add(colKey);
                            distinctColorVariants.push(item);
                        }
                    });

                    const listToUse = distinctColorVariants.length > 0 ? distinctColorVariants : uniqueList;
                    setVariantsList(listToUse);

                    if ((!product.color || String(product.color).trim() === "") && distinctColorVariants.length > 0) {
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

    // Navigation to product detail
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
    const handleToggleFavorite = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsFavorite((prev) => !prev);
    };

    // Add to cart click handler
    const handleAddToCart = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const itemToAdd = activeVariant || product;

        if (typeof setCart === "function") {
            const newCart = Array.isArray(cart) ? structuredClone(cart) : [];
            const index = newCart.findIndex((x) => x.id === itemToAdd.id);

            const itemPrice = Number(itemToAdd.price) || 0;
            const itemDiscount = Number(itemToAdd.discount) || 0;
            const itemFinalPrice =
                Number(itemToAdd.final_price) ||
                (itemDiscount > 0 && itemDiscount < itemPrice ? itemDiscount : itemPrice);

            const itemImage =
                itemToAdd.image ||
                itemToAdd.images?.[0]?.url ||
                product.image ||
                product.images?.[0]?.url ||
                "";

            const payload = {
                ...itemToAdd,
                price: itemPrice,
                discount: itemDiscount,
                final_price: itemFinalPrice,
                image: itemImage,
            };

            if (index === -1) {
                newCart.push({ ...payload, quantity: 1 });
            } else {
                newCart[index].quantity = Number(newCart[index].quantity || 1) + 1;
            }
            setCart(newCart);

            setIsAdded(true);
            setTimeout(() => setIsAdded(false), 2000);

            const variantLabel = itemToAdd.color ? ` (${itemToAdd.color})` : "";
            if (typeof Swal !== "undefined") {
                Swal.fire({
                    icon: "success",
                    title: "Producto agregado",
                    text: `Se agregó "${itemToAdd.name}"${variantLabel} al carrito`,
                    toast: true,
                    position: "top-end",
                    showConfirmButton: false,
                    timer: 2000,
                });
            }
        } else {
            console.warn("setCart function is not provided");
        }
    };

    // Calculations for pricing and image
    const currentItem = activeVariant || product;
    const priceNum = Number(currentItem.price) || 0;
    const discountNum = Number(currentItem.discount) || 0;
    const finalPriceNum =
        Number(currentItem.final_price) ||
        (discountNum > 0 && discountNum < priceNum ? discountNum : priceNum);
    const hasDiscount = discountNum > 0 && discountNum < priceNum;

    // Image URL resolution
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

    // Multi-badges resolution
    const rawBadges = Array.isArray(currentItem.badges) && currentItem.badges.length > 0
        ? currentItem.badges
        : currentItem.badge
            ? [currentItem.badge]
            : Array.isArray(product.badges) && product.badges.length > 0
                ? product.badges
                : product.badge
                    ? [product.badge]
                    : [];
    const badgesList = rawBadges.filter((b) => b && b.name);

    // Rating
    const ratingScore = currentItem.rating || 4.9;
    const ratingReviewsCount = currentItem.reviews_count || 49;

    return (
        <div className="group flex flex-col justify-between h-full bg-white select-none">
            {/* 1. Image Container — Proporción vertical 3/4 equilibrada */}
            <div
                onClick={goToDetail}
                className="relative w-full bg-[#F7F7F8] rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-4 flex items-center justify-center overflow-hidden cursor-pointer transition-all duration-300 group-hover:bg-[#F2F2F4] aspect-[3/4] max-h-[290px] sm:max-h-[310px]"
            >
                {/* Badges Container (Top-left) */}
                {badgesList.length > 0 && (
                    <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap gap-1 max-w-[75%] pointer-events-none">
                        {badgesList.map((badge, idx) => (
                            <span
                                key={badge.id || idx}
                                style={{
                                    backgroundColor: badge.background_color || "#FCE7F3",
                                    color: badge.text_color || "#E11D48",
                                    fontFamily: "'Epilogue', sans-serif",
                                }}
                                className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold tracking-tight shadow-2xs"
                            >
                                {badge.name}
                            </span>
                        ))}
                    </div>
                )}

                {/* Wishlist Heart Icon (Top-right) */}
                <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label="Agregar a favoritos"
                    className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-white/70 transition-all cursor-pointer"
                >
                    <Heart
                        className={`w-4 h-4 transition-colors ${isFavorite ? "fill-red-500 text-red-500" : "text-neutral-400 hover:text-neutral-800"
                            }`}
                        strokeWidth={1.6}
                    />
                </button>

                {/* Product Image — Altura proporcionada al aspecto 3/4 */}
                <img
                    src={imageSrc}
                    alt={currentItem.name || "Producto"}
                    className="w-full h-full object-contain max-h-[230px] sm:max-h-[250px] transition-transform duration-500 ease-out group-hover:scale-105"
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "/assets/img/maqueta/blue_dog_sculpture.jpg";
                    }}
                />
            </div>

            {/* 2. Product Details Section */}
            <div className="pt-2.5 pb-1 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                    {/* Title — Epilogue SemiBold compacto */}
                    <h3
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-[13px] sm:text-[14px] font-semibold text-neutral-900 leading-snug line-clamp-2 min-h-[38px] cursor-pointer hover:text-neutral-600 transition-colors"
                        title={currentItem.name}
                    >
                        {currentItem.name}
                    </h3>

                    {/* SKU */}
                    <p
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-[10px] text-neutral-400 font-light tracking-wide cursor-pointer uppercase h-3.5 leading-3.5"
                    >
                        {currentItem.sku ? `SKU: ${currentItem.sku}` : "SKU: 10318"}
                    </p>

                    {/* Star Rating */}
                    <div
                        onClick={goToDetail}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="flex items-center gap-1 cursor-pointer text-neutral-700 h-4 text-xs"
                    >
                        <div className="flex items-center text-[#F59E0B] tracking-[-1px] text-[13px]">
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                        </div>
                        <span className="text-[11px] font-medium text-neutral-600 ml-0.5">
                            {ratingScore} ({ratingReviewsCount})
                        </span>
                        <ChevronDown className="w-3 h-3 text-neutral-500 stroke-[2]" />
                    </div>

                    {/* Color Swatches */}
                    <div className="h-6 min-h-[24px] flex items-center pt-0.5">
                        {variantsList && (variantsList.length > 1 || (product.agrupador && variantsList.length > 0)) ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {variantsList.map((variant) => {
                                    const isSelected =
                                        (activeVariant?.id || product.id) === variant.id ||
                                        (activeVariant?.color &&
                                            variant.color &&
                                            String(activeVariant.color).trim().toLowerCase() ===
                                                String(variant.color).trim().toLowerCase());
                                    const hex = getColorHex(variant.color);
                                    const isWhite = hex.toLowerCase() === "#ffffff" || hex.toLowerCase() === "#fff";

                                    return (
                                        <button
                                            key={variant.id || variant.sku || variant.color}
                                            type="button"
                                            onClick={(e) => handleSelectColor(e, variant)}
                                            title={variant.color || "Color"}
                                            aria-label={`Seleccionar color ${variant.color || ""}`}
                                            className={`relative w-3.5 h-3.5 rounded-full transition-all duration-200 cursor-pointer ${isSelected
                                                ? "ring-2 ring-offset-1 ring-neutral-900 scale-110 shadow-xs"
                                                : "hover:scale-110 opacity-85 hover:opacity-100"
                                                } ${isWhite ? "border border-neutral-300" : ""}`}
                                            style={{ backgroundColor: hex }}
                                        />
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* 3. Pricing & Add To Cart Button */}
                <div className="pt-2 space-y-2 mt-auto">
                    {/* Price — Epilogue SemiBold */}
                    <div
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="flex items-baseline gap-2 h-6"
                    >
                        <span className="text-[16px] sm:text-[17px] font-semibold text-neutral-900 tracking-tight">
                            {CurrencySymbol()}
                            {formatPrice(finalPriceNum)}
                        </span>

                        {hasDiscount && (
                            <span className="text-[12px] sm:text-[13px] font-normal text-neutral-400 line-through tracking-tight">
                                {CurrencySymbol()}
                                {formatPrice(priceNum)}
                            </span>
                        )}
                    </div>

                    {/* Button */}
                    <button
                        type="button"
                        onClick={handleAddToCart}
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className={`w-full py-2 px-3 rounded-[8px] text-[12px] sm:text-[13px] font-medium transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${isAdded
                            ? "bg-emerald-600 text-white border border-emerald-600"
                            : "bg-white text-neutral-800 border border-neutral-300 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 shadow-none"
                            }`}
                    >
                        {isAdded ? (
                            <>
                                <Check className="w-3.5 h-3.5" />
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

export default CardProductSearchLarBis;
