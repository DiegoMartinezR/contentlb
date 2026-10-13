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
const ProductDetailLarbis = ({
    item = {},
    data = {},
    setCart,
    cart = [],
    generals = [],
    favorites = [],
    setFavorites,
}) => {
    const itemsRest = new ItemsRest();

    // Estados de variantes y producto activo
    const [selectedVariant, setSelectedVariant] = useState(item);
    const [variantsForSelectedGroup, setVariantsForSelectedGroup] = useState([]);
    const [selectedAttributes, setSelectedAttributes] = useState({});
    const [selectedColor, setSelectedColor] = useState("Blanco");

    // Estados de UI y navegación de imágenes
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [activeImage, setActiveImage] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [isFavorite, setIsFavorite] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [relationsItems, setRelationsItems] = useState([]);

    // Estados de acordeones
    const [accordionOpen, setAccordionOpen] = useState({
        features: true,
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

    const currentProduct = selectedVariant
        ? {
            ...selectedVariant,
            brand: selectedVariant.brand || item?.brand,
            category: selectedVariant.category || item?.category,
        }
        : item;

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
            const hasSubcat = Boolean(prod?.subcategory_id || prod?.subcategory?.id);
            const request = {
                id: prod?.id,
                related_filter: data?.related_filter || (hasSubcat ? "subcategory" : "category"),
                related_limit: data?.related_limit || 6,
            };
            const response = await itemsRest.productsRelations(request);
            if (!response) return;
            setRelationsItems(Object.values(response));
        } catch (error) {
            // Manejo silencioso
        }
    };

    useEffect(() => {
        if (item?.id) {
            productosRelacionados(item);
            setSelectedVariant(item);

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
                    })
                    .catch(() => {
                        setVariantsForSelectedGroup([item]);
                    });
            } else {
                setVariantsForSelectedGroup([item]);
            }
        }
    }, [item]);

    // Galería de imágenes (100% dinámica: solo imágenes reales del producto)
    const rawImages = [
        currentProduct?.image || item?.image,
        ...(Array.isArray(currentProduct?.images)
            ? currentProduct.images
            : Object.values(currentProduct?.images || {})),
        ...(Array.isArray(item?.images)
            ? item.images
            : Object.values(item?.images || {})),
    ]
        .map((img) => img?.url || img)
        .filter((url, idx, self) => url && typeof url === "string" && self.indexOf(url) === idx);

    // Mantiene solo las imágenes que realmente existan (si solo hay 1, se muestra solo 1 miniatura)
    const displayImages = rawImages.length > 0
        ? rawImages
        : (currentProduct?.image || item?.image ? [currentProduct?.image || item?.image] : ["/api/cover/thumbnail/null"]);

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
                    confirmButtonColor: "#171717",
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

    // Accesorios estáticos de alta fidelidad si no hay relacionados de BD
    const fallbackAccessories = [
        {
            id: 10318,
            name: "Purificador de aire Winix T500 Wifi",
            sku: "10318",
            rating: 4.9,
            reviews_count: 48,
            final_price: 179.99,
            price: 229.99,
            badge: "Últimas unidades",
            image: currentProduct?.image || null,
        },
        {
            id: 10319,
            name: "Filtro Todo-en-Uno T500 HEPA & Carbón",
            sku: "10319",
            rating: 4.9,
            reviews_count: 56,
            final_price: 179.99,
            price: 229.99,
            badge: "Últimas unidades",
            image: currentProduct?.image || null,
        },
        {
            id: 10320,
            name: "Pre-filtro lavable antimicrobiano T500",
            sku: "10320",
            rating: 4.8,
            reviews_count: 24,
            final_price: 59.99,
            price: 89.99,
            badge: "Últimas unidades",
            image: currentProduct?.image || null,
        },
    ];

    const accessoriesList = relationsItems.length > 0 ? relationsItems : fallbackAccessories;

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
            className="bg-white min-h-screen text-neutral-900 pt-28 sm:pt-32 md:pt-36 lg:pt-40 pb-16 lg:pb-20  font-['Epilogue',sans-serif] antialiased"
        >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Breadcrumbs Navigation */}
                <nav className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium text-neutral-400 mb-6 sm:mb-8 flex-wrap" aria-label="Breadcrumb">
                    <a href="/" className="hover:text-neutral-900 transition-colors">
                        Inicio
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    <a href="/tienda" className="hover:text-neutral-900 transition-colors">
                        Tienda
                    </a>
                    {currentProduct?.category?.name && (
                        <>
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                            <a
                                href={`/tienda?category=${currentProduct.category.slug || currentProduct.category.id}`}
                                className="hover:text-neutral-900 transition-colors"
                            >
                                {currentProduct.category.name}
                            </a>
                        </>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    <span className="text-neutral-900 font-semibold truncate max-w-[200px] sm:max-w-xs md:max-w-md">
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
                    <div className="lg:col-span-6 xl:col-span-7 lg:sticky lg:top-32 xl:top-36 z-10 transition-all">
                        <div className="flex flex-col-reverse md:flex-row gap-3 sm:gap-4 items-start w-full">
                            {/* Tira Vertical de Miniaturas (Dinámica: se limita a 6 visibles y luego scrolleable) */}
                            <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto w-full md:w-20 lg:w-[84px] shrink-0 md:max-h-[530px] scrollbar-thin scrollbar-thumb-neutral-300 py-1">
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
                                            className={`w-16 h-16 md:w-full aspect-square rounded-lg p-1.5 bg-white shrink-0 transition-all duration-200 cursor-pointer flex items-center justify-center relative overflow-hidden group ${isActive
                                                ? "border-2 border-neutral-900 shadow-xs"
                                                : "border border-neutral-200 hover:border-neutral-400 opacity-80 hover:opacity-100"
                                                }`}
                                        >
                                            <img
                                                src={imgUrl}
                                                alt={`Miniatura ${idx + 1}`}
                                                className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                                                onError={(e) => {
                                                    e.target.src = "/api/cover/thumbnail/null";
                                                }}
                                            />
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Contenedor de Imagen Principal (Alto de pantalla menos header larbis fixed) */}
                            <div className="relative flex-1 w-full bg-white border border-neutral-200/90 rounded-2xl flex items-center justify-center p-6 sm:p-8 md:p-10 lg:p-12 overflow-hidden group h-[55vh] sm:h-[65vh] lg:h-[calc(100vh-140px)] min-h-[460px]">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeImageIndex}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.02 }}
                                        transition={{ duration: 0.25, ease: "easeOut" }}
                                        className="w-full h-full flex items-center justify-center"
                                    >
                                        <img
                                            src={getImageUrl(currentMainImage)}
                                            alt={currentProduct?.name || item?.name || "Purificador de Aire"}
                                            itemProp="image"
                                            className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 select-none"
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
                                        className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 border border-neutral-300 shadow-sm flex items-center justify-center text-neutral-700 hover:text-black hover:border-black hover:scale-105 active:scale-95 transition-all duration-200 z-20 cursor-pointer"
                                    >
                                        <ArrowRight className="w-5 h-5 stroke-[1.75]" />
                                    </button>
                                )}

                                {/* Botón Compartir sutil */}
                                <button
                                    type="button"
                                    onClick={handleShare}
                                    aria-label="Compartir producto"
                                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 flex items-center justify-center transition-colors"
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
                    <div className="lg:col-span-6 xl:col-span-5 space-y-5 lg:space-y-6">
                        {/* Título del Producto */}
                        <div>
                            <h1
                                itemProp="name"
                                className="text-2xl sm:text-3xl lg:text-[32px] font-semibold text-neutral-900 tracking-tight leading-snug font-['Epilogue',sans-serif]"
                            >
                                {currentProduct?.name || item?.name || "Purificador de Aire Winix T500 con Plasmawave"}
                            </h1>

                            {/* SKU */}
                            <p className="text-xs text-neutral-400 font-medium tracking-wide uppercase mt-1.5 font-['Epilogue',sans-serif]">
                                SKU: {currentProduct?.sku || item?.sku || "100318"}
                            </p>
                        </div>

                        {/* Fila de Valoración, Reseña y Wishlist */}
                        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {/* Estrellas Doradas */}
                                <div className="flex items-center text-amber-400">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className="w-4 h-4 fill-amber-400 text-amber-400"
                                        />
                                    ))}
                                </div>
                                <span className="text-xs font-semibold text-neutral-700 ml-1">
                                    4.3 (138)
                                </span>
                                <span className="text-neutral-300 mx-1">·</span>
                                <button
                                    type="button"
                                    className="text-xs text-neutral-700 hover:text-black font-medium transition-colors hover:underline"
                                    onClick={() => {
                                        Swal.fire({
                                            title: "Escribir una reseña",
                                            text: "Comparte tu experiencia con este producto para ayudar a otros clientes.",
                                            input: "textarea",
                                            inputPlaceholder: "Escribe tu opinión aquí...",
                                            showCancelButton: true,
                                            confirmButtonText: "Publicar reseña",
                                            cancelButtonText: "Cancelar",
                                            confirmButtonColor: "#171717",
                                        });
                                    }}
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
                                className="mt-1 text-xs font-semibold text-neutral-900 underline hover:text-neutral-600 transition-colors cursor-pointer inline-block"
                            >
                                {isDescriptionExpanded ? "Leer menos" : "Leer más"}
                            </button>
                        </div>

                        {/* Selector de Color */}
                        <div className="space-y-2.5 pt-1">
                            <p className="text-sm text-neutral-900 font-normal">
                                Color: <span className="font-semibold text-neutral-900">{selectedColor}</span>
                            </p>
                            <div className="flex items-center gap-3">
                                {/* Swatch Blanco */}
                                <button
                                    type="button"
                                    onClick={() => setSelectedColor("Blanco")}
                                    aria-label="Color Blanco"
                                    className={`w-7 h-7 rounded-full p-0.5 transition-all duration-150 flex items-center justify-center ${selectedColor === "Blanco"
                                        ? "ring-2 ring-neutral-900 ring-offset-2"
                                        : "ring-1 ring-neutral-300 hover:ring-neutral-500"
                                        }`}
                                >
                                    <span className="w-full h-full rounded-full bg-white border border-neutral-300 block" />
                                </button>

                                {/* Swatch Gris Claro */}
                                <button
                                    type="button"
                                    onClick={() => setSelectedColor("Gris")}
                                    aria-label="Color Gris"
                                    className={`w-7 h-7 rounded-full p-0.5 transition-all duration-150 flex items-center justify-center ${selectedColor === "Gris"
                                        ? "ring-2 ring-neutral-900 ring-offset-2"
                                        : "ring-1 ring-neutral-300 hover:ring-neutral-500"
                                        }`}
                                >
                                    <span className="w-full h-full rounded-full bg-[#D1D5DB] block" />
                                </button>
                            </div>
                        </div>

                        {/* Selector de Cantidad */}
                        <div className="space-y-2 pt-1">
                            <label className="text-xs sm:text-sm font-semibold text-neutral-900 block">
                                Seleccione la cantidad
                            </label>
                            <div className="inline-flex items-center justify-between bg-neutral-100 rounded-full px-4 py-1.5 w-32 select-none">
                                <button
                                    type="button"
                                    disabled={quantity <= 1}
                                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                                    aria-label="Disminuir cantidad"
                                    className="text-neutral-700 hover:text-black disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                                <span className="text-sm font-semibold text-neutral-900 px-2 font-['Epilogue',sans-serif]">
                                    {quantity}
                                </span>
                                <button
                                    type="button"
                                    disabled={!currentProduct?.stock_unlimited && quantity >= (currentProduct?.stock || 99)}
                                    onClick={() => setQuantity((prev) => prev + 1)}
                                    aria-label="Aumentar cantidad"
                                    className="text-neutral-700 hover:text-black disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                            </div>
                        </div>

                        {/* Precios */}
                        <div className="flex items-center gap-3 pt-2 font-['Epilogue',sans-serif]">
                            <span className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight leading-none">
                                {CurrencySymbol()} {currentProduct?.final_price || currentProduct?.price || 999}
                            </span>
                            <span className="text-lg sm:text-xl text-neutral-400 line-through font-semibold leading-none">
                                {CurrencySymbol()} {currentProduct?.price_discount || currentProduct?.old_price || 1199}
                            </span>
                        </div>

                        {/* Botones de Acción (Comprar ahora & Añadir al carrito) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <button
                                type="button"
                                onClick={handleBuyNow}
                                className="w-full py-3.5 px-6 rounded-lg border border-neutral-900 text-neutral-900 bg-white hover:bg-neutral-900 hover:text-white font-semibold text-sm transition-all duration-200 text-center active:scale-[0.99] cursor-pointer"
                            >
                                Comprar ahora
                            </button>

                            <button
                                type="button"
                                onClick={(e) => handleAddToCart(e, currentProduct, quantity)}
                                className="w-full py-3.5 px-6 rounded-lg bg-[#1F1F1F] hover:bg-black text-white font-semibold text-sm transition-all duration-200 text-center shadow-xs active:scale-[0.99] cursor-pointer"
                            >
                                Añadir al carrito
                            </button>
                        </div>

                        {/* ============================================================ */}
                        {/* SECCIÓN CROSS-SELL: SUBCATEGORÍA O CATEGORÍA                 */}
                        {/* ============================================================ */}
                        <section className="bg-[#F8F8F7] border border-neutral-200/80 rounded-2xl p-5 sm:p-6 mt-8">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
                                    {crossSellTitle}
                                </h3>
                            </div>

                            {/* Carrusel / Grilla de Accesorios */}
                            <div className="relative">
                                <Swiper
                                    modules={[Navigation, Pagination]}
                                    spaceBetween={16}
                                    slidesPerView={1.15}
                                    breakpoints={{
                                        480: { slidesPerView: 1.5 },
                                        640: { slidesPerView: 2 },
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
                                        <SwiperSlide key={acc.id || idx}>
                                            <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-neutral-200/90 shadow-2xs flex flex-col justify-between h-full group hover:shadow-md transition-shadow">
                                                {/* Encabezado: Badge & Wishlist */}
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="bg-[#FDE2E2] text-[#E02424] text-[10px] font-semibold px-2 py-0.5 rounded-full tracking-wide">
                                                        {acc.badge || "Últimas unidades"}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label="Guardar accesorio"
                                                        className="text-neutral-400 hover:text-rose-500 transition-colors p-0.5"
                                                    >
                                                        <Heart className="w-3.5 h-3.5 stroke-[2]" />
                                                    </button>
                                                </div>

                                                {/* Imagen del Accesorio */}
                                                <div className="w-full aspect-square flex items-center justify-center p-3 overflow-hidden">
                                                    <img
                                                        src={getImageUrl(acc.image || currentMainImage)}
                                                        alt={acc.name}
                                                        className="max-h-full max-w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                                                        onError={(e) => {
                                                            e.target.src = "/api/cover/thumbnail/null";
                                                        }}
                                                    />
                                                </div>

                                                {/* Datos del Accesorio */}
                                                <div className="mt-2 space-y-1">
                                                    <h4 className="text-xs font-semibold text-neutral-900 line-clamp-2 leading-snug">
                                                        {acc.name}
                                                    </h4>
                                                    <p className="text-[10px] text-neutral-400 font-medium">
                                                        SKU: {acc.sku || "10318"}
                                                    </p>

                                                    {/* Rating */}
                                                    <div className="flex items-center gap-1 text-[11px] text-neutral-700 pt-0.5">
                                                        <div className="flex items-center text-amber-400">
                                                            {[...Array(5)].map((_, i) => (
                                                                <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                                                            ))}
                                                        </div>
                                                        <span className="font-semibold">{acc.rating || "4.9"}</span>
                                                        <span className="text-neutral-400">({acc.reviews_count || "48"})</span>
                                                        <ChevronDown className="w-3 h-3 text-neutral-400" />
                                                    </div>

                                                    {/* Precio Accesorio */}
                                                    <div className="flex items-center gap-2 pt-1">
                                                        <span className="text-sm font-bold text-neutral-900 leading-none">
                                                            ${acc.final_price || "179.99"}
                                                        </span>
                                                        <span className="text-xs text-neutral-400 line-through font-semibold leading-none">
                                                            ${acc.price || "229.99"}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Botón Añadir Accesorio */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleAddToCart(e, acc, 1)}
                                                    className="w-full mt-3 py-2 px-3 rounded-lg border border-neutral-300 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white text-neutral-900 text-xs font-semibold transition-all duration-200 text-center cursor-pointer"
                                                >
                                                    Añadir al carrito
                                                </button>
                                            </div>
                                        </SwiperSlide>
                                    ))}
                                </Swiper>

                                {/* Controles Inferiores del Carrusel: Dots al centro y Flechas a la derecha */}
                                <div className="relative flex items-center justify-between pt-3 border-t border-neutral-200/70 mt-2 min-h-[40px]">
                                    {/* Indicadores de Páginas (Dots centrados) */}
                                    <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 pointer-events-none">
                                        {[...Array(Math.max(2, accessoriesList.length))].slice(0, 4).map((_, dotIdx) => (
                                            <span
                                                key={dotIdx}
                                                className={`h-2 rounded-full transition-all duration-200 ${activeAccessoryIndex === dotIdx
                                                    ? "w-4 bg-neutral-900"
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
                                            className="w-8 h-8 rounded-full border border-neutral-300 bg-white hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors flex items-center justify-center text-neutral-700 cursor-pointer shadow-2xs"
                                        >
                                            <ArrowLeft className="w-3.5 h-3.5 stroke-[2]" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => accessoriesSwiperRef.current?.slideNext()}
                                            aria-label="Siguiente accesorio"
                                            className="w-8 h-8 rounded-full border border-neutral-300 bg-white hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors flex items-center justify-center text-neutral-700 cursor-pointer shadow-2xs"
                                        >
                                            <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>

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
                                    <span className="text-sm sm:text-base font-bold text-neutral-900 group-hover:text-black">
                                        Características del producto
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.features ? "rotate-180 text-black" : ""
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
                                            <div className="pt-4 pb-2 space-y-3">
                                                <div className="grid grid-cols-1 gap-2.5">
                                                    {displaySpecifications.map((spec, sIdx) => (
                                                        <div
                                                            key={sIdx}
                                                            className="flex flex-col sm:flex-row sm:items-start text-xs sm:text-sm py-1.5 border-b border-neutral-100 last:border-0"
                                                        >
                                                            <span className="font-semibold text-neutral-900 sm:w-1/3 shrink-0">
                                                                {spec.title || spec.name}:
                                                            </span>
                                                            <span className="text-neutral-600 sm:w-2/3 mt-0.5 sm:mt-0 font-normal">
                                                                {spec.description || spec.value || "-"}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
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
                                    <span className="text-sm sm:text-base font-bold text-neutral-900 group-hover:text-black">
                                        Envíos y devoluciones
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.shipping ? "rotate-180 text-black" : ""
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
                                                    <Truck className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                                                    <p>{deliveryPolicy}</p>
                                                </div>
                                                <div className="flex items-start gap-3 pt-1">
                                                    <RotateCcw className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                                                    <p>
                                                        Cambios y devoluciones dentro de los 7 días calendario posteriores a la entrega con su empaque original sin abrir.
                                                    </p>
                                                </div>
                                                <div className="flex items-start gap-3 pt-1">
                                                    <ShieldCheck className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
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
                                    <span className="text-sm sm:text-base font-bold text-neutral-900 group-hover:text-black">
                                        Descargar ficha técnica
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-neutral-500 transition-transform duration-300 ${accordionOpen.specs ? "rotate-180 text-black" : ""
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
                                                            className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors text-xs sm:text-sm font-semibold text-neutral-900"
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
                                                                showConfirmButton: false,
                                                            });
                                                        }}
                                                        className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors text-xs sm:text-sm font-semibold text-neutral-900"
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
