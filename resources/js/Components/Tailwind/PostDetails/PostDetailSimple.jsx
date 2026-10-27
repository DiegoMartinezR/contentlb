import { Facebook, Link, TwitterIcon } from "lucide-react";
import { useState } from "react";

// Función para formatear la fecha
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString("es-PE", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
}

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

export default function PostDetailSimple({ item, data }) {
    const [copied, setCopied] = useState(false);
    const shareUrl = window.location.href;
    const catColor = item?.category?.text_color || "#A47D44";

    const handleShare = (platform) => {
        let url = "";
        const text = encodeURIComponent((item?.name || item?.title || "") + " " + shareUrl);
        switch (platform) {
            case "facebook":
                url = `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`;
                break;
            case "twitter":
                url = `https://twitter.com/intent/tweet?text=${text}`;
                break;
            case "whatsapp":
                url = `https://wa.me/?text=${text}`;
                break;
            case "link":
                navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
                return;
            default:
                return;
        }
        window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <article
            id={data?.element_id || null}
            className="min-h-screen bg-white font-title pt-28 sm:pt-36 md:pt-40 lg:pt-44 pb-14 sm:pb-16 md:pb-20"
        >
            <div className="px-[5%] 2xl:max-w-6xl mx-auto flex flex-col justify-center">
                {/* Metadata */}
                <div className="flex customtext-neutral-light items-center gap-2 text-base mb-4 customtext-primary font-semibold 2xl:text-lg max-w-xl mx-auto">
                    <span className="">{item?.category?.name}</span>
                    <span>|</span>
                    <time>{formatDate(item?.created_at)}</time>
                </div>

                {/* Title */}
                <h1
                    className={` text-3xl md:text-4xl lg:text-5xl font-bold mb-8 max-w-5xl mx-auto text-center 2xl:max-w-6xl ${data?.class_title || "customtext-neutral-dark"}`}
                >
                    {item?.name}
                </h1>

                {/* Tags (badges con el mismo estilo de categoría de las cards de post) */}
                {Array.isArray(item?.tags) && item.tags.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mb-6">
                        {item.tags.map((tag, idx) => {
                            const tagColor = tag?.text_color || catColor;
                            const tagName = tag?.name ? (tag.name.startsWith("#") ? tag.name : `#${tag.name}`) : "";
                            return (
                                <span
                                    key={tag.id || idx}
                                    style={{
                                        backgroundColor: getCategoryBadgeBg(tagColor),
                                        color: tagColor,
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold shadow-xs"
                                >
                                    <span
                                        style={{ backgroundColor: tagColor }}
                                        className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0"
                                    />
                                    <span>{tagName}</span>
                                </span>
                            );
                        })}
                    </div>
                )}

                {/* Featured Image */}
                <div className="relative mb-8 max-w-4xl 2xl:max-w-5xl h-auto mx-auto rounded-xl overflow-hidden">
                    <img
                        src={`/storage/images/post/${item?.image}`}
                        alt="Main Thumbnail"
                        className="w-full h-full object-cover"
                        onError={(e) =>
                            (e.target.src = "/api/cover/thumbnail/null")
                        }
                    />
                </div>

                {/* Content */}
                <div
                    className="prose prose-lg max-w-none customtext-neutral-light font-title text-base xl:text-lg [&_img]:rounded-xl [&_img]:shadow-sm"
                    dangerouslySetInnerHTML={{ __html: item?.description }}
                />

                {/* Share buttons */}
                <div className="mt-8 pt-8 border-t">
                    <h3 className="text-lg font-semibold mb-4">Compartir</h3>
                    <div className="flex gap-4">
                        <button
                            aria-label="Compartir en Facebook"
                            className="p-2 rounded-full bg-[#03030414] hover:bg-primary customtext-neutral-light hover:text-white transition"
                            onClick={() => handleShare("facebook")}
                        >
                            <Facebook />
                        </button>
                        <button
                            aria-label="Compartir en Twitter"
                            className="p-2 rounded-full bg-[#03030414] hover:bg-primary  customtext-neutral-light hover:text-white transition"
                            onClick={() => handleShare("twitter")}
                        >
                            <TwitterIcon />
                        </button>

                        <button
                            aria-label="Copiar enlace"
                            className="p-2 rounded-full bg-[#03030414] hover:bg-primary  customtext-neutral-light hover:text-white transition"
                            onClick={() => handleShare("link")}
                        >
                            <Link />
                        </button>
                    </div>
                    {copied && (
                        <div className="mt-2 text-green-600 text-sm font-medium">
                            ¡Enlace copiado!
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
}
