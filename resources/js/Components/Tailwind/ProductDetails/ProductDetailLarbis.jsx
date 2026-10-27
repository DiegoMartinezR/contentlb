import React, { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    Star,
    Heart,
    Share2,
    Download,
    FileText,
    CheckCircle2,
    Truck,
    RotateCcw,
    ShieldCheck,
    Minus,
    Plus,
    Check,
    ArrowRight,
    ArrowLeft,
    Sparkles,
} from "lucide-react";
import ItemsRest from "../../../Actions/ItemsRest";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { CurrencySymbol } from "../../../Utils/Number2Currency";
import General from "../../../Utils/General";
import CartModalRainstar from "../Components/CartModalRainstar";
import CardProductCrossSellLarBis from "../Products/Components/CardProductCrossSellLarBis";

/**
 * Helper para formatear precios: enteros sin decimales si es exacto, o con decimales si tiene
 */
const formatPrice = (val) => {
    if (val === undefined || val === null || val === "") return "";
    const num = Number(val);
    if (isNaN(num)) return String(val);
    const rounded = Math.round(num * 100) / 100;
    const hasDecimals = rounded % 1 !== 0;
    return rounded.toLocaleString("en-US", {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
    });
};

/**
 * ProductDetailLarbis — Prototipo Funcional de Alta Fidelidad
 *
 * Características principales:
 * - Columna Izquierda STICKY (lg:sticky lg:top-24):
 *    - Tira vertical de miniaturas (8 thumbnails con indicador activo de borde negro)
 *    - Contenedor de imagen principal con bordes redondeados y flecha flotante de avance (→)
 * - Columna Derecha con Scroll Fluido:
 *    - Título en Epilogue SemiBold
 *    - SKU, Calificación por estrellas (4.3), "Escribe una reseña" y botón de Wishlist (Heart)
 *    - Descripción breve con botón expandible "Leer más" / "Leer menos"
 *    - Selector de Color interactivo con swatches circulares ("Color: Blanco")
 *    - Selector de cantidad en formato píldora (- 1 +)
 *    - Precios con oferta y descuento tachado
 *    - Botones de acción "Comprar ahora" y "Añadir al carrito"
 *    - Módulo Cross-Sell "Filtros & Accesorios" con tarjetas, insignias, calificaciones y carrusel
 *    - Acordeones interactivos: "Características del producto", "Envíos y devoluciones", "Descargar ficha técnica"
 */
const getColorCss = (colorStr) => {
    if (!colorStr) return "#e5e7eb";
    const c = String(colorStr).trim().toLowerCase();
    if (c.startsWith("#") || c.startsWith("rgb")) return colorStr;
    const map = {
        blanco: "#FFFFFF",
        white: "#FFFFFF",
        negro: "#171717",
        black: "#171717",
        gris: "#9CA3AF",
        gray: "#9CA3AF",
        "gris claro": "#D1D5DB",
        "gris oscuro": "#4B5563",
        rojo: "#EF4444",
        red: "#EF4444",
        azul: "#3B82F6",
        blue: "#3B82F6",
        verde: "#10B981",
        green: "#10B981",
        amarillo: "#F59E0B",
        yellow: "#F59E0B",
        dorado: "#D4AF37",
        gold: "#D4AF37",
        plata: "#E5E7EB",
        silver: "#E5E7EB",
        marron: "#78350F",
        cafe: "#78350F",
        brown: "#78350F",
        beige: "#F5F5DC",
        naranja: "#F97316",
        orange: "#F97316",
        morado: "#8B5CF6",
        purple: "#8B5CF6",
        rosa: "#EC4899",
        rosado: "#EC4899",
        pink: "#EC4899",
    };
    return map[c] || c;
};

const ProductDetailLarbis = ({
    item = {},
    data = {},
    setCart,
    cart = [],
    generals = [],
    favorites = [],
    setFavorites,
    session = null,
    isUser = null,
    ...rest
}) => {
    const itemsRest = new ItemsRest();

    // Estados de variantes y producto activo
    const [selectedVariant, setSelectedVariant] = useState(item);
    const [variantsForSelectedGroup, setVariantsForSelectedGroup] = useState([]);
    const [selectedAttributes, setSelectedAttributes] = useState({});
    const [selectedColor, setSelectedColor] = useState(item?.color || "");

    // Estados de UI y navegación de imágenes
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [activeImage, setActiveImage] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [isFavorite, setIsFavorite] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [relationsItems, setRelationsItems] = useState([]);

    // Estados para Reseñas dinámicas
    const [reviewStats, setReviewStats] = useState({
        averageScore: "5.0",
        totalReviews: 0,
    });

    useEffect(() => {
        const handleStats = (e) => {
            if (e?.detail) {
                setReviewStats(e.detail);
            }
        };
        window.addEventListener("product-review-stats-loaded", handleStats);
        return () => window.removeEventListener("product-review-stats-loaded", handleStats);
    }, []);

    const scrollToReviews = (openModal = false) => {
        const findTarget = () =>
            document.getElementById("product-reviews-section") ||
            document.querySelector("[data-section='product-reviews']") ||
            document.querySelector(".product-reviews-section") ||
            document.getElementById("write-review-form-container") ||
            document.querySelector("section[id*='review']") ||
            document.querySelector("[class*='ProductDetailReview']");

        const el = findTarget();
        if (el) {
            const headerOffset = 100;
            const elementPosition = el.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth",
            });
        }

        if (openModal) {
            window.dispatchEvent(new CustomEvent("open-product-review-modal"));
        }
    };

    // Estados de acordeones (Características cerrado por defecto)
    const [accordionOpen, setAccordionOpen] = useState({
        features: false,
        shipping: false,
        specs: false,
    });

    // Swiper ref para Filtros & Accesorios
    const accessoriesSwiperRef = useRef(null);
    const [activeAccessoryIndex, setActiveAccessoryIndex] = useState(0);

    // Refs para autoscroll de miniaturas
    const thumbnailRefs = useRef([]);
    useEffect(() => {
        if (thumbnailRefs.current && thumbnailRefs.current[activeImageIndex]) {
            thumbnailRefs.current[activeImageIndex].scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "nearest",
            });
        }
    }, [activeImageIndex]);

    // Identificar el producto Master del grupo (el que tiene is_master: true/1, o item si es master)
    const masterProduct =
        variantsForSelectedGroup.find((v) => v.is_master || v.is_master === 1) ||
        (item?.is_master ? item : null) ||
        item;

    const currentVariant = selectedVariant || item;

    // Helper para verificar texto HTML significativo (no vacío ni solo <p><br></p>)
    const hasHtmlContent = (str) => {
        if (!str || typeof str !== "string") return false;
        const plain = str.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
        return plain.length > 0;
    };

    // Descripción: usar la de la variante si tiene contenido real; sino, heredar del master
    const resolvedDescription = hasHtmlContent(currentVariant?.description)
        ? currentVariant.description
        : (masterProduct?.description || item?.description || "");

    // Resumen: usar el de la variante si tiene contenido; sino, del master
    const resolvedSummary = hasHtmlContent(currentVariant?.summary)
        ? currentVariant.summary
        : (masterProduct?.summary || item?.summary || "");

    // Especificaciones / Características: si la variante tiene las suyas propias, usarlas; sino, heredar del master
    const variantSpecs = (
        Array.isArray(currentVariant?.specifications) && currentVariant.specifications.length > 0
            ? currentVariant.specifications
            : null
    );
    const masterSpecs = (
        Array.isArray(masterProduct?.specifications) && masterProduct.specifications.length > 0
            ? masterProduct.specifications
            : (Array.isArray(item?.specifications) && item.specifications.length > 0 ? item.specifications : null)
    );
    const resolvedSpecifications = variantSpecs || masterSpecs || [];

    // Ficha técnica (PDF): si la variante tiene pdf propio, usarlo; sino, heredar del master
    const variantPdf = currentVariant?.pdf;
    const masterPdf = masterProduct?.pdf || item?.pdf;
    const resolvedPdf = variantPdf || masterPdf;

    // Video: si la variante tiene linkvideo, usarlo; sino, del master
    const resolvedVideo =
        (Array.isArray(currentVariant?.linkvideo) && currentVariant.linkvideo.length > 0) || currentVariant?.linkvideo
            ? currentVariant.linkvideo
            : (masterProduct?.linkvideo || item?.linkvideo);

    // SKU: siempre de la variante activa (o master como fallback)
    const resolvedSku = currentVariant?.sku || masterProduct?.sku || item?.sku || "";

    // Precios: SIEMPRE de la variante activa
    const resolvedPrice = currentVariant?.price ?? masterProduct?.price ?? item?.price ?? 0;
    const resolvedDiscount = currentVariant?.discount ?? masterProduct?.discount ?? item?.discount ?? 0;
    const resolvedFinalPrice = currentVariant?.final_price ?? masterProduct?.final_price ?? item?.final_price ?? 0;

    // Nombre / Título: si la variante tiene nombre, usarlo; sino, del master
    const resolvedName = currentVariant?.name || masterProduct?.name || item?.name;

    const currentProduct = {
        ...masterProduct,
        ...currentVariant,
        id: currentVariant?.id || masterProduct?.id || item?.id,
        name: resolvedName,
        sku: resolvedSku,
        price: resolvedPrice,
        discount: resolvedDiscount,
        final_price: resolvedFinalPrice,
        description: resolvedDescription,
        summary: resolvedSummary,
        specifications: resolvedSpecifications,
        pdf: resolvedPdf,
        linkvideo: resolvedVideo,
        color: currentVariant?.color || selectedColor || item?.color,
        brand: currentVariant?.brand || masterProduct?.brand || item?.brand,
        category: currentVariant?.category || masterProduct?.category || item?.category,
        subcategory: currentVariant?.subcategory || masterProduct?.subcategory || item?.subcategory,
    };

    // Función para seleccionar variante y actualizar la URL sin recargar la página
    const handleSelectVariant = (variantOrColor) => {
        let target = null;
        if (typeof variantOrColor === "object" && variantOrColor !== null) {
            target = variantOrColor;
        } else if (typeof variantOrColor === "string") {
            target = variantsForSelectedGroup.find(
                (v) => v.color && String(v.color).trim().toLowerCase() === variantOrColor.trim().toLowerCase()
            );
        }
        if (!target) return;

        setSelectedVariant(target);
        setSelectedColor(target.color || "");
        setActiveImageIndex(0);

        // Actualizar URL en el navegador
        const targetSlug = target.slug || target.id;
        if (targetSlug) {
            const targetUrl = `/product/${targetSlug}`;
            if (window.location.pathname !== targetUrl) {
                window.history.pushState({ variantId: target.id }, "", targetUrl);
            }
        }
    };

    // Sincronizar navegación atrás/adelante del navegador con la variante activa
    useEffect(() => {
        const handlePopState = () => {
            const pathParts = window.location.pathname.split("/product/");
            if (pathParts.length > 1) {
                const currentSlug = pathParts[1].replace(/\/$/, "");
                const matched = variantsForSelectedGroup.find(
                    (v) => String(v.slug) === currentSlug || String(v.id) === currentSlug
                );
                if (matched) {
                    setSelectedVariant(matched);
                    setSelectedColor(matched.color || "");
                    setActiveImageIndex(0);
                }
            }
        };

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [variantsForSelectedGroup]);

    // Lógica de descuento
    const hasDiscount =
        Number(currentProduct?.price) > Number(currentProduct?.final_price) &&
        Number(currentProduct?.final_price) > 0;

    // Sincronizar favoritos
    useEffect(() => {
        if (favorites && Array.isArray(favorites) && currentProduct?.id) {
            setIsFavorite(favorites.some((fav) => (fav?.id || fav) === currentProduct.id));
        }
    }, [favorites, currentProduct?.id]);

    const toggleFavorite = () => {
        const nextState = !isFavorite;
        setIsFavorite(nextState);

        if (setFavorites) {
            if (nextState) {
                setFavorites([...(favorites || []), currentProduct]);
            } else {
                setFavorites((favorites || []).filter((f) => (f?.id || f) !== currentProduct.id));
            }
        }

        Swal.fire({
            toast: true,
            position: "bottom-end",
            icon: nextState ? "success" : "info",
            title: nextState
                ? "Añadido a tu lista de deseos"
                : "Eliminado de tu lista de deseos",
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true,
        });
    };

    // Control de stock y cantidad
    const isOutOfStock =
        !currentProduct?.stock_unlimited &&
        (currentProduct?.stock <= 0 || !currentProduct?.stock);

    useEffect(() => {
        const maxQty = currentProduct?.stock_unlimited ? 99 : currentProduct?.stock || 0;
        if (maxQty <= 0) {
            setQuantity(0);
        } else if (quantity > maxQty) {
            setQuantity(maxQty);
        } else if (quantity === 0) {
            setQuantity(1);
        }
    }, [currentProduct?.id]);

    // Productos relacionados / accesorios
    const productosRelacionados = async (prod) => {
        try {
            const request = {
                id: prod?.id,
                related_filter: data?.related_filter || "manual_or_group",
                related_limit: data?.related_limit || 8,
            };
            const response = await itemsRest.productsRelations(request);
            if (!response || !Array.isArray(response) || response.length === 0) {
                setRelationsItems([]);
                return;
            }
            setRelationsItems(response);
        } catch (error) {
            setRelationsItems([]);
        }
    };

    useEffect(() => {
        if (item?.id) {
            productosRelacionados(item);
            setSelectedVariant(item);
            setSelectedColor(item?.color || "");

            const initialAttributes = {};
            const itemAttrs = Array.isArray(item.attributes)
                ? item.attributes
                : Object.values(item.attributes || {});

            if (itemAttrs.length > 0) {
                itemAttrs.forEach((attr) => {
                    const attrName = attr.name || attr.slug;
                    const value = attr.pivot?.value || attr.value;
                    if (value) {
                        initialAttributes[attrName] = {
                            value,
                            itemId: item.id,
                            item: item,
                        };
                    }
                });
            }
            setSelectedAttributes(initialAttributes);

            if (item.agrupador) {
                fetch(`/api/items/variants/${item.agrupador}`)
                    .then((res) => res.json())
                    .then((resData) => {
                        const variantsData = Array.isArray(resData)
                            ? resData
                            : Object.values(resData || {});
                        const allVariants = [item, ...variantsData];
                        const uniqueVariants = Array.from(
                            new Map(allVariants.map((v) => [v.id, v])).values()
                        );
                        setVariantsForSelectedGroup(uniqueVariants);

                        // Mantener una variante seleccionada por defecto si es un producto con variantes
                        const variantsWithColor = uniqueVariants.filter(
                            (v) => v.color && String(v.color).trim() !== ""
                        );

                        if ((!item.color || String(item.color).trim() === "") && variantsWithColor.length > 0) {
                            const defaultVariant = variantsWithColor[0];
                            setSelectedVariant(defaultVariant);
                            setSelectedColor(defaultVariant.color);
                            const targetSlug = defaultVariant.slug || defaultVariant.id;
                            if (targetSlug && window.location.pathname !== `/product/${targetSlug}`) {
                                window.history.replaceState({ variantId: defaultVariant.id }, "", `/product/${targetSlug}`);
                            }
                        } else if (item.color && String(item.color).trim() !== "") {
                            setSelectedVariant(item);
                            setSelectedColor(item.color);
                        }
                    })
                    .catch(() => {
                        setVariantsForSelectedGroup([item]);
                    });
            } else {
                setVariantsForSelectedGroup([item]);
            }
        }
    }, [item]);

    // Galería de imágenes: si la variante seleccionada tiene su propia multimedia, mostrarla;
    // de lo contrario, mantener la galería del producto master
    const getValidImages = (obj) => {
        if (!obj) return [];
        const raw = [
            obj?.image,
            ...(Array.isArray(obj?.images) ? obj.images : Object.values(obj?.images || {})),
        ];
        return raw
            .map((img) => img?.url || img)
            .filter(
                (url, idx, self) =>
                    url &&
                    typeof url === "string" &&
                    !url.includes("no_img") &&
                    !url.includes("null") &&
                    self.indexOf(url) === idx
            );
    };

    const variantImages = getValidImages(selectedVariant);
    const masterImages = getValidImages(masterProduct || item);

    const displayImages =
        variantImages.length > 0
            ? variantImages
            : masterImages.length > 0
                ? masterImages
                : ["/api/cover/thumbnail/null"];

    const currentMainImage = displayImages[activeImageIndex] || displayImages[0];

    const getImageUrl = (img) => {
        if (!img) return "/api/cover/thumbnail/null";
        if (img.startsWith("http") || img.startsWith("/") || img.startsWith("data:")) {
            return img;
        }
        return `/storage/images/item/${img}`;
    };

    const handleNextImage = () => {
        setActiveImageIndex((prev) => (prev + 1) % displayImages.length);
    };

    const handlePrevImage = () => {
        setActiveImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
    };

    // Añadir al Carrito
    const handleAddToCart = (e, productToAdd = currentProduct, qty = quantity) => {
        if (e) e.stopPropagation();

        if (!cart || !setCart) {
            Swal.fire({
                title: "Error",
                text: "No se puede acceder al carrito.",
                icon: "error",
            });
            return;
        }

        if (!productToAdd.stock_unlimited) {
            const currentStock = productToAdd.stock || 0;
            if (currentStock <= 0) {
                Swal.fire({
                    title: "Producto agotado",
                    text: "Este producto se encuentra temporalmente agotado.",
                    icon: "warning",
                    confirmButtonText: "Entendido",
                    confirmButtonColor: "#222222",
                });
                return;
            }
        }

        const newCart = structuredClone(cart);
        const index = newCart.findIndex((x) => x.id === productToAdd?.id);
        if (index === -1) {
            newCart.push({ ...productToAdd, quantity: qty });
        } else {
            newCart[index].quantity += qty;
        }

        setCart(newCart);
        setModalOpen(true);
    };

    // Comprar Ahora (Añade y abre checkout/carrito)
    const handleBuyNow = () => {
        handleAddToCart(null, currentProduct, quantity);
    };

    // Manejo de compartir
    const handleShare = () => {
        if (navigator.share) {
            navigator
                .share({
                    title: currentProduct?.name || item?.name,
                    text: currentProduct?.description?.replace(/<[^>]*>/g, ""),
                    url: window.location.href,
                })
                .catch(() => { });
        } else {
            navigator.clipboard.writeText(window.location.href);
            Swal.fire({
                title: "Enlace copiado",
                text: "El enlace del producto ha sido copiado al portapapeles.",
                icon: "success",
                timer: 2000,
                showConfirmButton: false,
            });
        }
    };

    // Lista de productos relacionados (solo datos reales)
    const accessoriesList = Array.isArray(relationsItems) ? relationsItems : [];

    // Título de la sección de cross-sell: Subcategoría en 1er lugar, o Categoría si no tiene subcategoría
    const crossSellTitle =
        currentProduct?.subcategory?.name ||
        item?.subcategory?.name ||
        currentProduct?.sub_category?.name ||
        item?.sub_category?.name ||
        currentProduct?.category?.name ||
        item?.category?.name ||
        "Filtros & Accesorios";

    // Políticas de envío
    const deliveryPolicy =
        generals?.find((g) => g.correlative === "delivery_policy")?.description ||
        `Envíos a todo el país en 24 a 48 horas en Lima Metropolitana y 3 a 5 días laborables a provincias. Embalaje reforzado y seguro para garantizar la máxima protección de tu equipo.`;

    // Especificaciones del producto (extraídas dinámicamente o estáticas de referencia)
    const dbSpecifications = (
        Array.isArray(currentProduct?.specifications) && currentProduct.specifications.length > 0
            ? currentProduct.specifications
            : Array.isArray(item?.specifications)
                ? item.specifications
                : []
    );

    const staticSpecifications = [
        { title: "Área de Cobertura", description: "Hasta 50 m² con purificación integral 360°" },
        { title: "Tecnología de Filtración", description: "Filtro Todo-en-Uno True HEPA (99.97%) + PlasmaWave®" },
        { title: "Velocidades de Ventilador", description: "4 niveles (Silencioso, Medio, Alto, Turbo / Auto)" },
        { title: "Sensores Inteligentes", description: "Smart Sensor de partículas PM2.5 con indicador LED en tiempo real" },
        { title: "Modo Noche", description: "Ajuste automático ultrasilencioso (23.8 dB) y atenuación de luz" },
        { title: "Consumo Eléctrico", description: "40 Watts de ultra bajo consumo energético (Energy Star®)" },
        { title: "Dimensiones y Peso", description: "24.1 cm x 24.1 cm x 37.1 cm / 3.1 kg" },
        { title: "Certificaciones Internacionales", description: "AHAM Verifide®, ECARF, Energy Star®, RoHS" },
    ];

    const displaySpecifications = dbSpecifications.length > 0 ? dbSpecifications : staticSpecifications;

    // Archivos PDF / Ficha técnica
    const rawPdf = currentProduct?.pdf || item?.pdf;
    const pdfFiles = Array.isArray(rawPdf)
        ? rawPdf.filter(Boolean)
        : (rawPdf ? [rawPdf] : []);

    // Toggle de acordeón
    const toggleAccordion = (key) => {
        setAccordionOpen((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    return (
        <main
            id={data?.element_id || "productDetailLarbis"}
            className="bg-white min-h-screen text-[#222222] pt-28 sm:pt-32 md:pt-36 lg:pt-40 pb-16 lg:pb-20  font-['Epilogue',sans-serif] antialiased"
        >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Breadcrumbs Navigation */}
                <nav className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium text-neutral-400 mb-6 sm:mb-8 flex-wrap" aria-label="Breadcrumb">
                    <a href="/" className="hover:text-[#222222] transition-colors">
                        Inicio
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    <a href="/tienda" className="hover:text-[#222222] transition-colors">
                        Tienda
                    </a>
                    {currentProduct?.category?.name && (
                        <>
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                            <a
                                href={`/tienda?category=${currentProduct.category.slug || currentProduct.category.id}`}
                                className="hover:text-[#222222] transition-colors"
                            >
                                {currentProduct.category.name}
                            </a>
                        </>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    <span className="text-[#222222] font-semibold truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                        {currentProduct?.name || item?.name || "Detalle de Producto"}
                    </span>
                </nav>

                {/* Contenedor Principal: 2 Columnas con Izquierda Sticky */}
                <article
                    itemScope
                    itemType="https://schema.org/Product"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-14 items-start"
                >
                    {/* ============================================================ */}
                    {/* COLUMNA IZQUIERDA: GALERÍA DE IMÁGENES (STICKY)              */}
                    {/* ============================================================ */}
                    <div className="lg:col-span-6 xl:col-span-8 lg:sticky lg:top-32 xl:top-36 z-10 transition-all">
                        <div className="flex flex-col-reverse md:flex-row gap-3 sm:gap-4 items-start w-full">
                            {/* Tira Vertical de Miniaturas (Dinámica: se limita a 6 visibles y luego scrolleable) */}
                            <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto w-full md:w-20 lg:w-[84px] shrink-0 md:max-h-full scrollbar-thin scrollbar-thumb-neutral-300 py-1">
                                {displayImages.map((img, idx) => {
                                    const isActive = activeImageIndex === idx;
                                    const imgUrl = getImageUrl(img);

                                    return (
                                        <button
                                            key={idx}
                                            ref={(el) => (thumbnailRefs.current[idx] = el)}
                                            type="button"
                                            onClick={() => setActiveImageIndex(idx)}
                                            aria-label={`Ver imagen ${idx + 1}`}
                                            className={`w-16 md:w-full aspect-square rounded-lg p-1.5 bg-white shrink-0 transition-all duration-200 cursor-pointer flex items-center justify-center relative overflow-hidden group ${isActive
                                                ? "border-2 border-[#222222] shadow-xs"
                                                : "border border-neutral-200 hover:border-neutral-400 opacity-80 hover:opacity-100"
                                                }`}
                                        >
                                            <img
                                                src={imgUrl}
                                                alt={`Miniatura ${idx + 1}`}
                                                className="w-full h-full object-contain aspect-square mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                                                onError={(e) => {
                                                    e.target.src = "/api/cover/thumbnail/null";
                                                }}
                                            />
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Contenedor de Imagen Principal (Forma cuadrada aspect-square) */}
                            <div className="relative flex-1 w-full bg-white border border-neutral-200/90 rounded-2xl flex items-center justify-center p-6 sm:p-8 md:p-10 lg:p-12 overflow-hidden group aspect-square">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeImageIndex}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.02 }}
                                        transition={{ duration: 0.25, ease: "easeOut" }}
                                        className="w-full h-full flex items-center justify-center aspect-square"
                                    >
                                        <img
                                            src={getImageUrl(currentMainImage)}
                                            alt={currentProduct?.name || item?.name || "Purificador de Aire"}
                                            itemProp="image"
                                            className="max-h-full max-w-full w-full h-full object-contain aspect-square mix-blend-multiply transition-transform duration-500 group-hover:scale-105 select-none"
                                            onError={(e) => {
                                                e.target.src = "/api/cover/thumbnail/null";
                                            }}
                                        />
                                    </motion.div>
                                </AnimatePresence>

                                {/* Botón Flotante de Avance (Flecha Derecha Circular, visible si hay más de 1 imagen) */}
                                {displayImages.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={handleNextImage}
                                        aria-label="Siguiente imagen"
                                        className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 border border-neutral-300 shadow-sm flex items-center justify-center text-neutral-700 hover:text-[#222222] hover:border-[#222222] hover:scale-105 active:scale-95 transition-all duration-200 z-20 cursor-pointer"
                                    >
                                        <ArrowRight className="w-5 h-5 stroke-[1.75]" />
                                    </button>
                                )}

                                {/* Botón Compartir sutil */}
                                <button
                                    type="button"
                                    onClick={handleShare}
                                    aria-label="Compartir producto"
                                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 hover:bg-neutral-100 text-neutral-500 hover:text-[#222222] flex items-center justify-center transition-colors"
                                    title="Compartir enlace"
                                >
                                    <Share2 className="w-4 h-4 stroke-[1.75]" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* ============================================================ */}
                    {/* COLUMNA DERECHA: INFORMACIÓN Y SCROLL DETALLADO              */}
                    {/* ============================================================ */}
                    <div className="lg:col-span-6 xl:col-span-4 space-y-5 lg:space-y-6">
                        {/* Título del Producto */}
                        <div>
                            <h1
                                itemProp="name"
                                className="text-2xl sm:text-[28px] 3xl:text-[30px] font-bold text-[#222222] tracking-normal leading-snug font-['Epilogue',sans-serif]"
                            >
                                {currentProduct?.name || item?.name || "Purificador de Aire Winix T500 con Plasmawave"}
                            </h1>

                            {/* SKU */}
                            <p className="text-sm 3xl:text-sm text-neutral-400 font-light tracking-wide uppercase mt-3 3xl:mt-5 font-['Epilogue',sans-serif]">
                                SKU: {currentProduct?.sku || item?.sku }
                            </p>

                              {/* Fila de Valoración, Reseña y Wishlist */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    {/* Estrellas Doradas */}
                                    <button
                                        type="button"
                                        onClick={() => scrollToReviews(false)}
                                        className="flex items-center gap-1 group cursor-pointer text-left"
                                        aria-label="Ver reseñas de clientes"
                                    >
                                        <div className="flex items-center text-[#F5B800]">
                                            {[1, 2, 3, 4, 5].map((starIdx) => {
                                                const score = parseFloat(reviewStats.averageScore) || 5;
                                                const isFilled = starIdx <= Math.round(score);
                                                return (
                                                    <Star
                                                        key={starIdx}
                                                        className={`w-4 h-4 ${
                                                            isFilled
                                                                ? "fill-[#F5B800] text-[#F5B800]"
                                                                : "fill-transparent text-[#F5B800] stroke-[1.5]"
                                                        }`}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <span className="text-xs font-semibold text-neutral-700 ml-1 group-hover:text-[#222222]">
                                            {reviewStats.averageScore} ({reviewStats.totalReviews})
                                        </span>
                                    </button>
                                    <span className="text-neutral-300 mx-1">·</span>
                                    <button
                                        type="button"
                                        className="text-xs text-neutral-700 hover:text-[#222222] font-medium transition-colors hover:underline cursor-pointer"
                                        onClick={() => scrollToReviews(true)}
                                    >
                                        Escribe una reseña
                                    </button>
                                </div>

                                {/* Botón Favorito / Wishlist (Heart) */}
                                <button
                                    type="button"
                                    onClick={toggleFavorite}
                                    aria-label="Guardar en favoritos"
                                    className="p-1.5 text-neutral-400 hover:text-rose-500 transition-colors"
                                >
                                    <Heart
                                        className={`w-5 h-5 transition-transform active:scale-125 ${isFavorite
                                            ? "fill-rose-500 text-rose-500"
                                            : "stroke-[1.75] hover:fill-rose-100"
                                            }`}
                                    />
                                </button>
                            </div>
                        </div>

                      

                        {/* Descripción y Enlace 'Leer más' */}
                        <div className="text-neutral-600 text-sm leading-relaxed font-normal">
                            <p className={`${isDescriptionExpanded ? "" : "line-clamp-3"}`}>
                                {currentProduct?.description
                                    ? currentProduct.description.replace(/<[^>]*>/g, "")
                                    : "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh euismod tincidunt ut laoreet dolore magna aliquam erat volutpat. Su innovador sistema de purificación ofrece el más alto y un rendimiento duradero para años de tranquilidad y aire limpio en cualquier ambiente de tu hogar u oficina."}
                            </p>
                            <button
                                type="button"
                                onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                                className="mt-1 text-xs font-semibold text-[#222222] underline hover:text-neutral-600 transition-colors cursor-pointer inline-block"
                            >
                                {isDescriptionExpanded ? "Leer menos" : "Leer más"}
                            </button>
                        </div>

                        {/* Selector de Color Dinámico */}
                        {(() => {
                            const colorVariants = variantsForSelectedGroup.filter(
                                (v) => v.color && String(v.color).trim().length > 0
                            );
                            const hasColors =
                                colorVariants.length > 0 ||
                                (currentProduct?.color && String(currentProduct.color).trim().length > 0);
                            if (!hasColors) return null;

                            // Deduplicar por color para no repetir opciones idénticas
                            const seenColors = new Set();
                            const uniqueColorVariants = [];
                            colorVariants.forEach((v) => {
                                const colKey = String(v.color).trim().toLowerCase();
                                if (!seenColors.has(colKey)) {
                                    seenColors.add(colKey);
                                    uniqueColorVariants.push(v);
                                }
                            });

                            const itemsToDisplay =
                                uniqueColorVariants.length > 0
                                    ? uniqueColorVariants
                                    : [{ id: currentProduct?.id, color: currentProduct?.color }];

                            const activeColorName =
                                selectedVariant?.color ||
                                selectedColor ||
                                currentProduct?.color ||
                                itemsToDisplay[0]?.color;

                            return (
                                <div className="space-y-2.5 pt-1">
                                    <p className="text-sm text-[#222222] font-normal">
                                        Color: <span className="font-semibold text-[#222222]">{activeColorName}</span>
                                    </p>
                                    <div className="flex items-center gap-3 flex-wrap">
                                        {itemsToDisplay.map((v) => {
                                            const isSelected =
                                                (selectedVariant?.id && selectedVariant.id === v.id) ||
                                                (activeColorName &&
                                                    v.color &&
                                                    String(activeColorName).trim().toLowerCase() ===
                                                        String(v.color).trim().toLowerCase());
                                            const cssColor = getColorCss(v.color);

                                            return (
                                                <button
                                                    key={v.id || v.color}
                                                    type="button"
                                                    onClick={() => handleSelectVariant(v)}
                                                    title={v.color}
                                                    aria-label={`Color ${v.color}`}
                                                    className={`w-7 h-7 rounded-full p-0.5 transition-all duration-150 flex items-center justify-center cursor-pointer ${
                                                        isSelected
                                                            ? "ring-2 ring-[#222222] ring-offset-2 scale-105 shadow-xs"
                                                            : "ring-1 ring-neutral-300 hover:ring-neutral-500 hover:scale-105"
                                                    }`}
                                                >
                                                    <span
                                                        className="w-full h-full rounded-full border border-neutral-300 block shadow-2xs"
                                                        style={{ backgroundColor: cssColor }}
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Selector de Cantidad */}
                        <div className="space-y-2 pt-1">
                            <label className="text-xs sm:text-sm font-semibold text-[#222222] block">
                                Seleccione la cantidad
                            </label>
                            <div className="inline-flex items-center justify-between bg-neutral-100 rounded-full px-4 py-2.5 w-32 select-none">
                                <button
                                    type="button"
                                    disabled={quantity <= 1}
                                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                                    aria-label="Disminuir cantidad"
                                    className="text-neutral-700 hover:text-[#222222] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                                <span className="text-sm font-semibold text-[#222222] px-2 font-['Epilogue',sans-serif]">
                                    {quantity}
                                </span>
                                <button
                                    type="button"
                                    disabled={!currentProduct?.stock_unlimited && quantity >= (currentProduct?.stock || 99)}
                                    onClick={() => setQuantity((prev) => prev + 1)}
                                    aria-label="Aumentar cantidad"
                                    className="text-neutral-700 hover:text-[#222222] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                            </div>
                        </div>

                        {/* Precios */}
                        <div className="flex items-center gap-3 pt-2 font-['Epilogue',sans-serif]">
                            <span className="text-2xl sm:text-3xl font-bold text-[#222222] tracking-tight leading-none">
                                {CurrencySymbol()} {formatPrice(currentProduct?.final_price || currentProduct?.price)}
                            </span>
                            {hasDiscount && (
                                <span className="text-2xl sm:text-3xl text-neutral-400 line-through font-semibold leading-none">
                                    {CurrencySymbol()} {formatPrice(currentProduct?.price)}
                                </span>
                            )}
                        </div>

                        {/* Botones de Acción (Comprar ahora & Añadir al carrito) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <button
                                type="button"
                                onClick={handleBuyNow}
                                className="w-full py-3.5 px-6 rounded-lg border border-[#222222] text-[#222222] bg-white hover:bg-[#222222] hover:text-white font-semibold text-sm transition-all duration-200 text-center active:scale-[0.99] cursor-pointer"
                            >
                                Comprar ahora
                            </button>

                            <button
                                type="button"
                                onClick={(e) => handleAddToCart(e, currentProduct, quantity)}
                                className="w-full py-3.5 px-6 rounded-lg bg-[#222222] hover:bg-neutral-800 text-white font-semibold text-sm transition-all duration-200 text-center shadow-xs active:scale-[0.99] cursor-pointer"
                            >
                                Añadir al carrito
                            </button>
                        </div>

                        {/* ============================================================ */}
                        {/* SECCIÓN CROSS-SELL: SUBCATEGORÍA O CATEGORÍA                 */}
                        {/* ============================================================ */}
                        {accessoriesList.length > 0 && (
                            <section className="bg-[#F8F8F7]   rounded-xl p-5 sm:py-6 sm:px-4 mt-8">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-base sm:text-xl font-semibold tracking-normal text-[#222222]">
                                        {crossSellTitle}
                                    </h3>
                                </div>

                                {/* Carrusel de Productos Relacionados */}
                                <div className="relative">
                                    <Swiper
                                        modules={[Navigation, Pagination]}
                                        spaceBetween={16}
                                        slidesPerView={1.15}
                                        breakpoints={{
                                            480: { slidesPerView: Math.min(accessoriesList.length, 1.4) },
                                            640: { slidesPerView: Math.min(accessoriesList.length, 2) },
                                        }}
                                        onSwiper={(swiper) => {
                                            accessoriesSwiperRef.current = swiper;
                                        }}
                                        onSlideChange={(swiper) => {
                                            setActiveAccessoryIndex(swiper.realIndex);
                                        }}
                                        className="!pb-3"
                                    >
                                        {accessoriesList.map((acc, idx) => (
                                            <SwiperSlide key={acc.id || idx} className="!h-auto flex">
                                                <div className="w-full flex-1 h-full">
                                                    <CardProductCrossSellLarBis
                                                        product={acc}
                                                        cart={cart}
                                                        setCart={setCart}
                                                    />
                                                </div>
                                            </SwiperSlide>
                                        ))}
                                    </Swiper>

                                    {/* Controles Inferiores del Carrusel: Dots al centro y Flechas a la derecha */}
                                    {accessoriesList.length > 1 && (
                                        <div className="relative flex items-center justify-between pt-3 border-t border-neutral-200/70 mt-2 min-h-[40px]">
                                            {/* Indicadores de Páginas (Dots centrados) */}
                                            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 pointer-events-none">
                                                {[...Array(Math.min(4, accessoriesList.length))].map((_, dotIdx) => (
                                                    <span
                                                        key={dotIdx}
                                                        className={`h-2 rounded-full transition-all duration-200 ${activeAccessoryIndex === dotIdx
                                                            ? "w-4 bg-[#222222]"
                                                            : "w-2 bg-neutral-300"
                                                            }`}
                                                    />
                                                ))}
                                            </div>

                                            {/* Flechas de Navegación Circular (a la derecha) */}
                                            <div className="flex items-center gap-2 ml-auto z-20">
                                                <button
                                                    type="button"
                                                    onClick={() => accessoriesSwiperRef.current?.slidePrev()}
                                                    aria-label="Accesorio anterior"
                                                    className="w-8 h-8 rounded-full border border-neutral-300 bg-white hover:bg-[#222222] hover:text-white hover:border-[#222222] transition-colors flex items-center justify-center text-neutral-700 cursor-pointer shadow-2xs"
                                                >
                                                    <ArrowLeft className="w-3.5 h-3.5 stroke-[2]" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => accessoriesSwiperRef.current?.slideNext()}
                                                    aria-label="Siguiente accesorio"
                                                    className="w-8 h-8 rounded-full border border-neutral-300 bg-white hover:bg-[#222222] hover:text-white hover:border-[#222222] transition-colors flex items-center justify-center text-neutral-700 cursor-pointer shadow-2xs"
                                                >
                                                    <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* ============================================================ */}
                        {/* SECCIÓN ACORDEONES: DETALLES, ENVÍOS Y FICHA TÉCNICA         */}
                        {/* ============================================================ */}
                        <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200 mt-8">
                            {/* 1. Características del Producto */}
                            <div className="py-4">
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion("features")}
                                    className="w-full flex items-center justify-between text-left group cursor-pointer"
                                >
                                    <span className="text-sm sm:text-base font-bold text-[#222222] group-hover:text-[#222222]">
                                        Características del producto
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.features ? "rotate-180 text-[#222222]" : ""
                                            }`}
                                    />
                                </button>

                                <AnimatePresence initial={false}>
                                    {accordionOpen.features && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <ol className="pt-3 pb-1 space-y-0 sm:space-y-0 list-none">
                                                {displaySpecifications.map((spec, sIdx) => {
                                                    const title = typeof spec === "object" ? (spec.title || spec.name) : null;
                                                    const description = typeof spec === "object" ? (spec.description || spec.value) : spec;
                                                    const fullText = `${title ? `${title}: ` : ""}${description || ""}`;

                                                    return (
                                                        <li
                                                            key={sIdx}
                                                            className="flex items-start sm:items-center gap-2 text-xs sm:text-sm py-0.5 leading-snug min-w-0"
                                                        >
                                                            <span className="font-bold text-[#222222] shrink-0 min-w-[18px] select-none">
                                                                {sIdx + 1}.
                                                            </span>
                                                            <div
                                                                className="text-neutral-700 flex-1 truncate min-w-0"
                                                                title={fullText}
                                                            >
                                                                {title && (
                                                                    <span className="font-semibold text-[#222222] mr-1.5">
                                                                        {title}{description ? ":" : ""}
                                                                    </span>
                                                                )}
                                                                {description && (
                                                                    <span className="text-neutral-600 font-normal">
                                                                        {description}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ol>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 2. Envíos y Devoluciones */}
                            <div className="py-4">
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion("shipping")}
                                    className="w-full flex items-center justify-between text-left group cursor-pointer"
                                >
                                    <span className="text-sm sm:text-base font-bold text-[#222222] group-hover:text-[#222222]">
                                        Envíos y devoluciones
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.shipping ? "rotate-180 text-[#222222]" : ""
                                            }`}
                                    />
                                </button>

                                <AnimatePresence initial={false}>
                                    {accordionOpen.shipping && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-4 pb-2 space-y-3 text-xs sm:text-sm text-neutral-600 leading-relaxed font-normal">
                                                <div className="flex items-start gap-3">
                                                    <Truck className="w-4 h-4 text-[#222222] shrink-0 mt-0.5" />
                                                    <p>{deliveryPolicy}</p>
                                                </div>
                                                <div className="flex items-start gap-3 pt-1">
                                                    <RotateCcw className="w-4 h-4 text-[#222222] shrink-0 mt-0.5" />
                                                    <p>
                                                        Cambios y devoluciones dentro de los 7 días calendario posteriores a la entrega con su empaque original sin abrir.
                                                    </p>
                                                </div>
                                                <div className="flex items-start gap-3 pt-1">
                                                    <ShieldCheck className="w-4 h-4 text-[#222222] shrink-0 mt-0.5" />
                                                    <p>
                                                        Garantía oficial de 12 meses ante cualquier defecto de fabricación.
                                                    </p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 3. Descargar Ficha Técnica */}
                            <div className="py-4">
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion("specs")}
                                    className="w-full flex items-center justify-between text-left group cursor-pointer"
                                >
                                    <span className="text-sm sm:text-base font-bold text-[#222222] group-hover:text-[#222222]">
                                        Descargar ficha técnica
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.specs ? "rotate-180 text-[#222222]" : ""
                                            }`}
                                    />
                                </button>

                                <AnimatePresence initial={false}>
                                    {accordionOpen.specs && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-4 pb-2 space-y-2">
                                                {pdfFiles.length > 0 ? (
                                                    pdfFiles.map((pdf, idx) => (
                                                        <a
                                                            key={idx}
                                                            href={`/storage/images/item/${pdf.url || pdf}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors text-xs sm:text-sm font-semibold text-[#222222]"
                                                        >
                                                            <div className="flex items-center gap-2.5">
                                                                <FileText className="w-4 h-4 text-red-500 shrink-0" />
                                                                <span className="truncate">
                                                                    {pdf.name || (typeof pdf === "string" ? pdf.split("/").pop() : `Ficha_Tecnica_${idx + 1}.pdf`)}
                                                                </span>
                                                            </div>
                                                            <Download className="w-4 h-4 text-neutral-500 shrink-0 ml-2" />
                                                        </a>
                                                    ))
                                                ) : (
                                                    <a
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            Swal.fire({
                                                                title: "Ficha Técnica",
                                                                text: "Descarga iniciada para el manual y especificaciones técnicas oficiales.",
                                                                icon: "info",
                                                                timer: 2000,
                                                                confirmButtonColor: "#222222",
                                                                showConfirmButton: false,
                                                            });
                                                        }}
                                                        className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors text-xs sm:text-sm font-semibold text-[#222222]"
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <FileText className="w-4 h-4 text-red-500 shrink-0" />
                                                            <span>Ficha_Tecnica_Winix_T500.pdf (2.4 MB)</span>
                                                        </div>
                                                        <Download className="w-4 h-4 text-neutral-500 shrink-0 ml-2" />
                                                    </a>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                    
                </article>
            </div>

            {/* Modal de Carrito */}
            <CartModalRainstar
                modalOpen={modalOpen}
                setModalOpen={setModalOpen}
                item={currentProduct}
                cart={cart}
                setCart={setCart}
            />
        </main>
    );
};

export default ProductDetailLarbis;
