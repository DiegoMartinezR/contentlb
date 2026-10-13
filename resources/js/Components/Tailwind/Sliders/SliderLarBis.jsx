import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const SliderLarBis = ({ items = [], data = {}, generals = [] }) => {
    // Helper to format title: handles line breaks (via newlines, <br>, or '|'), asterisks (*texto*) as italic font-medium, and normal as font-semibold
    const renderTitle = (text) => {
        if (!text) return "";
        // Normalizar saltos de línea y símbolos de corte
        const normalized = String(text)
            .replace(/<br\s*\/?>/gi, "\n")
            .replace(/\\n/g, "\n");

        // Dividir por saltos de línea (\n), separador '|' o '//'
        const rawLines = normalized.split(/\r?\n|(?:\s*\|\s*)|\/\//g);
        const lines = rawLines.length > 1 ? rawLines.filter((l) => l.trim().length > 0) : rawLines;

        return lines.map((line, lineIdx) => {
            const parts = line.split(/(\*[^*]+\*)/g);
            return (
                <span key={`line-${lineIdx}`} className="block">
                    {parts.map((part, index) => {
                        if (part.startsWith("*") && part.endsWith("*")) {
                            return (
                                <span
                                    key={`part-${index}`}
                                    className="italic font-medium inline"
                                >
                                    {part.slice(1, -1)}
                                </span>
                            );
                        }
                        return (
                            <span key={`part-${index}`} className="not-italic font-semibold inline">
                                {part}
                            </span>
                        );
                    })}
                </span>
            );
        });
    };

    // Helper for customizable horizontal and vertical alignment of content
    const getAlignmentClasses = (hAlign, vAlign) => {
        // Horizontal alignment (izquierda, centro, derecha)
        let hContainer = "items-center text-center";
        let hInner = "items-center text-center mx-auto";
        let hTitle = "text-center";
        let hSubtitle = "justify-center text-center";
        let hButtons = "justify-center";

        if (hAlign === "left" || hAlign === "izquierda") {
            hContainer = "items-start text-left";
            hInner = "items-start text-left mr-auto";
            hTitle = "text-left";
            hSubtitle = "justify-start text-left";
            hButtons = "justify-start";
        } else if (hAlign === "right" || hAlign === "derecha") {
            hContainer = "items-end text-right";
            hInner = "items-end text-right ml-auto";
            hTitle = "text-right";
            hSubtitle = "justify-end text-right";
            hButtons = "justify-end";
        }

        // Vertical alignment (arriba, medio, abajo)
        let vContainer = "justify-center py-16 sm:py-20 md:py-24";

        if (vAlign === "top" || vAlign === "arriba") {
            vContainer = "justify-start pt-24 sm:pt-28 md:pt-32 pb-16";
        } else if (vAlign === "bottom" || vAlign === "abajo") {
            vContainer = "justify-end pb-24 sm:pb-28 md:pb-32 pt-16";
        }

        return {
            hContainer,
            hInner,
            hTitle,
            hSubtitle,
            hButtons,
            vContainer,
        };
    };

    // Helper to render subtitle/paragraph with Epilogue Light and optional brand divider (Brand | Product)
    const renderSubtitle = (description) => {
        if (!description) return null;
        if (description.includes("|")) {
            const [brand, ...rest] = description.split("|");
            const product = rest.join("|").trim();
            return (
                <div className="inline-flex flex-wrap items-center gap-1.5 sm:gap-2 text-white drop-shadow-md">
                    <span className="font-['Epilogue',sans-serif] font-bold text-white text-lg sm:text-xl md:text-2xl tracking-wider uppercase">
                        {brand.trim()}
                    </span>
                    <span className="text-white/40 font-light text-base sm:text-lg md:text-xl px-1 sm:px-1.5">
                        |
                    </span>
                    <span className="font-['Epilogue',sans-serif] font-light text-white/95 text-base sm:text-lg md:text-xl tracking-wide">
                        {product}
                    </span>
                </div>
            );
        }

        return (
            <p className="font-['Epilogue',sans-serif] font-light text-white/95 text-base sm:text-lg md:text-xl leading-relaxed w-full drop-shadow-md tracking-wide">
                {description}
            </p>
        );
    };

    const hasAnimation =
        data?.animation_slider === "true" ||
        data?.animation_slider === "si" ||
        data?.animation_slider === true;

    const imageVariants = hasAnimation
        ? {
            initial: { scale: 1, opacity: 1 },
            animate: {
                scale: [1, 1.08, 1],
                transition: {
                    duration: 20,
                    repeat: Infinity,
                    repeatType: "loop",
                    ease: "easeInOut",
                },
            },
            exit: { opacity: 0.6, transition: { duration: 0.4 } },
        }
        : {
            initial: { scale: 1, opacity: 1 },
            animate: { scale: 1, opacity: 1 },
            exit: { opacity: 0.6, transition: { duration: 0.3 } },
        };

    const titleVariants = {
        initial: { opacity: 0, y: 35 },
        animate: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] },
        },
        exit: { opacity: 0, y: -20, transition: { duration: 0.25 } },
    };

    const descriptionVariants = {
        initial: { opacity: 0, y: 25 },
        animate: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] },
        },
        exit: { opacity: 0, y: -15, transition: { duration: 0.2 } },
    };

    const buttonsVariants = {
        initial: { opacity: 0, y: 20, scale: 0.96 },
        animate: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { duration: 0.6, delay: 0.65, ease: [0.22, 1, 0.36, 1] },
        },
        exit: { opacity: 0, y: 10, transition: { duration: 0.2 } },
    };

    const parseBool = (value, defaultValue = false) => {
        if (value === true || value === "true" || value === "si" || value === 1) return true;
        if (value === false || value === "false" || value === "no" || value === 0) return false;
        return defaultValue;
    };

    const infiniteLoop = parseBool(data?.infiniteLoop, true);

    const [currentIndex, setCurrentIndex] = useState(1);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const sliderRef = useRef(null);
    const isDragging = useRef(false);
    const startX = useRef(0);
    const currentTranslate = useRef(0);

    const defaultHeroImage = "/assets/img/backgrounds/sliders/larbis_hero_bedroom.jpg";

    const sortedItems =
        items?.length > 0
            ? [...items].sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
            : [
                {
                    name: "Mayor poder de purificación para proteger el bienestar de tu familia",
                    description: "WINIX | Purificador de Aire T500 Wifi",
                    bg_image: defaultHeroImage,
                    button_text: "Comprar",
                    button_link: "/tienda",
                },
            ];

    const duplicatedItems = [
        sortedItems[sortedItems.length - 1],
        ...sortedItems,
        sortedItems[0],
    ];

    const showPagination = parseBool(data?.showPagination, true) && sortedItems.length > 1;
    const showNavigation = parseBool(data?.showNavigation, true) && sortedItems.length > 1;

    const nextSlide = () => {
        setIsTransitioning(true);
        setCurrentIndex((prev) => (prev + 1) % duplicatedItems.length);
    };

    const prevSlide = () => {
        setIsTransitioning(true);
        setCurrentIndex((prev) => (prev === 0 ? duplicatedItems.length - 1 : prev - 1));
    };

    const isEventOnButtonOrLink = (e) => {
        let el = e.target;
        while (el) {
            if (el.tagName === "A" || el.tagName === "BUTTON") return true;
            el = el.parentElement;
        }
        return false;
    };

    const handleTouchStart = (e) => {
        if (isEventOnButtonOrLink(e)) return;
        isDragging.current = true;
        startX.current = e.touches[0].pageX;
        setIsTransitioning(false);
        if (sliderRef.current) sliderRef.current.style.transition = "none";
    };

    const handleTouchMove = (e) => {
        if (!isDragging.current) return;
        const deltaX = e.touches[0].pageX - startX.current;
        currentTranslate.current = -currentIndex * 100 + (deltaX / window.innerWidth) * 100;
        if (sliderRef.current) {
            sliderRef.current.style.transform = `translateX(${currentTranslate.current}%)`;
        }
    };

    const handleTouchEnd = () => {
        if (!isDragging.current) return;
        isDragging.current = false;
        setIsTransitioning(true);
        if (sliderRef.current) {
            sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
        }
        const deltaX = Math.abs((currentTranslate.current + currentIndex * 100) * (window.innerWidth / 100));
        if (deltaX > 30) {
            if (currentTranslate.current > -currentIndex * 100) {
                prevSlide();
            } else {
                nextSlide();
            }
        } else {
            if (sliderRef.current) {
                sliderRef.current.style.transform = `translateX(-${currentIndex * 100}%)`;
            }
        }
        currentTranslate.current = 0;
    };

    const handleMouseDown = (e) => {
        if (isEventOnButtonOrLink(e)) return;
        isDragging.current = true;
        startX.current = e.pageX;
        setIsTransitioning(false);
        if (sliderRef.current) sliderRef.current.style.transition = "none";
        e.preventDefault();
    };

    const handleMouseMove = (e) => {
        if (!isDragging.current) return;
        e.preventDefault();
        const deltaX = e.pageX - startX.current;
        currentTranslate.current = -currentIndex * 100 + (deltaX / window.innerWidth) * 100;
        if (sliderRef.current) {
            sliderRef.current.style.transform = `translateX(${currentTranslate.current}%)`;
        }
    };

    const handleMouseUp = () => {
        if (!isDragging.current) return;
        isDragging.current = false;
        setIsTransitioning(true);
        if (sliderRef.current) {
            sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
        }
        const deltaX = Math.abs((currentTranslate.current + currentIndex * 100) * (window.innerWidth / 100));
        if (deltaX > 40) {
            if (currentTranslate.current > -currentIndex * 100) {
                prevSlide();
            } else {
                nextSlide();
            }
        } else {
            if (sliderRef.current) {
                sliderRef.current.style.transform = `translateX(-${currentIndex * 100}%)`;
            }
        }
        currentTranslate.current = 0;
    };

    // Autoplay interval with tab visibility detection (pauses when tab is hidden)
    useEffect(() => {
        if (!infiniteLoop || sortedItems.length <= 1) return;

        let interval = null;

        const startTimer = () => {
            if (interval) clearInterval(interval);
            interval = setInterval(() => {
                nextSlide();
            }, 7000);
        };

        const stopTimer = () => {
            if (interval) {
                clearInterval(interval);
                interval = null;
            }
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                stopTimer();
            } else {
                startTimer();
            }
        };

        if (!document.hidden) {
            startTimer();
        }

        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            stopTimer();
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [currentIndex, infiniteLoop, sortedItems.length]);

    // Handle seamless infinite loop jump at boundaries
    useEffect(() => {
        let timeout;
        if (currentIndex === 0) {
            timeout = setTimeout(() => {
                setIsTransitioning(false);
                setCurrentIndex(duplicatedItems.length - 2);
            }, 500);
        } else if (currentIndex === duplicatedItems.length - 1) {
            timeout = setTimeout(() => {
                setIsTransitioning(false);
                setCurrentIndex(1);
            }, 500);
        }

        return () => {
            if (timeout) clearTimeout(timeout);
        };
    }, [currentIndex, duplicatedItems.length]);

    // Re-enable CSS transition after teleportation
    useEffect(() => {
        if (!isTransitioning) {
            const timer = setTimeout(() => {
                setIsTransitioning(true);
            }, 50);
            return () => clearTimeout(timer);
        }
    }, [isTransitioning]);

    return (
        <section
            id={data?.element_id || null}
            className={`relative w-full mx-auto overflow-hidden select-none ${data?.class_slider_section || ""}`}
            style={{ fontFamily: "'Epilogue', sans-serif" }}
        >
            {/* Inline import for Google Font Epilogue to ensure immediate rendering in all environments */}
            <style>
                {`@import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,300;1,400;1,700&display=swap');`}
            </style>

            <div
                className="overflow-hidden relative cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                <div
                    ref={sliderRef}
                    className="flex w-full h-[88vh] sm:h-screen min-h-[620px] max-h-[1050px]"
                    style={{
                        transform: `translateX(-${currentIndex * 100}%)`,
                        transition: isTransitioning
                            ? "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)"
                            : "none",
                    }}
                >
                    {duplicatedItems.map((item, index) => {
                        const desktopImgSrc = item.bg_image
                            ? (item.bg_image.startsWith("http") || item.bg_image.startsWith("/")
                                ? item.bg_image
                                : `/storage/images/slider/${item.bg_image}`)
                            : defaultHeroImage;

                        const mobileImgSrc = item.bg_image_mobile
                            ? (item.bg_image_mobile.startsWith("http") || item.bg_image_mobile.startsWith("/")
                                ? item.bg_image_mobile
                                : `/storage/images/slider/${item.bg_image_mobile}`)
                            : desktopImgSrc;

                        return (
                            <div
                                key={`slide-larbis-${index}`}
                                className="w-full flex-shrink-0 relative h-full flex items-center justify-center overflow-hidden"
                            >
                                {/* Slide Background Image - Persistent on every slide to avoid blank flashes */}
                                <motion.img
                                    key={`image-desktop-${index}`}
                                    src={desktopImgSrc}
                                    alt={item.name || "Hero Slider LarBis"}
                                    className="hidden md:block absolute inset-0 w-full h-full object-cover object-center z-0 select-none pointer-events-none"
                                    animate={
                                        hasAnimation && currentIndex === index
                                            ? { scale: [1, 1.08, 1] }
                                            : { scale: 1 }
                                    }
                                    transition={
                                        hasAnimation && currentIndex === index
                                            ? {
                                                duration: 20,
                                                repeat: Infinity,
                                                repeatType: "loop",
                                                ease: "easeInOut",
                                            }
                                            : { duration: 0.5 }
                                    }
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = defaultHeroImage;
                                    }}
                                />
                                <motion.img
                                    key={`image-mobile-${index}`}
                                    src={mobileImgSrc}
                                    alt={item.name || "Hero Slider LarBis"}
                                    className="block md:hidden absolute inset-0 w-full h-full object-cover object-center z-0 select-none pointer-events-none"
                                    animate={
                                        hasAnimation && currentIndex === index
                                            ? { scale: [1, 1.08, 1] }
                                            : { scale: 1 }
                                    }
                                    transition={
                                        hasAnimation && currentIndex === index
                                            ? {
                                                duration: 20,
                                                repeat: Infinity,
                                                repeatType: "loop",
                                                ease: "easeInOut",
                                            }
                                            : { duration: 0.5 }
                                    }
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = defaultHeroImage;
                                    }}
                                />

                                {/* Subtle Modern Gradient Overlay */}
                                {item.show_overlay !== false && item.show_overlay !== 0 && item.show_overlay !== "0" && item.show_overlay !== "false" ? (
                                    <div
                                        className="absolute inset-0 z-10 pointer-events-none"
                                        style={{
                                            background: (item.overlay_color || item.overlay_opacity || item.overlay_direction)
                                                ? `linear-gradient(${item.overlay_direction === "to-r"
                                                    ? "to right"
                                                    : item.overlay_direction === "to-l"
                                                        ? "to left"
                                                        : item.overlay_direction === "to-t"
                                                            ? "to top"
                                                            : item.overlay_direction === "to-b"
                                                                ? "to bottom"
                                                                : item.overlay_direction === "to-tr"
                                                                    ? "to top right"
                                                                    : item.overlay_direction === "to-tl"
                                                                        ? "to top left"
                                                                        : item.overlay_direction === "to-br"
                                                                            ? "to bottom right"
                                                                            : item.overlay_direction === "to-bl"
                                                                                ? "to bottom left"
                                                                                : "to bottom"
                                                }, ${item.overlay_color || "#000000"}${Math.round((item.overlay_opacity ?? 45) * 2.55).toString(16).padStart(2, "0")}, transparent)`
                                                : undefined,
                                        }}
                                    >
                                        {!item.overlay_color && !item.overlay_opacity && !item.overlay_direction && (
                                            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 via-50% to-black/20 pointer-events-none" />
                                        )}
                                    </div>
                                ) : null}

                                {/* Hero Content Container (Customizable alignment horizontally and vertically) */}
                                {(() => {
                                    const hAlign = item.content_align || item.text_align || data?.content_align || "center";
                                    const vAlign = item.vertical_align || item.content_position || data?.vertical_align || "middle";
                                    const widthValue = item.content_width || data?.content_width || "max-w-4xl";

                                    // Dynamic width classes
                                    const widthClasses = {
                                        "max-w-[380px]": "max-w-[380px]",
                                        "max-w-[430px]": "max-w-[430px]",
                                        "max-w-[540px]": "max-w-[540px]",
                                        "380": "max-w-[380px]",
                                        "430": "max-w-[430px]",
                                        "540": "max-w-[540px]",
                                        "max-w-xl": "max-w-xl",
                                        "max-w-2xl": "max-w-2xl",
                                        "max-w-3xl": "max-w-3xl",
                                        "max-w-4xl": "max-w-4xl",
                                        "max-w-5xl": "max-w-5xl",
                                        "max-w-6xl": "max-w-6xl",
                                        "max-w-7xl": "max-w-7xl",
                                        "max-w-full": "max-w-full",
                                    };
                                    const contentWidth = widthClasses[widthValue] || widthValue || "max-w-4xl";
                                    const customInlineStyle =
                                        contentWidth === "max-w-[380px]" || widthValue === "380"
                                            ? { maxWidth: "380px" }
                                            : contentWidth === "max-w-[430px]" || widthValue === "430"
                                            ? { maxWidth: "430px" }
                                            : contentWidth === "max-w-[540px]" || widthValue === "540"
                                            ? { maxWidth: "540px" }
                                            : {};
                                    const align = getAlignmentClasses(hAlign, vAlign);

                                    return (
                                        <div className={`relative z-20 max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-[5%] w-full h-full flex flex-col ${align.vContainer} ${align.hContainer}`}>
                                            <AnimatePresence mode="wait">
                                                {currentIndex === index && (
                                                    <div
                                                        className={`flex flex-col ${align.hInner} space-y-4 sm:space-y-6 w-full ${contentWidth}`}
                                                        style={customInlineStyle}
                                                    >
                                                        {/* Hero Title: Epilogue SemiBold */}
                                                        <motion.h1
                                                            variants={titleVariants}
                                                            initial="initial"
                                                            animate="animate"
                                                            exit="exit"
                                                            className={`font-['Epilogue',sans-serif] text-3xl sm:text-4xl md:text-5xl lg:text-[54px] xl:text-[58px] text-white ${align.hTitle} !leading-tight tracking-tight drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)]`}
                                                            style={{
                                                                color: item.title_color || "#FFFFFF",
                                                            }}
                                                        >
                                                            {renderTitle(item.name || "Mayor poder de purificación para proteger el bienestar de tu familia")}
                                                        </motion.h1>

                                                        {/* Hero Subtitle / Paragraph: Epilogue Light */}
                                                        {(item.description || item.subtitle) && (
                                                            <motion.div
                                                                variants={descriptionVariants}
                                                                initial="initial"
                                                                animate="animate"
                                                                exit="exit"
                                                                className={`w-full flex ${align.hSubtitle} pt-0.5 sm:pt-1`}
                                                            >
                                                                {renderSubtitle(item.description || item.subtitle)}
                                                            </motion.div>
                                                        )}

                                                        {/* Hero Button */}
                                                        {(item.button_text || item.secondary_button_text || (!item.button_text && !item.secondary_button_text)) && (
                                                            <motion.div
                                                                variants={buttonsVariants}
                                                                initial="initial"
                                                                animate="animate"
                                                                exit="exit"
                                                                className={`flex flex-wrap items-center ${align.hButtons} gap-3.5 sm:gap-4 pt-3 sm:pt-4 w-full`}
                                                            >
                                                                {/* Primary CTA Button */}
                                                                <a
                                                                    href={item.button_link || "/tienda"}
                                                                    target={item.button_new_tab ? "_blank" : "_self"}
                                                                    rel={item.button_new_tab ? "noopener noreferrer" : undefined}
                                                                    className="inline-flex items-center justify-center font-['Epilogue',sans-serif] font-semibold text-base sm:text-lg bg-[#664A34] text-[#F1D7BC] hover:bg-[#523b29] px-9 py-2.5 sm:px-11 sm:py-3 rounded-[8px] sm:rounded-[8px] shadow-md shadow-black/25 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 border border-[#F1D7BC]/20 backdrop-blur-sm cursor-pointer"
                                                                    style={{
                                                                        backgroundColor: item.button_bg_color || "#664A34",
                                                                        color: item.button_text_color || "#F1D7BC",
                                                                    }}
                                                                >
                                                                    <span>{item.button_text || "Comprar"}</span>
                                                                </a>

                                                                {/* Optional Secondary Button if configured */}
                                                                {item.secondary_button_text && (
                                                                    <a
                                                                        href={item.secondary_button_link || "/explorar"}
                                                                        target={item.secondary_button_new_tab ? "_blank" : "_self"}
                                                                        rel={item.secondary_button_new_tab ? "noopener noreferrer" : undefined}
                                                                        className="inline-flex items-center justify-center font-['Epilogue',sans-serif] font-semibold text-base sm:text-lg bg-[#664A34]/20 hover:bg-[#664A34]/40 text-[#F1D7BC] px-8 py-2.5 sm:px-9 sm:py-3 rounded-[8px] border border-[#F1D7BC]/30 hover:border-[#F1D7BC]/60 backdrop-blur-md transition-all duration-200 shadow-sm cursor-pointer"
                                                                    >
                                                                        <span>{item.secondary_button_text}</span>
                                                                    </a>
                                                                )}
                                                            </motion.div>
                                                        )}
                                                    </div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                })()}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Navigation Arrows (minimalist & glassmorphic) */}
            {showNavigation && (
                <>
                    <button
                        onClick={prevSlide}
                        aria-label="Anterior Slide"
                        className="absolute top-1/2 left-4 sm:left-6 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-black/20 hover:bg-black/40 text-white/90 hover:text-white backdrop-blur-md border border-white/10 transition-all duration-200 hover:scale-110 active:scale-95 shadow-md"
                    >
                        <ChevronLeft size={22} />
                    </button>
                    <button
                        onClick={nextSlide}
                        aria-label="Siguiente Slide"
                        className="absolute top-1/2 right-4 sm:right-6 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-black/20 hover:bg-black/40 text-white/90 hover:text-white backdrop-blur-md border border-white/10 transition-all duration-200 hover:scale-110 active:scale-95 shadow-md"
                    >
                        <ChevronRight size={22} />
                    </button>
                </>
            )}

            {/* Pagination Indicator Dots / Pills */}
            {showPagination && (
                <div className="absolute bottom-6 sm:bottom-8 inset-x-0 z-30 flex items-center justify-center gap-2">
                    {sortedItems.map((_, idx) => (
                        <button
                            key={`dot-larbis-${idx}`}
                            onClick={() => {
                                setIsTransitioning(true);
                                setCurrentIndex(idx + 1);
                            }}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                (currentIndex === idx + 1 ||
                                 (currentIndex === 0 && idx === sortedItems.length - 1) ||
                                 (currentIndex === duplicatedItems.length - 1 && idx === 0))
                                    ? "w-7 bg-white shadow-sm"
                                    : "w-2 bg-white/40 hover:bg-white/70"
                            }`}
                            aria-label={`Ir al slide ${idx + 1}`}
                        />
                    ))}
                </div>
            )}
        </section>
    );
};

export default SliderLarBis;
