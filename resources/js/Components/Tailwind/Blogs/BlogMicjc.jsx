import React, { useState, useEffect, useRef } from "react";
import { ArrowUpRight, ChevronDown, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import TextWithHighlight from "../../../Utils/TextWithHighlight";
import { Loading } from "../Components/Resources/Loading";
import { NoResults } from "../Components/Resources/NoResult";
import SelectForm from "../Filters/Components/SelectForm";

const BlogMicjc = ({
    data,
    postsLatest = [],
    filterProps = {},
}) => {
    // Extraer propiedades pasadas desde Blog.jsx
    const {
        categories = [],
        activeCategory = "all",
        setActiveCategory = () => { },
        sortOption = "newest",
        setSortOption = () => { },
        currentPage = 1,
        setCurrentPage = () => { },
        filteredPosts = [],
        listLoading = false,
        totalPosts = 0,
        gridPostsPerPage = 6
    } = filterProps;

    const sortOptions = [
        { value: "newest", label: "Más Recientes" },
        { value: "oldest", label: "Más Antiguos" },
        { value: "title-asc", label: "Título A-Z" },
        { value: "title-desc", label: "Título Z-A" },
    ];

    // Helper para formatear fecha como en la referencia ("10 Ago" o "10 Agos")
    const formatShortDate = (dateString, includePluralS = false) => {
        if (!dateString) return includePluralS ? "10 Agos" : "10 Ago";
        try {
            const date = new Date(
                dateString.includes("T") ? dateString : `${dateString}T00:00:00`
            );
            if (isNaN(date.getTime())) return dateString;
            const day = date.getDate();
            const monthNames = [
                "Ene", "Feb", "Mar", "Abr", "May", "Jun",
                "Jul", includePluralS ? "Agos" : "Ago", "Set", "Oct", "Nov", "Dic"
            ];
            const month = monthNames[date.getMonth()] || "Ago";
            return `${day} ${month}`;
        } catch (e) {
            return dateString;
        }
    };

    // Helper para formatear fecha completa (para el grid inferior)
    const formatFullDate = (dateString) => {
        if (!dateString) return "";
        try {
            const date = new Date(
                dateString.includes("T") ? dateString : `${dateString}T00:00:00`
            );
            return isNaN(date.getTime())
                ? dateString
                : date.toLocaleDateString("es-ES", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                });
        } catch (e) {
            return dateString;
        }
    };

    // Helper para extraer texto limpio de HTML
    const extractText = (html, maxLength = 120) => {
        if (!html) return "";
        const text = String(html).replace(/<[^>]+>/g, "").trim();
        return text.length > maxLength
            ? text.substring(0, maxLength) + "..."
            : text;
    };

    // Helper para calcular tiempo estimado de lectura
    const calculateReadTime = (content, fallback = "6 min") => {
        if (!content) return fallback;
        if (typeof content === "string" && content.includes("min")) {
            const match = content.match(/\d+\s*min/);
            if (match) return match[0];
        }
        const wordsPerMinute = 200;
        const text = String(content).replace(/<[^>]+>/g, "").trim();
        const wordCount = text.split(/\s+/).filter(Boolean).length;
        if (wordCount === 0) return fallback;
        const readTime = Math.max(1, Math.ceil(wordCount / wordsPerMinute));
        return `${readTime} min`;
    };

    // Helper para resolver la URL de imagen de los posts
    const getPostImageUrl = (post, fallback = "/assets/img/backgrounds/sliders/larbis_hero_bedroom.jpg") => {
        if (!post?.image) return fallback;
        if (post.image.startsWith("http") || post.image.startsWith("/") || post.image.startsWith("data:")) {
            return post.image;
        }
        return `/storage/images/post/${post.image}`;
    };

    // Helper para convertir hex a rgba con opacidad
    const hexToRgba = (hex, opacity = 1) => {
        if (!hex) return `rgba(164, 125, 68, ${opacity})`;
        let c = String(hex).replace("#", "").trim();
        if (c.length === 3) {
            c = c.split("").map((x) => x + x).join("");
        }
        const num = parseInt(c, 16);
        if (isNaN(num)) return `rgba(164, 125, 68, ${opacity})`;
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    };

    // Helper para generar el color de fondo del badge a partir del color de la categoría (sin degradado)
    const getCategoryBadgeBg = (color) => {
        return hexToRgba(color, 0.16);
    };

    // Posts de respaldo para asegurar siempre alta fidelidad idéntica al diseño si faltan posts en la DB
    const fallbackPosts = [
        {
            id: "featured-1",
            slug: "como-elegir-el-calefactor-ideal-para-tu-ambiente",
            title: "Cómo elegir el calefactor ideal para tu ambiente",
            image: "/assets/img/backgrounds/sliders/larbis_hero_bedroom.jpg",
            category: { name: "Categoría" },
            created_at: "2026-08-10T12:00:00",
            description: "10 min",
        },
        {
            id: "latest-1",
            slug: "beneficios-de-la-calefaccion-infrarroja-para-tu-hogar",
            title: "Beneficios de la calefacción infrarroja para tu hogar",
            image: "/assets/img/backgrounds/resources/image1.png",
            created_at: "2026-08-10T12:00:00",
            description: "6 min",
        },
        {
            id: "latest-2",
            slug: "como-elegir-el-purificador-de-aire-segun-el-tamano-del-ambiente",
            title: "Cómo elegir el purificador de aire según el tamaño del ambiente",
            image: "/assets/img/backgrounds/resources/image2.png",
            created_at: "2026-08-10T12:00:00",
            description: "6 min",
        },
        {
            id: "latest-3",
            slug: "guia-rapida-humedad-ideal-para-tu-casa",
            title: "Guía rápida: humedad ideal para tu casa",
            image: "/assets/img/backgrounds/resources/image3.png",
            created_at: "2026-08-10T12:00:00",
            description: "6 min",
        },
        {
            id: "latest-4",
            slug: "smart-home-primeros-pasos-para-automatizar-tu-ambiente",
            title: "Smart Home: primeros pasos para automatizar tu ambiente",
            image: "/assets/img/backgrounds/resources/image4.png",
            created_at: "2026-08-10T12:00:00",
            description: "6 min",
        },
    ];

    // Procesar posts destacados y secundarios
    const safePostsLatest = Array.isArray(postsLatest) && postsLatest.length > 0 ? postsLatest : [];
    
    // Post destacado principal (izquierda)
    const featuredPost = safePostsLatest.length > 0 ? safePostsLatest[0] : fallbackPosts[0];

    // Lista de últimos posts (derecha: exactamente 4 posts)
    let rightPosts = [];
    if (safePostsLatest.length > 1) {
        rightPosts = safePostsLatest.slice(1, 5);
    }
    if (rightPosts.length < 4) {
        // Completar con los posts de demostración si la base de datos tiene menos de 5 posts
        const needed = 4 - rightPosts.length;
        const complements = fallbackPosts.slice(1, 1 + needed);
        rightPosts = [...rightPosts, ...complements];
    }

    const gridPosts = filteredPosts;

    // Paginación
    const totalPages = Math.ceil(totalPosts / gridPostsPerPage);
    const startIndex = (currentPage - 1) * gridPostsPerPage + 1;
    const endIndex = Math.min(currentPage * gridPostsPerPage, totalPosts);

    // Variantes de animación
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.08, delayChildren: 0.1 },
        },
    };

    const itemVariants = {
        hidden: { y: 16, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: { duration: 0.45, ease: "easeOut" },
        },
    };

    return (
        <section
            id={data?.element_id || null}
            className={`pt-28 sm:pt-36 md:pt-40 lg:pt-44 pb-14 sm:pb-16 md:pb-20 bg-[#fafafa] min-h-screen text-gray-900 ${data?.class_section || ""}`}
            style={{ fontFamily: "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
        >
            <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                {/* HERO SECTION: Featured + Últimos posts (Replicación exacta con Featured más ancho y columna lateral compacta) */}
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-20 items-stretch"
                >
                    {/* LEFT COLUMN: Featured Big Post (con mayor ancho: 8 columnas de 12) */}
                    <motion.div
                        variants={itemVariants}
                        className="lg:col-span-8 xl:col-span-8 flex flex-col h-full"
                    >
                        <article className="h-full flex flex-col">
                            <a
                                href={`/post/${featuredPost.slug || ""}`}
                                className="group relative flex-1 min-h-[440px] sm:min-h-[480px] md:min-h-[520px] lg:min-h-[550px] rounded-2xl sm:rounded-[24px] overflow-hidden bg-neutral-100 flex flex-col justify-end shadow-xs hover:shadow-md transition-all duration-500 cursor-pointer"
                            >
                                {/* Imagen de fondo a pantalla completa dentro de la tarjeta */}
                                <img
                                    src={getPostImageUrl(featuredPost)}
                                    alt={featuredPost.title || featuredPost.name || "Post Destacado"}
                                    className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700 ease-out z-0"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = "/assets/img/backgrounds/sliders/larbis_hero_bedroom.jpg";
                                    }}
                                />

                                {/* Capa con grado de transparencia uniforme (sin desvanecido) que permite ver la imagen de fondo */}
                                <div className="relative z-10 w-full py-6 sm:py-8 px-6 sm:px-8 md:px-10 bg-white/70 ">
                                    {/* Pill Badge de Categoría con punto negro */}
                                    <div className="mb-2.5 sm:mb-3">
                                        <span className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-2.5 rounded-full bg-white text-gray-900 text-xs sm:text-[13px] font-semibold shadow-xs border border-gray-100/90 tracking-wide select-none">
                                            <span className="w-2.5 h-2.5 rounded-full bg-black shrink-0 inline-block" />
                                            <span>
                                                {featuredPost?.category?.name || "Categoría"}
                                            </span>
                                        </span>
                                    </div>

                                    {/* Título en negrita destacado */}
                                    <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-gray-900 leading-[1.22] tracking-tight group-hover:text-primary transition-colors duration-200">
                                        {featuredPost.title || featuredPost.name || "Cómo elegir el calefactor ideal para tu ambiente"}
                                    </h2>

                                    {/* Metadatos: Fecha • Tiempo de lectura */}
                                    <div className="mt-2.5 sm:mt-3 text-xs sm:text-sm text-gray-600 font-normal flex items-center gap-2">
                                        <span>
                                            {formatShortDate(featuredPost?.created_at || featuredPost?.post_date, true)}
                                        </span>
                                        <span className="text-gray-800">•</span>
                                        <span>
                                            {calculateReadTime(featuredPost?.description || featuredPost?.content, "10 min")} de lectura
                                        </span>
                                    </div>
                                </div>
                            </a>
                        </article>
                    </motion.div>

                    {/* RIGHT COLUMN: Últimos posts (columna más delgada: 4 de 12, con menor espaciado) */}
                    <motion.div
                        variants={itemVariants}
                        className="lg:col-span-4 xl:col-span-4 flex flex-col h-full justify-between"
                    >
                        {/* Cabecera de la sección lateral */}
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mb-3 sm:mb-4">
                            {data?.latest_title || "Últimos posts"}
                        </h3>

                        {/* Contenedor flexible con los 4 posts con espaciado más compacto */}
                        <div className="flex-1 flex flex-col gap-5 lg:gap-8">
                            {rightPosts.map((post, index) => (
                                <motion.div
                                    key={post.id || `latest-${index}`}
                                    variants={itemVariants}
                                    className="w-full"
                                >
                                    <article className="group">
                                        <a
                                            href={`/post/${post.slug || ""}`}
                                            className="flex items-center gap-3 sm:gap-3.5 transition-transform duration-200 cursor-pointer"
                                        >
                                            {/* Imagen miniatura cuadrada optimizada */}
                                            <div className="w-[72px] h-[72px] sm:w-[115px] sm:h-[115px] rounded-xl overflow-hidden shrink-0 bg-neutral-100 shadow-xs relative">
                                                <img
                                                    src={getPostImageUrl(post, `/assets/img/backgrounds/resources/image${(index % 4) + 1}.png`)}
                                                    alt={post.title || post.name || "Último post"}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src = "/assets/img/noimage/no_img.jpg";
                                                    }}
                                                />
                                            </div>

                                            {/* Detalles: Título + Fecha y Tiempo */}
                                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                                                <h4 className="text-base sm:text-xl font-semibold text-gray-900 leading-snug group-hover:text-primary transition-colors duration-200 line-clamp-3">
                                                    {post.title || post.name}
                                                </h4>
                                                <p className="text-[11px] sm:text-xs text-gray-500 font-normal mt-1 flex items-center gap-1.5">
                                                    <span>{formatShortDate(post?.created_at || post?.post_date)}</span>
                                                    <span className="text-gray-400">·</span>
                                                    <span>{calculateReadTime(post?.description || post?.content, "6 min")}</span>
                                                </p>
                                            </div>
                                        </a>
                                    </article>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                </motion.div>

                {/* FILTROS Y GRILLA DE PUBLICACIONES RESTANTES (SI APLICA PARA LA VISTA BLOG) */}
                <div className="mt-16 sm:mt-20 pt-10 sm:pt-12 border-t border-gray-200/70">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                        <div>
                            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                                <TextWithHighlight
                                    text={data?.title_all || "Artículos Recientes"}
                                    color="bg-primary/20"
                                />
                            </h3>
                        </div>

                        {/* Filtros Group */}
                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full md:w-auto">
                            {/* Filtro por Categorías */}
                            <div className="w-full sm:w-56">
                                <SelectForm
                                    options={[
                                        { value: "all", label: "Todas las categorías" },
                                        ...categories.map((c) => ({ value: c.id, label: c.name }))
                                    ]}
                                    value={activeCategory}
                                    placeholder="Categoría"
                                    onChange={(val) => {
                                        setActiveCategory(val);
                                        setCurrentPage(1);
                                    }}
                                    className="bg-white border border-gray-200 hover:border-gray-400 rounded-xl font-medium text-sm text-gray-800 shadow-xs transition-colors"
                                    classNameDropdown="rounded-xl shadow-lg border border-gray-100 bg-white"
                                />
                            </div>

                            {/* Ordenar por */}
                            <div className="w-full sm:w-52">
                                <SelectForm
                                    options={sortOptions}
                                    value={sortOption}
                                    placeholder="Ordenar por"
                                    onChange={(val) => {
                                        setSortOption(val);
                                        setCurrentPage(1);
                                    }}
                                    className="bg-white border border-gray-200 hover:border-gray-400 rounded-xl font-medium text-sm text-gray-800 shadow-xs transition-colors"
                                    classNameDropdown="rounded-xl shadow-lg border border-gray-100 bg-white"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Estado de Carga o Sin Resultados */}
                    {listLoading ? (
                        <div className="flex justify-center py-20">
                            <Loading />
                        </div>
                    ) : gridPosts.length === 0 ? (
                        <div className="py-20 text-center">
                            <NoResults message="No se encontraron publicaciones que coincidan con los filtros seleccionados." />
                        </div>
                    ) : (
                        /* Grilla de Artículos */
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pt-4">
                            {gridPosts.map((post, index) => {
                                const cardBg = post?.category?.background_color || "#F8F3E8";
                                const catColor = post?.category?.text_color || "#A47D44";

                                return (
                                    <motion.div
                                        key={post.id || `grid-${index}`}
                                        variants={itemVariants}
                                        className="h-full"
                                    >
                                        <article className="h-full flex flex-col">
                                            <a
                                                href={`/post/${post.slug || ""}`}
                                                style={{ backgroundColor: cardBg }}
                                                className="group flex flex-col h-full rounded-2xl overflow-hidden border border-gray-100/90 shadow-xs hover:shadow-md transition-all duration-300"
                                            >
                                                {/* Imagen del post */}
                                                <div className="relative aspect-[16/10] overflow-hidden bg-neutral-100">
                                                    <img
                                                        src={getPostImageUrl(post)}
                                                        alt={post.title || post.name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                                        onError={(e) => {
                                                            e.target.onerror = null;
                                                            e.target.src = "/assets/img/noimage/no_img.jpg";
                                                        }}
                                                    />
                                                </div>

                                                {/* Contenido */}
                                                <div className="p-6 flex flex-col flex-1 justify-between">
                                                    <div>
                                                        {/* Badge de categoría sin borde ni degradado, con fondo derivado del color configurado */}
                                                        <div className="mb-3">
                                                            <span
                                                                style={{
                                                                    backgroundColor: getCategoryBadgeBg(catColor),
                                                                    color: catColor,
                                                                }}
                                                                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-full text-sm font-semibold"
                                                            >
                                                                <span
                                                                    style={{ backgroundColor: catColor }}
                                                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                                                />
                                                                <span>{post?.category?.name || "Categoría"}</span>
                                                            </span>
                                                        </div>

                                                        {/* Título en #222222 */}
                                                        <h4
                                                            style={{ color: "#222222" }}
                                                            className="text-lg lg:text-2xl font-bold line-clamp-2 leading-snug mb-2 group-hover:opacity-85 transition-opacity"
                                                        >
                                                            {post.title || post.name}
                                                        </h4>

                                                        {/* Resumen en #222222 */}
                                                        <p
                                                            style={{ color: "#222222" }}
                                                            className="text-sm lg:text-base line-clamp-2 leading-relaxed opacity-90"
                                                        >
                                                            {extractText(post.extract || post.summary || post.description || "", 120)}
                                                        </p>
                                                    </div>

                                                    {/* Meta inferior */}
                                                    <div className="mt-5 pt-4 border-t border-black/5 flex items-center justify-between text-xs text-gray-500 font-medium">
                                                        <span>{formatShortDate(post.created_at || post.post_date)}</span>
                                                        <span>{calculateReadTime(post.description || post.content)}</span>
                                                    </div>
                                                </div>
                                            </a>
                                        </article>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}

                    {/* Paginación */}
                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-2 sm:gap-3 pt-12">
                            <button
                                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-gray-200 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed hover:border-gray-400 hover:text-black transition-colors"
                                aria-label="Página anterior"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <div className="flex items-center gap-1.5 sm:gap-2">
                                {[...Array(totalPages)].map((_, index) => {
                                    const pageNumber = index + 1;
                                    if (
                                        pageNumber === 1 ||
                                        pageNumber === totalPages ||
                                        (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                                    ) {
                                        return (
                                            <button
                                                key={pageNumber}
                                                onClick={() => setCurrentPage(pageNumber)}
                                                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full text-sm font-semibold transition-all ${currentPage === pageNumber
                                                    ? "bg-black text-white shadow-xs"
                                                    : "border border-gray-200 text-gray-700 hover:border-gray-400 hover:text-black"
                                                    }`}
                                            >
                                                {pageNumber}
                                            </button>
                                        );
                                    } else if (
                                        pageNumber === currentPage - 2 ||
                                        pageNumber === currentPage + 2
                                    ) {
                                        return (
                                            <span key={pageNumber} className="px-1 text-gray-400 text-sm">
                                                ...
                                            </span>
                                        );
                                    }
                                    return null;
                                })}
                            </div>

                            <button
                                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-gray-200 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed hover:border-gray-400 hover:text-black transition-colors"
                                aria-label="Página siguiente"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default BlogMicjc;
