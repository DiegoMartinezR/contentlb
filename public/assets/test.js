import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
const SliderLarBis = ({ items = [], data = {}, generals = [] }) => {
  const renderTitle = (text) => {
    if (!text) return "";
    const parts = text.split(/(\*[^*]+\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("*") && part.endsWith("*")) {
        return /* @__PURE__ */ React.createElement(
          "span",
          {
            key: index,
            className: "bg-white/10 text-white backdrop-blur-md px-3 py-0.5 rounded-md inline-block border border-white/20 mx-1"
          },
          part.slice(1, -1)
        );
      }
      return /* @__PURE__ */ React.createElement(React.Fragment, { key: index }, part);
    });
  };
  const renderSubtitle = (description) => {
    if (!description) return null;
    if (description.includes("|")) {
      const [brand, ...rest] = description.split("|");
      const product = rest.join("|").trim();
      return /* @__PURE__ */ React.createElement("div", { className: "inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-white drop-shadow-md" }, /* @__PURE__ */ React.createElement("span", { className: "font-['Epilogue',sans-serif] font-bold text-white text-lg sm:text-xl md:text-2xl tracking-wider uppercase" }, brand.trim()), /* @__PURE__ */ React.createElement("span", { className: "text-white/40 font-light text-base sm:text-lg md:text-xl px-1 sm:px-1.5" }, "|"), /* @__PURE__ */ React.createElement("span", { className: "font-['Epilogue',sans-serif] font-light text-white/95 text-base sm:text-lg md:text-xl tracking-wide" }, product));
    }
    return /* @__PURE__ */ React.createElement("p", { className: "font-['Epilogue',sans-serif] font-light text-white/95 text-base sm:text-lg md:text-xl leading-relaxed max-w-2xl mx-auto drop-shadow-md tracking-wide" }, description);
  };
  const hasAnimation = data?.animation_slider === "true" || data?.animation_slider === "si" || data?.animation_slider === true;
  const imageVariants = hasAnimation ? {
    initial: { scale: 1, opacity: 1 },
    animate: {
      scale: [1, 1.08, 1],
      transition: {
        duration: 20,
        repeat: Infinity,
        repeatType: "loop",
        ease: "easeInOut"
      }
    },
    exit: { opacity: 0.6, transition: { duration: 0.4 } }
  } : {
    initial: { scale: 1, opacity: 1 },
    animate: { scale: 1, opacity: 1 },
    exit: { opacity: 0.6, transition: { duration: 0.3 } }
  };
  const titleVariants = {
    initial: { opacity: 0, y: 35 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }
    },
    exit: { opacity: 0, y: -20, transition: { duration: 0.25 } }
  };
  const descriptionVariants = {
    initial: { opacity: 0, y: 25 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }
    },
    exit: { opacity: 0, y: -15, transition: { duration: 0.2 } }
  };
  const buttonsVariants = {
    initial: { opacity: 0, y: 20, scale: 0.96 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.6, delay: 0.65, ease: [0.22, 1, 0.36, 1] }
    },
    exit: { opacity: 0, y: 10, transition: { duration: 0.2 } }
  };
  const parseBool = (value, defaultValue = false) => {
    if (value === true || value === "true" || value === "si" || value === 1) return true;
    if (value === false || value === "false" || value === "no" || value === 0) return false;
    return defaultValue;
  };
  const infiniteLoop = parseBool(data?.infiniteLoop, true);
  const [currentIndex, setCurrentIndex] = useState(1);
  const sliderRef = useRef(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const currentTranslate = useRef(0);
  const defaultHeroImage = "/assets/img/backgrounds/sliders/larbis_hero_bedroom.jpg";
  const sortedItems = items?.length > 0 ? [...items].sort((a, b) => (a.order_index || 0) - (b.order_index || 0)) : [
    {
      name: "Mayor poder de purificaci\xF3n para proteger el bienestar de tu familia",
      description: "WINIX | Purificador de Aire T500 Wifi",
      bg_image: defaultHeroImage,
      button_text: "Comprar",
      button_link: "/tienda"
    }
  ];
  const duplicatedItems = [
    sortedItems[sortedItems.length - 1],
    ...sortedItems,
    sortedItems[0]
  ];
  const showPagination = parseBool(data?.showPagination, true) && sortedItems.length > 1;
  const showNavigation = parseBool(data?.showNavigation, true) && sortedItems.length > 1;
  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % duplicatedItems.length);
  };
  const prevSlide = () => {
    setCurrentIndex((prev) => prev === 0 ? duplicatedItems.length - 1 : prev - 1);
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
    if (sliderRef.current) sliderRef.current.style.transition = "none";
  };
  const handleTouchMove = (e) => {
    if (!isDragging.current) return;
    const deltaX = e.touches[0].pageX - startX.current;
    currentTranslate.current = -currentIndex * 100 + deltaX / window.innerWidth * 100;
    if (sliderRef.current) {
      sliderRef.current.style.transform = `translateX(${currentTranslate.current}%)`;
    }
  };
  const handleTouchEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (!sliderRef.current) return;
    sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
    const deltaX = Math.abs((currentTranslate.current + currentIndex * 100) * (window.innerWidth / 100));
    if (deltaX > 30) {
      if (currentTranslate.current > -currentIndex * 100) {
        prevSlide();
      } else {
        nextSlide();
      }
    } else {
      sliderRef.current.style.transform = `translateX(-${currentIndex * 100}%)`;
    }
  };
  const handleMouseDown = (e) => {
    if (isEventOnButtonOrLink(e)) return;
    isDragging.current = true;
    startX.current = e.pageX;
    if (sliderRef.current) sliderRef.current.style.transition = "none";
    e.preventDefault();
  };
  const handleMouseMove = (e) => {
    if (!isDragging.current) return;
    e.preventDefault();
    const deltaX = e.pageX - startX.current;
    currentTranslate.current = -currentIndex * 100 + deltaX / window.innerWidth * 100;
    if (sliderRef.current) {
      sliderRef.current.style.transform = `translateX(${currentTranslate.current}%)`;
    }
  };
  const handleMouseUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (!sliderRef.current) return;
    sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
    const deltaX = Math.abs((currentTranslate.current + currentIndex * 100) * (window.innerWidth / 100));
    if (deltaX > 40) {
      if (currentTranslate.current > -currentIndex * 100) {
        prevSlide();
      } else {
        nextSlide();
      }
    } else {
      sliderRef.current.style.transform = `translateX(-${currentIndex * 100}%)`;
    }
    currentTranslate.current = 0;
  };
  useEffect(() => {
    if (!infiniteLoop || sortedItems.length <= 1) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 7e3);
    return () => clearInterval(interval);
  }, [currentIndex, infiniteLoop, sortedItems.length]);
  useEffect(() => {
    if (currentIndex === 0) {
      setTimeout(() => {
        if (sliderRef.current) sliderRef.current.style.transition = "none";
        setCurrentIndex(duplicatedItems.length - 2);
        requestAnimationFrame(() => {
          if (sliderRef.current) {
            sliderRef.current.style.transform = `translateX(-${(duplicatedItems.length - 2) * 100}%)`;
            setTimeout(() => {
              if (sliderRef.current) sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
            }, 50);
          }
        });
      }, 500);
    } else if (currentIndex === duplicatedItems.length - 1) {
      setTimeout(() => {
        if (sliderRef.current) sliderRef.current.style.transition = "none";
        setCurrentIndex(1);
        requestAnimationFrame(() => {
          if (sliderRef.current) {
            sliderRef.current.style.transform = `translateX(-100%)`;
            setTimeout(() => {
              if (sliderRef.current) sliderRef.current.style.transition = "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)";
            }, 50);
          }
        });
      }, 500);
    }
  }, [currentIndex, duplicatedItems.length]);
  return /* @__PURE__ */ React.createElement(
    "section",
    {
      id: data?.element_id || null,
      className: `relative w-full mx-auto overflow-hidden select-none ${data?.class_slider_section || ""}`,
      style: { fontFamily: "'Epilogue', sans-serif" }
    },
    /* @__PURE__ */ React.createElement("style", null, `@import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,300;1,400;1,700&display=swap');`),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "overflow-hidden relative cursor-grab active:cursor-grabbing",
        onMouseDown: handleMouseDown,
        onMouseMove: handleMouseMove,
        onMouseUp: handleMouseUp,
        onMouseLeave: handleMouseUp,
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd
      },
      /* @__PURE__ */ React.createElement(
        "div",
        {
          ref: sliderRef,
          className: "flex w-full h-[88vh] sm:h-screen min-h-[620px] max-h-[1050px]",
          style: {
            transform: `translateX(-${currentIndex * 100}%)`,
            transition: "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)"
          }
        },
        duplicatedItems.map((item, index) => {
          const desktopImgSrc = item.bg_image ? item.bg_image.startsWith("http") || item.bg_image.startsWith("/") ? item.bg_image : `/storage/images/slider/${item.bg_image}` : defaultHeroImage;
          const mobileImgSrc = item.bg_image_mobile ? item.bg_image_mobile.startsWith("http") || item.bg_image_mobile.startsWith("/") ? item.bg_image_mobile : `/storage/images/slider/${item.bg_image_mobile}` : desktopImgSrc;
          return /* @__PURE__ */ React.createElement(
            "div",
            {
              key: `slide-larbis-${index}`,
              className: "w-full flex-shrink-0 relative h-full flex items-center justify-center overflow-hidden"
            },
            /* @__PURE__ */ React.createElement(AnimatePresence, null, currentIndex === index && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
              motion.img,
              {
                key: `image-desktop-${index}`,
                src: desktopImgSrc,
                alt: item.name || "Hero Slider LarBis",
                className: "hidden md:block absolute inset-0 w-full h-full object-cover object-center z-0",
                variants: imageVariants,
                initial: "initial",
                animate: "animate",
                exit: "exit",
                onError: (e) => {
                  e.target.onerror = null;
                  e.target.src = defaultHeroImage;
                }
              }
            ), /* @__PURE__ */ React.createElement(
              motion.img,
              {
                key: `image-mobile-${index}`,
                src: mobileImgSrc,
                alt: item.name || "Hero Slider LarBis",
                className: "block md:hidden absolute inset-0 w-full h-full object-cover object-center z-0",
                variants: imageVariants,
                initial: "initial",
                animate: "animate",
                exit: "exit",
                onError: (e) => {
                  e.target.onerror = null;
                  e.target.src = defaultHeroImage;
                }
              }
            ))),
            item.show_overlay !== false && item.show_overlay !== 0 && item.show_overlay !== "0" && item.show_overlay !== "false" ? /* @__PURE__ */ React.createElement(
              "div",
              {
                className: "absolute inset-0 z-10 pointer-events-none",
                style: {
                  background: item.overlay_color || item.overlay_opacity || item.overlay_direction ? `linear-gradient(${item.overlay_direction === "to-r" ? "to right" : item.overlay_direction === "to-l" ? "to left" : item.overlay_direction === "to-t" ? "to top" : item.overlay_direction === "to-b" ? "to bottom" : item.overlay_direction === "to-tr" ? "to top right" : item.overlay_direction === "to-tl" ? "to top left" : item.overlay_direction === "to-br" ? "to bottom right" : item.overlay_direction === "to-bl" ? "to bottom left" : "to bottom"}, ${item.overlay_color || "#000000"}${Math.round((item.overlay_opacity ?? 45) * 2.55).toString(16).padStart(2, "0")}, transparent)` : void 0
                }
              },
              !item.overlay_color && !item.overlay_opacity && !item.overlay_direction && /* @__PURE__ */ React.createElement("div", { className: "absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 via-50% to-transparent pointer-events-none" })
            ) : null,
            /* @__PURE__ */ React.createElement("div", { className: "relative z-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full h-full flex flex-col items-center justify-start pt-32 sm:pt-36 md:pt-40 lg:pt-44 pb-20 text-center" }, /* @__PURE__ */ React.createElement(AnimatePresence, { mode: "wait" }, currentIndex === index && /* @__PURE__ */ React.createElement("div", { className: "flex flex-col items-center justify-center space-y-4 sm:space-y-6 w-full max-w-4xl mx-auto" }, /* @__PURE__ */ React.createElement(
              motion.h1,
              {
                variants: titleVariants,
                initial: "initial",
                animate: "animate",
                exit: "exit",
                className: "font-['Epilogue',sans-serif] font-bold text-3xl sm:text-4xl md:text-5xl lg:text-[54px] xl:text-[58px] text-white text-center leading-[1.18] sm:leading-[1.12] tracking-tight drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)]",
                style: {
                  color: item.title_color || "#FFFFFF"
                }
              },
              renderTitle(item.name || "Mayor poder de purificaci\xF3n para proteger el bienestar de tu familia")
            ), (item.description || item.subtitle) && /* @__PURE__ */ React.createElement(
              motion.div,
              {
                variants: descriptionVariants,
                initial: "initial",
                animate: "animate",
                exit: "exit",
                className: "w-full flex justify-center pt-0.5 sm:pt-1"
              },
              renderSubtitle(item.description || item.subtitle)
            ), (item.button_text || item.secondary_button_text || !item.button_text && !item.secondary_button_text) && /* @__PURE__ */ React.createElement(
              motion.div,
              {
                variants: buttonsVariants,
                initial: "initial",
                animate: "animate",
                exit: "exit",
                className: "flex flex-wrap items-center justify-center gap-3.5 sm:gap-4 pt-3 sm:pt-4 w-full"
              },
              /* @__PURE__ */ React.createElement(
                "a",
                {
                  href: item.button_link || "/tienda",
                  target: item.button_new_tab ? "_blank" : "_self",
                  rel: item.button_new_tab ? "noopener noreferrer" : void 0,
                  className: "inline-flex items-center justify-center font-['Epilogue',sans-serif] font-medium text-white text-base sm:text-lg bg-[#2c2d30]/95 hover:bg-[#1a1b1d] px-9 py-2.5 sm:px-11 sm:py-3 rounded-[8px] sm:rounded-[8px] shadow-md shadow-black/25 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 border border-white/10 backdrop-blur-sm cursor-pointer"
                },
                /* @__PURE__ */ React.createElement("span", null, item.button_text || "Comprar")
              ),
              item.secondary_button_text && /* @__PURE__ */ React.createElement(
                "a",
                {
                  href: item.secondary_button_link || "/explorar",
                  target: item.secondary_button_new_tab ? "_blank" : "_self",
                  rel: item.secondary_button_new_tab ? "noopener noreferrer" : void 0,
                  className: "inline-flex items-center justify-center font-['Epilogue',sans-serif] font-light text-white text-base sm:text-lg bg-black/25 hover:bg-black/40 px-8 py-2.5 sm:px-9 sm:py-3 rounded-[8px] border border-white/25 hover:border-white/40 backdrop-blur-md transition-all duration-200 shadow-sm cursor-pointer"
                },
                /* @__PURE__ */ React.createElement("span", null, item.secondary_button_text)
              )
            ))))
          );
        })
      )
    ),
    showNavigation && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: prevSlide,
        "aria-label": "Anterior Slide",
        className: "absolute top-1/2 left-4 sm:left-6 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-black/20 hover:bg-black/40 text-white/90 hover:text-white backdrop-blur-md border border-white/10 transition-all duration-200 hover:scale-110 active:scale-95 shadow-md"
      },
      /* @__PURE__ */ React.createElement(ChevronLeft, { size: 22 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: nextSlide,
        "aria-label": "Siguiente Slide",
        className: "absolute top-1/2 right-4 sm:right-6 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-black/20 hover:bg-black/40 text-white/90 hover:text-white backdrop-blur-md border border-white/10 transition-all duration-200 hover:scale-110 active:scale-95 shadow-md"
      },
      /* @__PURE__ */ React.createElement(ChevronRight, { size: 22 })
    )),
    showPagination && /* @__PURE__ */ React.createElement("div", { className: "absolute bottom-6 sm:bottom-8 inset-x-0 z-30 flex items-center justify-center gap-2" }, sortedItems.map((_, idx) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: `dot-larbis-${idx}`,
        onClick: () => setCurrentIndex(idx + 1),
        className: `h-2 rounded-full transition-all duration-300 ${currentIndex === idx + 1 ? "w-7 bg-white shadow-sm" : "w-2 bg-white/40 hover:bg-white/70"}`,
        "aria-label": `Ir al slide ${idx + 1}`
      }
    )))
  );
};
export default SliderLarBis;
