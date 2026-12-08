import React, { useEffect, useState, useMemo, useRef } from "react";
import { motion, useInView, animate } from "framer-motion";
import TextWithHighlight from "../../../Utils/TextWithHighlight";

/**
 * Animated counter that smoothly increments numbers when scrolled into view.
 * Handles prefixes/suffixes like '+', '%', 'm', 'k' and thousands separators.
 */
const parseCounterValue = (val) => {
    if (val === undefined || val === null) return null;
    const str = String(val).trim();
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
                ease: [0.16, 1, 0.3, 1], // easeOutExpo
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

const AboutLarbis = ({ data = {}, filteredData = {}, items = [], generals = [] }) => {
    // CMS items from Aboutus
    const history = items?.find((item) => item.correlative === "section-historia");
    const values = items?.find((item) => item.correlative === "section-valores");
    const mision = items?.find((item) => item.correlative === "section-mision");
    const vision = items?.find((item) => item.correlative === "section-vision");
    const hero = items?.find((item) => item.correlative === "section-hero");

    // Dynamic statistics loaded from CRUD /api/statistics
    const [statistics, setStatistics] = useState([]);
    const [loadingStats, setLoadingStats] = useState(true);

    // Dynamic benefits loaded from CRUD /api/benefits
    const hasInitialBenefits =
        (Array.isArray(filteredData?.benefits) && filteredData.benefits.length > 0) ||
        (Array.isArray(filteredData?.Benefit) && filteredData.Benefit.length > 0);
    const [benefits, setBenefits] = useState([]);
    const [loadingBenefits, setLoadingBenefits] = useState(!hasInitialBenefits);

    useEffect(() => {
        let isMounted = true;
        fetch("/api/statistics")
            .then((res) => {
                if (!res.ok) throw new Error("Network response was not ok");
                return res.json();
            })
            .then((resData) => {
                if (!isMounted) return;
                const list = Array.isArray(resData) ? resData : resData?.data || [];
                setStatistics(list);
                setLoadingStats(false);
            })
            .catch((err) => {
                console.error("Error loading statistics:", err);
                if (isMounted) setLoadingStats(false);
            });

        fetch("/api/benefits")
            .then((res) => {
                if (!res.ok) throw new Error("Network response was not ok");
                return res.json();
            })
            .then((resData) => {
                if (!isMounted) return;
                const list = Array.isArray(resData) ? resData : resData?.data || [];
                setBenefits(list);
                setLoadingBenefits(false);
            })
            .catch((err) => {
                console.error("Error loading benefits:", err);
                if (isMounted) setLoadingBenefits(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    // Filter statistics by types or fallback to the exact values in the design
    const bottomCounterStats = useMemo(() => {
        const sourceList =
            Array.isArray(filteredData?.statistics) && filteredData.statistics.length > 0
                ? filteredData.statistics
                : statistics;

        const counters = sourceList.filter(
            (s) =>
                (s.type === "counter" || !s.type || s.type === "general" || s.type === "") &&
                s.visible !== false &&
                s.status !== false &&
                s.visible !== 0 &&
                s.status !== 0
        );

        // Fallbacks matching the exact design image
        const defaults = [
            { id: "def-1", value: "8", name: "Lorem ipsum dolor sit", description: "Lorem ipsum dolor sit" },
            { id: "def-2", value: "+5", name: "Lorem ipsum dolor sit", description: "Lorem ipsum dolor sit" },
            { id: "def-3", value: "+120", name: "Lorem ipsum dolor sit", description: "Lorem ipsum dolor sit" },
            { id: "def-4", value: "50m", name: "Lorem ipsum dolor sit", description: "Lorem ipsum dolor sit" },
        ];

        if (!counters || counters.length === 0) {
            return defaults;
        }

        return [0, 1, 2, 3].map((slotIdx) => {
            const item = counters[slotIdx];
            if (item) {
                return {
                    id: item.id || `db-${slotIdx}`,
                    value: item.value || defaults[slotIdx].value,
                    name: item.name || defaults[slotIdx].name,
                    description: item.description || item.name || defaults[slotIdx].description,
                };
            }
            return defaults[slotIdx];
        });
    }, [statistics, filteredData]);

    // Bento grid card statistics (Gold Card and Dark Card)
    const cardGoldStat = useMemo(() => {
        const sourceList =
            Array.isArray(filteredData?.statistics) && filteredData.statistics.length > 0
                ? filteredData.statistics
                : statistics;
        const found = sourceList.find((s) => s.type === "card_gold" || s.type === "gold");
        return {
            value: found?.value || "25+",
            description:
                found?.description ||
                "Confían en nuestros sistemas de calefacción eficiente, entre hoteles, restaurantes y proyectos residenciales.",
        };
    }, [statistics, filteredData]);

    const cardDarkStat = useMemo(() => {
        const sourceList =
            Array.isArray(filteredData?.statistics) && filteredData.statistics.length > 0
                ? filteredData.statistics
                : statistics;
        const found = sourceList.find((s) => s.type === "card_dark" || s.type === "dark");
        return {
            value: found?.value || "10",
            description:
                found?.description ||
                "Llevando confort a hogares y negocios en el Perú.",
        };
    }, [statistics, filteredData]);

    // Dynamic list of values pulled from benefits module
    const benefitsList = useMemo(() => {
        const source =
            Array.isArray(filteredData?.benefits) && filteredData.benefits.length > 0
                ? filteredData.benefits
                : Array.isArray(filteredData?.Benefit) && filteredData.Benefit.length > 0
                ? filteredData.Benefit
                : benefits;

        return (source || [])
            .filter(
                (b) =>
                    b &&
                    b.visible !== false &&
                    b.status !== false &&
                    b.visible !== 0 &&
                    b.status !== 0
            )
            .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
            .map((b, i) => ({
                id: b.id || `benefit-${i}`,
                title: b.name || b.title || "",
                description: b.description
                    ? b.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
                    : "",
                image: b.image || null,
                bg_color: b.bg_color && b.bg_color !== "transparent" ? b.bg_color : null,
            }));
    }, [benefits, filteredData]);

    // Animation presets
    const fadeInUp = {
        hidden: { opacity: 0, y: 28 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
        },
    };

    const staggerContainer = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.12,
                delayChildren: 0.1,
            },
        },
    };

    // Images paths with graceful fallbacks
    const leftPhotoUrl = history?.image
        ? `/storage/images/aboutus/${history.image}`
        : "/storage/images/aboutus/larbis_man.jpg";

    const rightPhotoUrl = values?.image
        ? `/storage/images/aboutus/${values.image}`
        : "/storage/images/aboutus/larbis_woman.jpg";

    // Función para animación de desplazamiento suave personalizado con mayor duración y easing
    const smoothScrollTo = (targetPosition, customDuration) => {
        const startPosition = window.pageYOffset || document.documentElement.scrollTop;
        const distance = targetPosition - startPosition;
        if (Math.abs(distance) < 5) return;

        // Duración generosa y suave (entre 1200ms y 1600ms según la distancia)
        const duration = customDuration || Math.min(1600, Math.max(1200, Math.abs(distance) * 0.7));
        let startTime = null;

        // Easing cúbico (aceleración suave al inicio y desaceleración gradual al final)
        const easeInOutCubic = (t) => {
            return t < 0.5
                ? 4 * t * t * t
                : 1 - Math.pow(-2 * t + 2, 3) / 2;
        };

        const step = (currentTime) => {
            if (!startTime) startTime = currentTime;
            const timeElapsed = currentTime - startTime;
            const progress = Math.min(timeElapsed / duration, 1);
            const ease = easeInOutCubic(progress);

            window.scrollTo(0, startPosition + distance * ease);

            if (timeElapsed < duration) {
                window.requestAnimationFrame(step);
            }
        };

        window.requestAnimationFrame(step);
    };

    // Función para desplazamiento a secciones con compensación de header
    const scrollToTarget = (e, targetId, fallbackHref) => {
        let targetElement = document.getElementById(targetId);
        if (!targetElement && targetId === "nuestros-valores") {
            targetElement = document.getElementById("valores");
        }

        if (targetElement) {
            if (e && e.preventDefault) e.preventDefault();
            const headerOffset = 90;
            const elementPosition = targetElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            smoothScrollTo(offsetPosition, 1350);

            if (window.history && window.history.pushState) {
                window.history.pushState(null, null, `#${targetId}`);
            }
        } else if (fallbackHref && !fallbackHref.startsWith("#")) {
            window.location.href = fallbackHref;
        }
    };

    return (
        <section
            id={data?.element_id || "nosotros-larbis"}
            className="w-full pt-28 sm:pt-36 md:pt-40 lg:pt-44 bg-white pb-8 md:pb-0 font-sans text-neutral-800 antialiased selection:bg-[#D1A054]/20 selection:text-neutral-900"
        >
            <div className="max-w-[1400px] 3xl:max-w-[1600px] mx-auto px-[5%]">
                {/* ─────────────────────────────────────────────────────────────
                    1. HEADER / HERO TEXT & ACTION PILLS
                ───────────────────────────────────────────────────────────── */}
                <motion.header
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={staggerContainer}
                    className="text-center max-w-4xl mx-auto mb-10 sm:mb-12 md:mb-16"
                >
                    <motion.h1
                        variants={fadeInUp}
                        className={`text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-bold text-[#2A2B2A] tracking-tight leading-[1.12] ${
                            data?.class_title || ""
                        }`}
                    >
                        <TextWithHighlight
                            text={history?.title || data?.title || "Especialistas en Confort"}
                        />
                    </motion.h1>

                    <motion.p
                        variants={fadeInUp}
                        className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-[#666666] max-w-2xl lg:max-w-3xl mx-auto font-normal leading-relaxed"
                    >
                        {history?.description
                            ? history.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
                            : data?.subtitle ||
                              "Seleccionamos la mejor tecnología de cada categoría para que tu hogar o tu negocio sea más cálido, más limpio y más silencioso."}
                    </motion.p>

                    {/* Navigation Filter Pills */}
                    <motion.nav
                        variants={fadeInUp}
                        aria-label="Secciones rápidas"
                        className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-7 sm:mt-8"
                    >
                        {(benefitsList.length > 0 ||
                            (data?.pill_valores_link &&
                                data.pill_valores_link !== "#valores" &&
                                data.pill_valores_link !== "#nuestros-valores")) && (
                            <a
                                href={data?.pill_valores_link || "#nuestros-valores"}
                                onClick={(e) =>
                                    scrollToTarget(
                                        e,
                                        "nuestros-valores",
                                        data?.pill_valores_link || "#nuestros-valores"
                                    )
                                }
                                className="inline-flex items-center justify-center px-6 py-2.5 rounded-full border border-neutral-600/70 text-[#2A2B2A] text-sm font-medium transition-all duration-200 hover:border-neutral-900 hover:bg-neutral-50 active:scale-95 cursor-pointer"
                            >
                                {data?.pill_valores_text || "Nuestros Valores"}
                            </a>
                        )}

                        <a
                            href={data?.pill_proyectos_link || "#blog-blog-section-larbis-61cc1896"}
                            onClick={(e) =>
                                scrollToTarget(
                                    e,
                                    "blog-blog-section-larbis-61cc1896",
                                    data?.pill_proyectos_link || "/proyectos"
                                )
                            }
                            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full border border-neutral-600/70 text-[#2A2B2A] text-sm font-medium transition-all duration-200 hover:border-neutral-900 hover:bg-neutral-50 active:scale-95 cursor-pointer"
                        >
                            {data?.pill_proyectos_text || "Proyectos"}
                        </a>

                        <a
                            href={data?.pill_contacto_link || "#contact-contact-larbis-c80e2746"}
                            onClick={(e) =>
                                scrollToTarget(
                                    e,
                                    "contact-contact-larbis-c80e2746",
                                    data?.pill_contacto_link || "/contactanos"
                                )
                            }
                            className="inline-flex items-center justify-center px-7 py-2.5 rounded-full bg-[#D4A359] hover:bg-[#c49247] text-white text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200 active:scale-95 cursor-pointer"
                        >
                            {data?.pill_contacto_text || "Contactános"}
                        </a>
                    </motion.nav>
                </motion.header>

                {/* ─────────────────────────────────────────────────────────────
                    2. BENTO MOSAIC (3-COLUMNS / CARDS & IMAGES)
                ───────────────────────────────────────────────────────────── */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={staggerContainer}
                    className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-stretch"
                >
                    {/* LEFT COLUMN: Man portrait image */}
                    <motion.div
                        variants={fadeInUp}
                        className="md:col-span-4 h-full"
                    >
                        <div className="group relative w-full h-full min-h-[380px] sm:min-h-[440px] md:min-h-[480px] rounded-[2rem] overflow-hidden bg-neutral-100 shadow-sm hover:shadow-xl transition-all duration-500">
                            <img
                                src={leftPhotoUrl}
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = "/storage/images/aboutus/larbis_man.jpg";
                                }}
                                alt={history?.name || "Especialistas en confort - Larbis"}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                                loading="lazy"
                            />
                        </div>
                    </motion.div>

                    {/* MIDDLE COLUMN: 2 Stacked Bento Stat Cards */}
                    <motion.div
                        variants={fadeInUp}
                        className="md:col-span-4 flex flex-col gap-5 lg:gap-6 justify-between"
                    >
                        {/* Top Card: Warm Amber/Gold gradient to soft silver */}
                        <div
                            className="relative flex flex-col justify-between p-6 sm:p-7 md:p-8 rounded-[2rem] text-white overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 min-h-[220px] sm:min-h-[230px] flex-1"
                            style={{
                                background:
                                    "linear-gradient(135deg, #c79449 0%, #b88647 38%, #b5b9bf 88%, #ccd1d7 100%)",
                            }}
                        >
                            <p className="text-xs sm:text-[13px] font-normal leading-relaxed text-white max-w-[280px]">
                                {cardGoldStat.description}
                            </p>

                            <div className="mt-8 pt-2">
                                <span className="block text-5xl sm:text-6xl font-bold tracking-tight text-white leading-none">
                                    <CounterNumber value={cardGoldStat.value} delay={0.15} />
                                </span>
                            </div>
                        </div>

                        {/* Bottom Card: Elegant Deep Charcoal */}
                        <div className="relative flex flex-col justify-between p-6 sm:p-7 md:p-8 rounded-[2rem] bg-[#222224] text-white overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 min-h-[210px] sm:min-h-[220px] flex-1">
                            {/* Down arrow circular badge */}
                            <div>
                                <div
                                    className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-sm transition-transform duration-300 hover:scale-110"
                                    aria-hidden="true"
                                >
                                    <svg
                                        className="w-4 h-4 text-white"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M12 5v14M19 12l-7 7-7-7" />
                                    </svg>
                                </div>
                            </div>

                            <div className="mt-6">
                                <span className="block text-5xl sm:text-6xl font-bold tracking-tight text-white leading-none">
                                    <CounterNumber value={cardDarkStat.value} delay={0.3} />
                                </span>
                                <p className="mt-3 text-xs sm:text-[13px] font-normal text-white/90 leading-snug max-w-[260px]">
                                    {cardDarkStat.description}
                                </p>
                            </div>
                        </div>
                    </motion.div>

                    {/* RIGHT COLUMN: Woman portrait image */}
                    <motion.div
                        variants={fadeInUp}
                        className="md:col-span-4 h-full"
                    >
                        <div className="group relative w-full h-full min-h-[380px] sm:min-h-[440px] md:min-h-[480px] rounded-[2rem] overflow-hidden bg-neutral-100 shadow-sm hover:shadow-xl transition-all duration-500">
                            <img
                                src={rightPhotoUrl}
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = "/storage/images/aboutus/larbis_woman.jpg";
                                }}
                                alt={values?.name || "Confort y tecnología - Larbis"}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                                loading="lazy"
                            />
                        </div>
                    </motion.div>
                </motion.div>

                {/* ─────────────────────────────────────────────────────────────
                    3. PURPOSE BADGE & MANIFESTO STATEMENT
                ───────────────────────────────────────────────────────────── */}
                <motion.article
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={staggerContainer}
                    className="mt-16 sm:mt-20 md:mt-24 text-center max-w-6xl mx-auto px-4"
                >
                    <motion.div variants={fadeInUp}>
                        <span className="inline-flex items-center justify-center px-6 py-2 rounded-full border border-neutral-600/70 text-[#2A2B2A] text-xs sm:text-sm font-medium bg-white shadow-sm hover:border-neutral-900 transition-colors">
                            {data?.purpose_badge || "Nuestro Propósito"}
                        </span>
                    </motion.div>

                    <motion.h2
                        variants={fadeInUp}
                        className="mt-7 sm:mt-9 text-xl sm:text-2xl md:text-3xl lg:text-[34px] font-semibold text-[#2C2C2C] leading-snug sm:leading-snug md:leading-[1.38] tracking-tight max-w-3xl lg:max-w-4xl xl:max-w-5xl mx-auto [&_p]:inline [&_p]:m-0 [&_strong]:font-bold [&_strong]:text-[#1E1E1E] [&_b]:font-bold [&_b]:text-[#1E1E1E]"
                    >
                        {vision?.description ? (
                            <span
                                dangerouslySetInnerHTML={{
                                    __html: vision.description
                                        .replace(/<p><br\s*\/?><\/p>/gi, "")
                                        .replace(/<p>&nbsp;<\/p>/gi, "")
                                        .trim(),
                                }}
                            />
                        ) : data?.purpose_text || (
                            <>
                                Creemos que el confort no debería ser complicado. Por eso{" "}
                                <span className="font-bold text-[#1E1E1E]">recorremos el mundo</span>{" "}
                                buscando la tecnología que mejor cuida el aire, la temperatura y el
                                descanso de tu hogar, y la traemos al Perú con el respaldo de quien sabe
                                elegir.
                            </>
                        )}
                    </motion.h2>
                </motion.article>

                {/* ─────────────────────────────────────────────────────────────
                    4. BOTTOM STATISTICS ROW (CRUD ESTADÍSTICAS)
                ───────────────────────────────────────────────────────────── */}
                <div className="mt-14 sm:mt-18 md:mt-24 pt-4 pb-4 max-w-5xl mx-auto px-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-6 lg:gap-10 items-start text-center">
                        {bottomCounterStats.map((stat, idx) => (
                            <motion.div
                                key={`counter-stat-slot-${idx}`}
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.1 }}
                                transition={{ duration: 0.5, delay: idx * 0.1 }}
                                className="flex flex-col items-center justify-start group"
                            >
                                <span className="text-4xl sm:text-5xl md:text-6xl font-bold text-[#2A2B2A] tracking-tight group-hover:text-[#D4A359] transition-colors duration-300">
                                    <CounterNumber value={stat.value} delay={idx * 0.12} />
                                </span>
                                <span className="mt-2 text-xs sm:text-sm text-[#737373] font-normal leading-snug max-w-[150px] mx-auto">
                                    {stat.description || stat.name}
                                </span>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* ─────────────────────────────────────────────────────────────
                    5. VALORES Y PRINCIPIOS ("Lo que guía cada decisión")
                    Solo se muestra si hay data en el módulo benefits.
                ───────────────────────────────────────────────────────────── */}
                {!loadingBenefits && benefitsList.length > 0 && (
                    <motion.section
                        id="nuestros-valores"
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, amount: 0.15 }}
                        variants={staggerContainer}
                        className="mt-12 md:mt-18 lg:mt-30 scroll-mt-28 sm:scroll-mt-36"
                    >
                        {/* Header: Badge Pill + Title & Subtitle */}
                        <div className="mb-10 sm:mb-12 md:mb-16">
                            <motion.div variants={fadeInUp} className="mb-4 sm:mb-5">
                                <span className="inline-flex items-center justify-center px-6 py-2 rounded-full border border-neutral-600/70 text-[#2A2B2A] text-xs sm:text-sm font-medium bg-white shadow-sm hover:border-neutral-900 transition-colors">
                                    {data?.values_badge || "Valores"}
                                </span>
                            </motion.div>

                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-10 lg:gap-16">
                                <motion.div variants={fadeInUp} className="max-w-xl">
                                    <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-[46px] font-bold text-[#2A2B2A] tracking-tight leading-[1.15]">
                                        <TextWithHighlight
                                            text={
                                                data?.values_title ||
                                                values?.title ||
                                                "Lo que guía cada decisión"
                                            }
                                        />
                                    </h2>
                                </motion.div>

                                <motion.div
                                    variants={fadeInUp}
                                    className="md:max-w-md lg:max-w-lg md:text-left"
                                >
                                    <p className="text-sm sm:text-base md:text-[17px] text-[#666666] leading-relaxed font-normal">
                                        {data?.values_subtitle ||
                                            values?.description?.replace(/<[^>]*>/g, "") ||
                                            "Seis principios que aplicamos desde que elegimos un producto hasta mucho después de que llega a tu casa."}
                                    </p>
                                </motion.div>
                            </div>
                        </div>

                        {/* Value Cards Grid (Benefits) */}
                        <motion.div
                            variants={staggerContainer}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8"
                        >
                            {benefitsList.map((card, idx) => (
                                <motion.div
                                    key={card.id || `benefit-${idx}`}
                                    variants={fadeInUp}
                                    whileHover={{ y: -5, transition: { duration: 0.25 } }}
                                    className="group relative flex flex-col justify-between p-8 sm:p-9 lg:p-10 rounded-[2rem] bg-[#FAF8F4] hover:bg-[#F6F3EC] border border-transparent hover:border-[#E8E2D5] transition-all duration-300 shadow-none hover:shadow-lg min-h-[250px] sm:min-h-[270px]"
                                >
                                    <div>
                                        {/* Icon badge with image or down arrow fallback, and custom bg_color */}
                                        <div
                                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 mb-7 sm:mb-8 shadow-sm overflow-hidden ${
                                                card.bg_color
                                                    ? ""
                                                    : "bg-[#D4A359] group-hover:bg-[#c79449]"
                                            }`}
                                            style={card.bg_color ? { backgroundColor: card.bg_color } : undefined}
                                        >
                                            {card.image ? (
                                                <>
                                                    <img
                                                        src={`/storage/images/benefit/${card.image}`}
                                                        alt={card.title}
                                                        className="w-5 h-5 sm:w-6 sm:h-6 object-contain transition-transform duration-300 group-hover:scale-110"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = "none";
                                                            const fallback = e.currentTarget.nextElementSibling;
                                                            if (fallback) fallback.style.display = "block";
                                                        }}
                                                    />
                                                    <svg
                                                        className="fallback-arrow hidden w-4 h-4 text-white transition-transform duration-300 group-hover:translate-y-0.5"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        aria-hidden="true"
                                                    >
                                                        <path d="M12 5v14M19 12l-7 7-7-7" />
                                                    </svg>
                                                </>
                                            ) : (
                                                <svg
                                                    className="w-4 h-4 text-white transition-transform duration-300 group-hover:translate-y-0.5"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M12 5v14M19 12l-7 7-7-7" />
                                                </svg>
                                            )}
                                        </div>

                                        {/* Card Title */}
                                        <h3 className="text-xl sm:text-2xl font-bold text-[#2A2B2A] tracking-tight mb-3 sm:mb-3.5">
                                            {card.title}
                                        </h3>

                                        {/* Card Description */}
                                        <p className="text-xs sm:text-sm md:text-[14.5px] text-[#666666] leading-relaxed font-normal">
                                            {card.description}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    </motion.section>
                )}
            </div>
        </section>
    );
};

export default AboutLarbis;
