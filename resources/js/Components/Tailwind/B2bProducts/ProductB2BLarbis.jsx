import React, { useRef, useEffect, useState, useMemo } from "react";
import { useInView, animate } from "framer-motion";

/**
 * Verifica si un texto contiene principalmente una cifra o magnitud numérica
 * (permite prefijos/sufijos como +, -, $, %, k, M, etc.)
 */
const isNumericFigure = (str) => {
    if (!str || typeof str !== "string") return false;
    const clean = str
        .trim()
        .replace(/^[+\-~><$€£S\/\.\s]+/i, "")
        .replace(/[\s%+kKmM]+$/i, "");
    return /^[\d,.]+$/.test(clean) && /\d/.test(clean);
};

/**
 * Descompone una cifra numérica en prefijo, target, decimales, sufijo y separador de miles.
 */
const parseCounterValue = (val) => {
    if (val === undefined || val === null) return null;
    let str = String(val).trim();
    // Limpia comillas y asteriscos residuales envolventes
    str = str.replace(/^[\*'"“«]+|[\*'"”»]+$/g, "").trim();

    if (!isNumericFigure(str)) return null;

    const match = str.match(/^([^\d]*?)([\d,.]+)(.*)$/);
    if (!match) return null;
    const prefix = match[1];
    let numStr = match[2];
    const suffix = match[3];

    let hasCommas = false;
    let decimals = 0;

    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(numStr)) {
        hasCommas = true;
        const decPart = numStr.split(".")[1];
        decimals = decPart ? decPart.length : 0;
        numStr = numStr.replace(/,/g, "");
    } else if (/^\d+(\.\d+)$/.test(numStr)) {
        decimals = numStr.split(".")[1].length;
    } else if (/^\d+(,\d+)$/.test(numStr)) {
        decimals = numStr.split(",")[1].length;
        numStr = numStr.replace(",", ".");
    }

    const target = parseFloat(numStr);
    if (isNaN(target)) return null;

    return { prefix, target, decimals, suffix, hasCommas };
};

/**
 * Componente contador animado con Framer Motion cuando entra en viewport
 */
const CounterNumber = ({ value, duration = 1.8, delay = 0, className = "" }) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-20px" });
    const parsed = useMemo(() => parseCounterValue(value), [value]);

    const formatNumber = (num, p) => {
        let formatted;
        if (p.decimals > 0) {
            formatted = num.toFixed(p.decimals);
        } else {
            formatted = Math.round(num).toString();
        }
        if (p.hasCommas) {
            const parts = formatted.split(".");
            parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            formatted = parts.join(".");
        }
        return `${p.prefix}${formatted}${p.suffix}`;
    };

    const [displayValue, setDisplayValue] = useState(() => {
        if (!parsed) return value || "";
        return formatNumber(0, parsed);
    });

    useEffect(() => {
        if (!parsed) {
            setDisplayValue(value || "");
            return;
        }

        if (isInView) {
            const controls = animate(0, parsed.target, {
                duration,
                delay,
                ease: [0.16, 1, 0.3, 1], // easeOutExpo suave
                onUpdate: (latest) => {
                    setDisplayValue(formatNumber(latest, parsed));
                },
            });
            return () => controls.stop();
        }
    }, [isInView, parsed, duration, delay, value]);

    return (
        <span ref={ref} className={className}>
            {displayValue}
        </span>
    );
};

/**
 * Parsea el título y detecta fragmentos encerrados entre asteriscos (*...*) o comillas ("...", '...', “...”)
 * Si el fragmento es una cifra numérica, le aplica el componente CounterNumber animado.
 */
const renderTitleWithCounter = (title) => {
    if (!title || typeof title !== "string") return title;
    // Captura segmentos entre *...*, "...", '...', o “...”
    const parts = title.split(/(\*[^*]+\*|"[^"]+"|'[^']+'|“[^”]+”)/g);
    if (
        parts.length === 1 &&
        !parts[0].startsWith("*") &&
        !parts[0].startsWith('"') &&
        !parts[0].startsWith("'") &&
        !parts[0].startsWith("“")
    ) {
        return title;
    }

    return parts.map((part, index) => {
        if (!part) return null;
        const isAsterisk = part.startsWith("*") && part.endsWith("*");
        const isDoubleQuote = part.startsWith('"') && part.endsWith('"');
        const isSingleQuote = part.startsWith("'") && part.endsWith("'");
        const isCurlyQuote = part.startsWith("“") && part.endsWith("”");
        const isEnclosed = isAsterisk || isDoubleQuote || isSingleQuote || isCurlyQuote;

        if (isEnclosed) {
            const inner = part.slice(1, -1).trim();
            const parsed = parseCounterValue(inner);
            if (parsed) {
                return (
                    <CounterNumber
                        key={index}
                        value={inner}
                        className="inline-block tabular-nums"
                    />
                );
            }
            // Si estaba entre asteriscos pero no era cifra numérica, mostramos el texto limpio sin los asteriscos
            if (isAsterisk) {
                return <span key={index}>{inner}</span>;
            }
            // Si eran comillas literales y no era número, mantenemos las comillas
            return <span key={index}>{part}</span>;
        }

        return <React.Fragment key={index}>{part}</React.Fragment>;
    });
};

// Helper para resolver la URL de imagen del producto B2B
const resolveB2bAsset = (value) => {
    if (!value) return "";
    const sanitized = String(value).trim();
    if (sanitized === "") return "";
    if (/^(https?:)?\/\//i.test(sanitized)) return sanitized;
    if (sanitized.startsWith("blob:") || sanitized.startsWith("data:") || sanitized.startsWith("/")) {
        return sanitized;
    }
    return `/storage/images/b2b_product/${sanitized}`;
};

// Limpieza y formateo de número de WhatsApp
const formatWhatsappNumber = (phone) => {
    if (!phone) return "";
    let cleaned = String(phone).replace(/[^0-9]/g, "");
    if (cleaned.length === 9) {
        cleaned = `51${cleaned}`; // Prefijo estándar Perú si son 9 dígitos
    }
    return cleaned;
};

const ProductB2BLarbis = ({ data = {}, items = [], generals = [] }) => {
    // Filtrar estrictamente productos existentes con nombre válido y que estén marcados como visibles
    const productList = Array.isArray(items)
        ? items.filter((product) => {
              if (!product || !product.name || !String(product.name).trim()) {
                  return false;
              }
              const isVisible =
                  product.visible === true ||
                  product.visible === 1 ||
                  product.visible === "1";
              if (!isVisible) return false;

              if (
                  product.status !== undefined &&
                  (product.status === false || product.status === 0 || product.status === "0")
              ) {
                  return false;
              }

              return true;
          })
        : [];

    // Si no hay registros o ninguno está visible, no renderizar nada
    if (productList.length === 0) {
        return null;
    }

    // Obtener teléfono de soporte/ventas de los datos generales si el producto no tiene uno específico
    const generalPhone =
        generals?.find((g) => g.correlative === "whatsapp_advisors")?.description ||
        generals?.find((g) => g.correlative === "phone_contact")?.description ||
        "";

    // Estilo de tipografía Epilogue consistente con la identidad de LarBis
    const fontStyle = {
        fontFamily: "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    return (
        <section
            id={data?.element_id || "b2b-products"}
            className={`pt-4 pb-12 sm:pb-16 md:pb-20 lg:pb-24 bg-white text-neutral-900 overflow-hidden ${data?.class_section || ""}`}
            style={fontStyle}
        >
            <div className="max-w-[1600px] mx-auto px-[5%]">
                <div className="flex flex-col">
                    {productList.map((product, index) => {
                        // Validación: nombre de producto obligatorio para mostrarlo
                        if (!product?.name || !String(product.name).trim()) {
                            return null;
                        }

                        // Verificar si tiene cabecera superior activa y con contenido
                        const showHeader =
                            Boolean(product.has_header) &&
                            (Boolean(product.title && String(product.title).trim()) ||
                                Boolean(product.description && String(product.description).trim()));

                        // Alternancia sucesiva por defecto: izquierda (par), derecha (impar)
                        const isRight = index % 2 === 1;
                        const imageUrl = resolveB2bAsset(product.image);

                        // Construcción de la URL de redirección
                        let href = "#";
                        let isExternal = false;

                        if (product.is_whatsapp) {
                            const targetPhone = formatWhatsappNumber(product.whatsapp_phone || generalPhone);
                            const defaultMsg = `Hola, deseo cotizar el producto B2B: ${product.name}`;
                            const msg = product.whatsapp_message && product.whatsapp_message.trim() !== ""
                                ? product.whatsapp_message.replace("{nombre}", product.name)
                                : defaultMsg;

                            href = targetPhone
                                ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`
                                : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
                            isExternal = true;
                        } else if (product.button_url && String(product.button_url).trim()) {
                            href = product.button_url.trim();
                            isExternal = href.startsWith("http");
                        }

                        return (
                            <article
                                key={product.id || index}
                                className={`w-full ${
                                    index > 0
                                        ? showHeader
                                            ? "mt-16 sm:mt-20 md:mt-24 lg:mt-28"
                                            : "mt-8 sm:mt-8 md:mt-6 lg:mt-1"
                                        : ""
                                }`}
                            >
                                {/* Encabezado Superior (Título y Descripción Principal) */}
                                {showHeader && (
                                    <header className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 md:mb-16 lg:mb-20 px-4">
                                        {product.title && String(product.title).trim() && (
                                            <h2 className="text-4xl md:text-5xl lg:text-[54px] font-extrabold text-neutral-950 tracking-tight leading-tight">
                                                {renderTitleWithCounter(product.title)}
                                            </h2>
                                        )}
                                        {product.description && String(product.description).trim() && (
                                            <p className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg text-neutral-500 leading-relaxed font-normal">
                                                {product.description}
                                            </p>
                                        )}
                                    </header>
                                )}

                                {/* Bloque de Producto B2B (2 Columnas con posición configurable) */}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 3xl:gap-16  items-center">
                                    {/* Contenedor de Imagen */}
                                    <div
                                        className={`w-full lg:col-span-6 xl:col-span-6 ${
                                            isRight ? "order-1 lg:order-2" : "order-1 lg:order-1"
                                        }`}
                                    >
                                        <div className="relative w-full aspect-1 sm:aspect-1 lg:aspect-1 rounded-[24px] sm:rounded-[32px] md:rounded-[40px] overflow-hidden bg-[#DCE7EC] shadow-xs group transition-all duration-300 max-w-2xl 3xl:max-w-2xl mx-auto">
                                            {imageUrl ? (
                                                <img
                                                    src={imageUrl}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover object-center block transition-transform duration-700 ease-out group-hover:scale-105 "
                                                    onError={(e) => {
                                                        // Si la imagen falla o no existe, mostramos el contenedor suave limpio
                                                        e.target.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                /* Placeholder suave fiel a la maqueta */
                                                <div className="w-full h-full bg-[#DCE7EC] flex items-center justify-center p-8">
                                                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/40 flex items-center justify-center backdrop-blur-xs text-neutral-400">
                                                        <svg
                                                            className="w-8 h-8 sm:w-10 sm:h-10 text-neutral-400/80"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth="1.5"
                                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Contenedor de Textos y Botón */}
                                    <div
                                        className={`w-full lg:col-span-6 xl:col-span-6 flex flex-col justify-center ${
                                            isRight ? "order-2 lg:order-1" : "order-2 lg:order-2"
                                        } px-1 sm:px-2 lg:px-4`}
                                    >
                                        {/* Título de producto B2B */}
                                        <h3 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] xl:text-[44px] font-bold text-neutral-900 leading-[1.18] tracking-tight mb-4 sm:mb-5">
                                            {product.name}
                                        </h3>

                                        {/* Descripción de producto B2B (validada que exista para mostrarse) */}
                                        {product.product_description && String(product.product_description).trim() && (
                                            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed font-normal mb-8 sm:mb-10 max-w-xl">
                                                {product.product_description}
                                            </p>
                                        )}

                                        {/* Botón de Acción (validado que tenga texto y destino) */}
                                        {product.button_text && String(product.button_text).trim() && (
                                            <div className="pt-1">
                                                <a
                                                    href={href}
                                                    target={isExternal ? "_blank" : undefined}
                                                    rel={isExternal ? "noopener noreferrer" : undefined}
                                                    className="inline-flex items-center justify-center px-8 sm:px-10 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-[#1C1C1C] hover:bg-neutral-800 text-white font-medium text-sm sm:text-base tracking-wide shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-98 transition-all duration-200 cursor-pointer"
                                                >
                                                    <span>{product.button_text}</span>
                                                    {product.is_whatsapp && (
                                                        <svg
                                                            className="w-4 h-4 sm:w-5 sm:h-5 ml-2.5 fill-current text-white/90"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.155.57 4.179 1.564 5.927l-1.564 5.719 5.894-1.547c1.706.929 3.659 1.455 5.733 1.455 6.627 0 12-5.373 12-12s-5.373-12-12-12z" />
                                                        </svg>
                                                    )}
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default ProductB2BLarbis;
