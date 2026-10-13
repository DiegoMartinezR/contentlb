import React, { useState, useMemo } from "react";
import { Star, CheckCircle2, ThumbsUp, X, MessageSquare, ChevronDown } from "lucide-react";

/**
 * Reseñas de ejemplo de alta fidelidad para el prototipo
 */
const INITIAL_REVIEWS = [
    {
        id: 1,
        author: "Carlos Mendoza",
        email: "carlos.m@example.com",
        rating: 5,
        date: "Hace 3 días",
        verified: true,
        recommends: true,
        title: "Superó totalmente mis expectativas",
        comment:
            "El producto llegó en perfecto estado y muy rápido. La calidad de los materiales y su funcionamiento silencioso marcan una gran diferencia. Lo recomiendo al 100%.",
        helpfulCount: 14,
    },
    {
        id: 2,
        author: "Mariana Silva",
        email: "mariana.s@example.com",
        rating: 5,
        date: "Hace 1 semana",
        verified: true,
        recommends: true,
        title: "Excelente inversión para el hogar",
        comment:
            "Lo compramos para la sala y se nota el cambio en el ambiente de inmediato, especialmente con nuestras mascotas en casa. Muy estético y fácil de configurar.",
        helpfulCount: 9,
    },
    {
        id: 3,
        author: "Jorge Rivas",
        email: "jorge.r@example.com",
        rating: 4,
        date: "Hace 2 semanas",
        verified: true,
        recommends: true,
        title: "Muy buen rendimiento y diseño limpio",
        comment:
            "Cumple muy bien su función. El acabado es elegante y los controles son intuitivos. Solo me gustaría que el cable de alimentación fuera un poco más largo.",
        helpfulCount: 5,
    },
    {
        id: 4,
        author: "Patricia Gomez",
        email: "patricia.g@example.com",
        rating: 5,
        date: "Hace 3 semanas",
        verified: true,
        recommends: true,
        title: "Calidad premium, 100% recomendado",
        comment:
            "Es el segundo que compro para regalar a mis padres. La atención al cliente fue impecable y el producto funciona de maravilla.",
        helpfulCount: 8,
    },
    {
        id: 5,
        author: "Andrés Velásquez",
        email: "andres.v@example.com",
        rating: 3,
        date: "Hace 1 mes",
        verified: false,
        recommends: false,
        title: "Buen producto, pero esperaba más potencia",
        comment:
            "Funciona bien en habitaciones pequeñas, pero en espacios abiertos se queda un poco corto. En general correcto.",
        helpfulCount: 2,
    },
];

/**
 * Componente de Reseñas de Producto (ProductDetailReview)
 * Réplica fiel del diseño de referencia:
 * 1. Resumen de calificaciones con barras porcentuales interactivas.
 * 2. Calificación general (4.6) con estrellas y porcentaje de recomendación.
 * 3. Selector de calificación de 5 casillas cuadradas doradas y formulario de reseña.
 */
const ProductDetailReview = ({ data = {}, reviewsData = null }) => {
    // Estado de reseñas y filtros
    const [reviews, setReviews] = useState(INITIAL_REVIEWS);
    const [selectedStarFilter, setSelectedStarFilter] = useState(null);
    const [hoveredStar, setHoveredStar] = useState(0);

    // Estado del modal / formulario para escribir reseña
    const [isWriteReviewOpen, setIsWriteReviewOpen] = useState(false);
    const [newRating, setNewRating] = useState(0);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        title: "",
        comment: "",
        recommends: true,
    });
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [helpfulVotes, setHelpfulVotes] = useState({});

    // Distribución basada en el diseño de referencia:
    // 5 estrellas: 58 | 4 estrellas: 4 | 3 estrellas: 4 | 2 estrellas: 1 | 1 estrella: 4 = 71 total
    const ratingsBreakdown = useMemo(() => {
        return [
            { stars: 5, label: "5 estrellas", count: 58 },
            { stars: 4, label: "4 estrellas", count: 4 },
            { stars: 3, label: "3 estrellas", count: 4 },
            { stars: 2, label: "2 estrellas", count: 1 },
            { stars: 1, label: "1 estrella", count: 4 },
        ];
    }, []);

    const totalReviews = 71;
    const averageScore = "4.6";
    const recommendedStats = {
        positive: 18,
        total: 21,
        percentage: 86,
    };

    // Reseñas filtradas
    const filteredReviews = useMemo(() => {
        if (!selectedStarFilter) return reviews;
        return reviews.filter((r) => r.rating === selectedStarFilter);
    }, [reviews, selectedStarFilter]);

    // Manejar envío de nueva reseña
    const handleSubmitReview = (e) => {
        e.preventDefault();
        if (!newRating || !formData.email || !formData.comment) return;

        const newEntry = {
            id: Date.now(),
            author: formData.name || "Usuario Verificado",
            email: formData.email,
            rating: newRating,
            date: "Hace un momento",
            verified: true,
            recommends: formData.recommends,
            title: formData.title || "Mi opinión sobre el producto",
            comment: formData.comment,
            helpfulCount: 0,
        };

        setReviews([newEntry, ...reviews]);
        setIsSubmitted(true);
        setTimeout(() => {
            setIsSubmitted(false);
            setIsWriteReviewOpen(false);
            setFormData({
                name: "",
                email: "",
                title: "",
                comment: "",
                recommends: true,
            });
            setNewRating(0);
        }, 2000);
    };

    // Votar como útil
    const handleHelpfulVote = (id) => {
        if (helpfulVotes[id]) return;
        setHelpfulVotes((prev) => ({ ...prev, [id]: true }));
        setReviews((prev) =>
            prev.map((r) =>
                r.id === id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r
            )
        );
    };

    return (
        <section
            id={data?.element_id || "product-reviews-section"}
            className={`w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 bg-white font-sans ${data?.class || ""}`}
            style={{ fontFamily: "'Epilogue', sans-serif" }}
        >
            {/* Título Principal */}
            <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight mb-8 sm:mb-10">
                {data?.title || "Reseñas"}
            </h2>

            {/* Fila principal en 3 Columnas según la imagen de referencia */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-12 items-start pb-10 border-b border-neutral-200">
                {/* ============================================================== */}
                {/* COLUMNA 1: Resumen de calificaciones                           */}
                {/* ============================================================== */}
                <div className="lg:col-span-5 space-y-4">
                    <div>
                        <h3 className="text-sm sm:text-[15px] font-semibold text-neutral-900 mb-1">
                            Resumen de calificaciones
                        </h3>
                        <p className="text-xs sm:text-[13px] text-neutral-500 leading-snug">
                            Seleccione una fila a continuación para filtrar las reseñas.
                        </p>
                    </div>

                    {/* Barras de desglose */}
                    <div className="space-y-2.5 pt-1">
                        {ratingsBreakdown.map((row) => {
                            const percent = (row.count / totalReviews) * 100;
                            const isSelected = selectedStarFilter === row.stars;

                            return (
                                <button
                                    key={row.stars}
                                    type="button"
                                    onClick={() =>
                                        setSelectedStarFilter((prev) =>
                                            prev === row.stars ? null : row.stars
                                        )
                                    }
                                    className={`w-full flex items-center justify-between text-left group cursor-pointer transition-all rounded-md px-1 py-0.5 -mx-1 hover:bg-neutral-50 ${
                                        isSelected ? "bg-amber-50/70 ring-1 ring-amber-300" : ""
                                    }`}
                                >
                                    {/* Etiqueta de estrellas */}
                                    <span
                                        className={`w-20 sm:w-22 text-xs sm:text-[13px] transition-colors ${
                                            isSelected
                                                ? "font-semibold text-neutral-900"
                                                : "text-neutral-700 group-hover:text-neutral-900"
                                        }`}
                                    >
                                        {row.label}
                                    </span>

                                    {/* Barra de progreso redondeada */}
                                    <div className="flex-1 mx-3 sm:mx-4 h-3 sm:h-3.5 bg-neutral-200/90 rounded-full overflow-hidden relative shadow-inner">
                                        <div
                                            className="h-full bg-[#F5B800] rounded-full transition-all duration-500 ease-out"
                                            style={{ width: `${percent}%` }}
                                        />
                                    </div>

                                    {/* Conteo numérico */}
                                    <span className="w-6 text-right text-xs sm:text-[13px] font-medium text-neutral-700">
                                        {row.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Botón de limpiar filtro si está activo */}
                    {selectedStarFilter && (
                        <div className="pt-2 flex items-center gap-2">
                            <span className="text-xs text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded-full flex items-center gap-1.5 font-medium">
                                Filtrando por {selectedStarFilter} estrella{selectedStarFilter > 1 ? "s" : ""}
                                <button
                                    type="button"
                                    onClick={() => setSelectedStarFilter(null)}
                                    className="hover:text-amber-950 cursor-pointer"
                                    aria-label="Limpiar filtro"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </span>
                        </div>
                    )}
                </div>

                {/* ============================================================== */}
                {/* COLUMNA 2: Calificación general                                */}
                {/* ============================================================== */}
                <div className="lg:col-span-3 space-y-4">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-neutral-900">
                        Calificación general
                    </h3>

                    {/* Puntuación 4.6 y estrellas */}
                    <div className="flex items-center gap-4">
                        <span className="text-5xl sm:text-[54px] font-normal tracking-tight text-neutral-900 leading-none">
                            {averageScore}
                        </span>

                        <div className="space-y-1">
                            {/* Estrellas doradas */}
                            <div className="flex items-center gap-0.5 text-[#F5B800]">
                                {[1, 2, 3, 4].map((star) => (
                                    <Star
                                        key={star}
                                        className="w-4 h-4 fill-[#F5B800] text-[#F5B800]"
                                    />
                                ))}
                                {/* Quinta estrella rellena parcialmente */}
                                <div className="relative">
                                    <Star className="w-4 h-4 text-[#F5B800]" />
                                    <div className="absolute top-0 left-0 overflow-hidden w-[60%]">
                                        <Star className="w-4 h-4 fill-[#F5B800] text-[#F5B800]" />
                                    </div>
                                </div>
                            </div>
                            {/* Número total de reseñas */}
                            <p className="text-xs sm:text-[13px] text-neutral-600">
                                {totalReviews} reseñas
                            </p>
                        </div>
                    </div>

                    {/* Porcentaje de recomendación */}
                    <div className="pt-3 sm:pt-4">
                        <p className="text-xs sm:text-[13px] text-neutral-700 leading-relaxed font-normal">
                            {recommendedStats.positive} de {recommendedStats.total} (
                            {recommendedStats.percentage}%) usuarios recomiendan este producto.
                        </p>
                    </div>
                </div>

                {/* ============================================================== */}
                {/* COLUMNA 3: Reseña de este producto                             */}
                {/* ============================================================== */}
                <div className="lg:col-span-4 space-y-3">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-neutral-900">
                        Reseña de este producto
                    </h3>

                    {/* 5 Casillas Cuadradas Doradas Interactivas */}
                    <div
                        className="flex items-center gap-2 sm:gap-2.5"
                        onMouseLeave={() => setHoveredStar(0)}
                    >
                        {[1, 2, 3, 4, 5].map((starNum) => {
                            const isFilled =
                                (hoveredStar || newRating) >= starNum;

                            return (
                                <button
                                    key={starNum}
                                    type="button"
                                    onClick={() => {
                                        setNewRating(starNum);
                                        setIsWriteReviewOpen(true);
                                    }}
                                    onMouseEnter={() => setHoveredStar(starNum)}
                                    aria-label={`Calificar con ${starNum} estrella${starNum > 1 ? "s" : ""}`}
                                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-md sm:rounded-lg border border-[#F5B800] bg-white flex items-center justify-center transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-sm active:scale-95 ${
                                        isFilled ? "bg-amber-50/60" : "hover:bg-amber-50/30"
                                    }`}
                                >
                                    <Star
                                        className={`w-5 h-5 transition-all duration-150 text-[#F5B800] ${
                                            isFilled
                                                ? "fill-[#F5B800] scale-110"
                                                : "fill-transparent stroke-[1.5]"
                                        }`}
                                    />
                                </button>
                            );
                        })}
                    </div>

                    {/* Texto informativo */}
                    <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed max-w-sm pt-1">
                        Para añadir una reseña se requiere un correo electrónico válido para su verificación.
                    </p>
                </div>
            </div>

            {/* ============================================================== */}
            {/* FORMULARIO DESPLEGABLE / MODAL PARA ESCRIBIR RESEÑA            */}
            {/* ============================================================== */}
            {isWriteReviewOpen && (
                <div className="mt-8 p-6 sm:p-8 bg-neutral-50 rounded-2xl border border-neutral-200 transition-all duration-300">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                                <MessageSquare className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-neutral-900">
                                    Escribe tu reseña
                                </h4>
                                <p className="text-xs text-neutral-500">
                                    Comparte tu experiencia para ayudar a otros compradores
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsWriteReviewOpen(false)}
                            className="w-8 h-8 rounded-full hover:bg-neutral-200 flex items-center justify-center text-neutral-500 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {isSubmitted ? (
                        <div className="p-8 text-center bg-white rounded-xl border border-emerald-200">
                            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
                            <h5 className="text-lg font-bold text-neutral-900">
                                ¡Gracias por tu reseña!
                            </h5>
                            <p className="text-sm text-neutral-600 mt-1">
                                Tu comentario ha sido enviado y verificado con éxito.
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmitReview} className="space-y-5">
                            {/* Selección de estrellas en el formulario */}
                            <div>
                                <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-2">
                                    Tu Calificación General *
                                </label>
                                <div className="flex items-center gap-2">
                                    {[1, 2, 3, 4, 5].map((starNum) => (
                                        <button
                                            key={starNum}
                                            type="button"
                                            onClick={() => setNewRating(starNum)}
                                            className="cursor-pointer"
                                        >
                                            <Star
                                                className={`w-7 h-7 text-[#F5B800] transition-colors ${
                                                    newRating >= starNum
                                                        ? "fill-[#F5B800]"
                                                        : "fill-transparent stroke-[1.5]"
                                                }`}
                                            />
                                        </button>
                                    ))}
                                    <span className="text-sm font-medium text-neutral-700 ml-2">
                                        {newRating > 0
                                            ? `${newRating} de 5 estrellas`
                                            : "Selecciona una calificación"}
                                    </span>
                                </div>
                            </div>

                            {/* Campos de texto */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                                        Tu Nombre *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Ej: Laura Martínez"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, name: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F5B800] focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                                        Correo Electrónico (para verificación) *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="tucorreo@ejemplo.com"
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F5B800] focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                                    Título de la reseña
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ej: Calidad excelente y muy silencioso"
                                    value={formData.title}
                                    onChange={(e) =>
                                        setFormData({ ...formData, title: e.target.value })
                                    }
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F5B800] focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                                    Tu Opinión *
                                </label>
                                <textarea
                                    required
                                    rows={4}
                                    placeholder="Cuéntale a otros compradores qué te pareció el producto, su rendimiento y tu experiencia..."
                                    value={formData.comment}
                                    onChange={(e) =>
                                        setFormData({ ...formData, comment: e.target.value })
                                    }
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F5B800] focus:border-transparent"
                                />
                            </div>

                            {/* Recomendación checkbox */}
                            <label className="flex items-center gap-2.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.recommends}
                                    onChange={(e) =>
                                        setFormData({ ...formData, recommends: e.target.checked })
                                    }
                                    className="w-4 h-4 text-[#F5B800] rounded focus:ring-[#F5B800]"
                                />
                                <span className="text-xs sm:text-sm text-neutral-700">
                                    ¿Recomendarías este producto a un amigo o familiar?
                                </span>
                            </label>

                            {/* Botones de acción */}
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsWriteReviewOpen(false)}
                                    className="px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-200/60 rounded-lg cursor-pointer transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 text-sm font-semibold text-neutral-900 bg-[#F5B800] hover:bg-amber-400 rounded-lg shadow-sm hover:shadow-md cursor-pointer transition-all active:scale-95"
                                >
                                    Publicar Reseña
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* LISTADO DE RESEÑAS DE CLIENTES                                 */}
            {/* ============================================================== */}
            <div className="pt-8 sm:pt-10">
                <div className="flex items-center justify-between mb-6">
                    <p className="text-xs sm:text-sm text-neutral-500">
                        Mostrando{" "}
                        <strong className="text-neutral-900">
                            {filteredReviews.length}
                        </strong>{" "}
                        reseñas
                        {selectedStarFilter && (
                            <span> de {selectedStarFilter} estrellas</span>
                        )}
                    </p>
                </div>

                <div className="divide-y divide-neutral-200">
                    {filteredReviews.map((rev) => (
                        <article key={rev.id} className="py-6 sm:py-8 first:pt-0">
                            {/* Cabecera de la reseña */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-2.5">
                                    {/* Estrellas */}
                                    <div className="flex items-center gap-0.5 text-[#F5B800]">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <Star
                                                key={s}
                                                className={`w-3.5 h-3.5 ${
                                                    s <= rev.rating
                                                        ? "fill-[#F5B800]"
                                                        : "fill-transparent stroke-[1.5]"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                    <span className="font-semibold text-sm text-neutral-900">
                                        {rev.author}
                                    </span>
                                    {rev.verified && (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                            Compra verificada
                                        </span>
                                    )}
                                </div>
                                <span className="text-xs text-neutral-400">
                                    {rev.date}
                                </span>
                            </div>

                            {/* Título de la reseña */}
                            {rev.title && (
                                <h5 className="text-sm sm:text-[15px] font-bold text-neutral-900 mb-1.5">
                                    {rev.title}
                                </h5>
                            )}

                            {/* Comentario */}
                            <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed mb-3">
                                {rev.comment}
                            </p>

                            {/* Pie de reseña: Recomendación y utilidad */}
                            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-500 pt-1">
                                {rev.recommends && (
                                    <span className="text-neutral-600 font-medium flex items-center gap-1">
                                        ✓ Sí, recomiendo este producto
                                    </span>
                                )}

                                <div className="flex items-center gap-2 ml-auto">
                                    <span>¿Te resultó útil?</span>
                                    <button
                                        type="button"
                                        onClick={() => handleHelpfulVote(rev.id)}
                                        disabled={helpfulVotes[rev.id]}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs transition-colors cursor-pointer ${
                                            helpfulVotes[rev.id]
                                                ? "bg-amber-50 border-amber-300 text-amber-800 font-medium"
                                                : "border-neutral-300 hover:bg-neutral-50 text-neutral-700"
                                        }`}
                                    >
                                        <ThumbsUp className="w-3 h-3" />
                                        <span>Útil ({rev.helpfulCount})</span>
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}

                    {filteredReviews.length === 0 && (
                        <div className="py-12 text-center text-neutral-500">
                            <Star className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                            <p className="text-sm">
                                No se encontraron reseñas con {selectedStarFilter} estrellas.
                            </p>
                            <button
                                type="button"
                                onClick={() => setSelectedStarFilter(null)}
                                className="mt-3 text-xs text-amber-600 hover:underline font-semibold cursor-pointer"
                            >
                                Ver todas las reseñas
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default ProductDetailReview;
