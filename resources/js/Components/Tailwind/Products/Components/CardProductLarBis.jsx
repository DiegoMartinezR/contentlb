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

const CardProductLarBis = ({ product = {}, cart = [], setCart }) => {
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
                if (product?.color && String(product.color).trim() !== "") {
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

                    // Deduplicar variantes por color para no repetir círculos idénticos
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

                    // Si el producto master no tiene color definido pero sus variantes sí,
                    // preseleccionar la primera variante para mostrar su imagen, color y precio exacto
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
    const handleToggleFavorite = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsFavorite((prev) => !prev);
    };

    // Add to cart click handler — Agrega la variante seleccionada con su ID, color, imagen y precio exacto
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
                newCart[index].quantity = (newCart[index].quantity || 1) + 1;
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

    // Calculations for pricing and image
    const currentItem = activeVariant || product;
    const priceNum = Number(currentItem.price) || 0;
    const discountNum = Number(currentItem.discount) || 0;
    const finalPriceNum =
        Number(currentItem.final_price) ||
        (discountNum > 0 && discountNum < priceNum ? discountNum : priceNum);
    const hasDiscount = discountNum > 0 && discountNum < priceNum;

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
    const badgesList = rawBadges.filter((b) => b && b.name);

    // Rating placeholder (standard 4.9 (49) matching the mockup)
    const ratingScore = currentItem.rating || 4.9;
    const ratingReviewsCount = currentItem.reviews_count || 49;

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
                                className="px-4 py-2.5 rounded-md text-[11px] font-semibold tracking-tight shadow-sm"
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
                        {/* 5 Filled Golden Stars */}
                        <div className="flex items-center text-[#FFCC00] text-sm md:text-base lg:text-2xl tracking-[-1px]">
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                            <span>★</span>
                        </div>
                        <span className="text-[13px] font-medium text-neutral-700 ml-0.5">
                            {ratingScore} ({ratingReviewsCount})
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-neutral-600 stroke-[2]" />
                    </div>

                    {/* Color Swatches — ALWAYS reserve 32px height so cards have the exact same height even without color variations */}
                    <div className="h-8 min-h-[32px] flex items-center py-4 px-1">
                        {variantsList && (variantsList.length > 1 || (product.agrupador && variantsList.length > 0)) ? (
                            <div className="flex items-center gap-2 flex-wrap">
                                {variantsList.map((variant) => {
                                    const isSelected =
                                        (activeVariant?.id || product.id) === variant.id ||
                                        (activeVariant?.color &&
                                            variant.color &&
                                            String(activeVariant.color).trim().toLowerCase() ===
                                                String(variant.color).trim().toLowerCase());
                                    const hex = getColorHex(variant.color);
                                    const isWhite =
                                        hex.toLowerCase() === "#ffffff" || hex.toLowerCase() === "#fff";

                                    return (
                                        <button
                                            key={variant.id || variant.sku || variant.color}
                                            type="button"
                                            onClick={(e) => handleSelectColor(e, variant)}
                                            title={variant.color || "Color"}
                                            aria-label={`Seleccionar color ${variant.color || ""}`}
                                            className={`relative w-5 h-5 lg:w-6 lg:h-6 rounded-full transition-all duration-200 cursor-pointer ${
                                                isSelected
                                                    ? "ring-2 ring-offset-2 ring-neutral-900 scale-110 shadow-xs"
                                                    : "opacity-85 hover:opacity-100 hover:scale-105"
                                            } ${isWhite ? "border border-neutral-300" : ""}`}
                                            style={{ backgroundColor: hex }}
                                        />
                                    );
                                })}
                            </div>
                        ) : null}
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
                            {CurrencySymbol()}
                            {formatPrice(finalPriceNum)}
                        </span>

                        {hasDiscount && (
                            <span className="text-xl md:text-3xl xl:text-[31px] font-semibold text-[#6B6E6D] line-through tracking-tight">
                                {CurrencySymbol()}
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
