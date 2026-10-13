import { useEffect, useRef, useState, useMemo } from "react";
import Global from "../../../Utils/Global";
import {
    CircleUser,
    DoorClosed,
    Search,
    ShoppingBag,
    Heart,
    XIcon,
    User,
    Settings,
    Home,
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    Tag,
    Star,
} from "lucide-react";
import CartModalSelector from "../Components/CartModalSelector";
import Logout from "../../../Actions/Logout";
import ProfileImage from "./Components/ProfileImage";
import { motion, AnimatePresence } from "framer-motion";
import { CurrencySymbol } from "../../../Utils/Number2Currency";
import TopBar from "../TopBar";
import tagsItemsRest from "../../../Utils/Services/tagsItemsRest";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import CardProductSearchLarBis from "../Products/Components/CardProductSearchLarBis";

const HeaderLarBis = ({
    items = [],
    data = {},
    cart = [],
    setCart,
    isUser,
    pages = [],
    generals = [],
    wishlistCount = 1,
}) => {
    const [modalOpen, setModalOpen] = useState(false);
    const [openMobileMenu, setOpenMobileMenu] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [search, setSearch] = useState("");
    const searchDropdownRef = useRef(null);
    const searchBarRef = useRef(null);
    const [wishlistItems, setWishlistItems] = useState({});
    const toggleWishlist = (id) => {
        setWishlistItems((prev) => ({ ...prev, [id]: !prev[id] }));
    };
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isFixed, setIsFixed] = useState(false);

    // Megamenu state para Tienda
    const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState(null);
    const megaMenuRef = useRef(null);
    const tiendaSwiperRef = useRef(null);
    const [canSlidePrev, setCanSlidePrev] = useState(false);
    const [canSlideNext, setCanSlideNext] = useState(false);

    // Megamenu state para Ofertas (Tags)
    const [isOfertasMegaMenuOpen, setIsOfertasMegaMenuOpen] = useState(false);
    const [ofertasTags, setOfertasTags] = useState([]);
    const [activeOfertasTag, setActiveOfertasTag] = useState(null);
    const ofertasMegaMenuRef = useRef(null);

    // Categorías desde items prop o lista por defecto si está vacío
    const categoriesList = Array.isArray(items) && items.length > 0
        ? items
        : [
            {
                id: 1,
                name: "Cuidado del Aire",
                slug: "cuidado-del-aire",
                subcategories: [
                    { id: 101, name: "Purificadores de Aire", slug: "purificadores-de-aire", image: null },
                    { id: 102, name: "Deshumedecedores", slug: "deshumedecedores", image: null },
                    { id: 103, name: "Filtros & Accesorios", slug: "filtros-accesorios", image: null },
                ]
            },
            {
                id: 2,
                name: "Sistemas de Calefacción",
                slug: "sistemas-de-calefaccion",
                subcategories: [
                    { id: 201, name: "Calefactores de Torre", slug: "calefactores-de-torre", image: null },
                    { id: 202, name: "Termoventiladores", slug: "termoventiladores", image: null },
                    { id: 203, name: "Radiadores de Aceite", slug: "radiadores-de-aceite", image: null },
                ]
            },
            {
                id: 3,
                name: "Smart Living Home",
                slug: "smart-living-home",
                subcategories: [
                    { id: 301, name: "Sensores Inteligentes", slug: "sensores-inteligentes", image: null },
                    { id: 302, name: "Control de Clima Smart", slug: "control-clima-smart", image: null },
                    { id: 303, name: "Enchufes & Domótica", slug: "enchufes-domotica", image: null },
                ]
            },
            {
                id: 4,
                name: "Confort & Diseño",
                slug: "confort-diseno",
                subcategories: [
                    { id: 401, name: "Humidificadores Aromáticos", slug: "humidificadores-aromaticos", image: null },
                    { id: 402, name: "Ventiladores Silenciosos", slug: "ventiladores-silenciosos", image: null },
                    { id: 403, name: "Difusores de Ambiente", slug: "difusores-ambiente", image: null },
                ]
            }
        ];

    useEffect(() => {
        if (categoriesList.length > 0 && !activeCategory) {
            setActiveCategory(categoriesList[0]);
        }
    }, [items]);

    // Al abrir el megamenú de tienda, establecer por defecto en la primera categoría
    useEffect(() => {
        if (isMegaMenuOpen && categoriesList.length > 0) {
            setActiveCategory(categoriesList[0]);
        }
    }, [isMegaMenuOpen]);

    // Al abrir el megamenú de ofertas, establecer por defecto en el primer tag
    useEffect(() => {
        if (isOfertasMegaMenuOpen && ofertasTags.length > 0) {
            setActiveOfertasTag(ofertasTags[0]);
        }
    }, [isOfertasMegaMenuOpen]);

    // Búsqueda predictiva
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

    const menuRef = useRef(null);
    const searchRef = useRef(null);
    const searchInputRef = useRef(null);
    const suggestionsRef = useRef(null);
    const searchTimeoutRef = useRef(null);

    const totalCartCount = cart.reduce(
        (acc, item) => Number(acc) + Number(item.quantity),
        0
    );

    const fetchSearchSuggestions = async (query = "") => {
        setIsLoadingSuggestions(true);
        try {
            const hasQuery = typeof query === "string" && query.trim().length > 0;
            const payload = {
                take: 8,
                skip: 0,
                requireTotalCount: false,
                with: "category,brand",
            };

            if (hasQuery) {
                payload.filter = [
                    ["name", "contains", query.trim()],
                    "or",
                    ["summary", "contains", query.trim()],
                    "or",
                    ["description", "contains", query.trim()],
                    "or",
                    ["sku", "contains", query.trim()],
                ];
            }

            const response = await fetch("/api/items/paginate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                },
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                const resData = await response.json();
                if (resData.status === 200 && Array.isArray(resData.data)) {
                    setSearchSuggestions(resData.data);
                    setShowSuggestions(resData.data.length > 0);
                } else {
                    setSearchSuggestions([]);
                    setShowSuggestions(false);
                }
            }
        } catch (error) {
            console.error("Error al obtener sugerencias:", error);
            setSearchSuggestions([]);
            setShowSuggestions(false);
        } finally {
            setIsLoadingSuggestions(false);
        }
    };

    useEffect(() => {
        if (searchOpen) {
            fetchSearchSuggestions(search);
            const timer = setTimeout(() => {
                searchInputRef.current?.focus();
            }, 80);
            return () => clearTimeout(timer);
        }
    }, [searchOpen]);

    const handleSearchChange = (value) => {
        setSearch(value);
        setSelectedSuggestionIndex(-1);
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = setTimeout(() => {
            fetchSearchSuggestions(value);
        }, 300);
    };

    const clearSuggestions = () => {
        setShowSuggestions(false);
        setSearchSuggestions([]);
        setSelectedSuggestionIndex(-1);
    };

    const selectSuggestion = (suggestion) => {
        if (!suggestion) return;
        clearSuggestions();
        setSearchOpen(false);
        const url = suggestion.slug
            ? `/product/${suggestion.slug}`
            : `/tienda?search=${encodeURIComponent(suggestion.name)}`;
        window.location.href = url;
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        clearSuggestions();
        if (search.trim()) {
            window.location.href = `/tienda?search=${encodeURIComponent(
                search.trim()
            )}`;
        }
    };

    useEffect(() => {
        const path = typeof window !== "undefined" ? window.location.pathname : "/";
        const isHome = path === "/" || path === "/home" || path === "";

        if (!isHome) {
            setIsFixed(true);
            return;
        }

        const handleScroll = () => {
            if (window.scrollY > 40) {
                setIsFixed(true);
            } else {
                setIsFixed(false);
            }
        };
        handleScroll();
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Fetch tags con opción de menú activa (switch menu == 1) para el megamenú de Ofertas
    useEffect(() => {
        const fetchOfertasTags = async () => {
            try {
                const response = await tagsItemsRest.getTags();
                if (response?.data) {
                    const activeTags = response.data
                        .filter((tag) =>
                            tag && (
                                tag.menu === 1 ||
                                tag.menu === "1" ||
                                tag.menu === true ||
                                Number(tag.menu) === 1 ||
                                tag.is_menu === true ||
                                tag.is_menu === 1 ||
                                tag.is_menu === "1"
                            )
                        )
                        .sort((a, b) => {
                            const orderA = a.order_index !== null && a.order_index !== undefined ? Number(a.order_index) : 999999;
                            const orderB = b.order_index !== null && b.order_index !== undefined ? Number(b.order_index) : 999999;
                            if (orderA !== orderB) {
                                return orderA - orderB;
                            }
                            return (a.name || "").localeCompare(b.name || "");
                        });

                    setOfertasTags(activeTags);
                    if (activeTags.length > 0) {
                        setActiveOfertasTag(activeTags[0]);
                    } else {
                        setActiveOfertasTag(null);
                        setIsOfertasMegaMenuOpen(false);
                    }
                } else {
                    setOfertasTags([]);
                    setActiveOfertasTag(null);
                    setIsOfertasMegaMenuOpen(false);
                }
            } catch (error) {
                console.error("Error fetching tags for ofertas megamenu:", error);
            }
        };
        fetchOfertasTags();
    }, []);

    // Bloquear scroll de la página cuando algún megamenú o búsqueda está abierto
    useEffect(() => {
        if (isMegaMenuOpen || isOfertasMegaMenuOpen || searchOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isMegaMenuOpen, isOfertasMegaMenuOpen, searchOpen]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
            if (
                searchOpen &&
                searchBarRef.current &&
                !searchBarRef.current.contains(event.target) &&
                (!searchDropdownRef.current || !searchDropdownRef.current.contains(event.target)) &&
                searchRef.current &&
                !searchRef.current.contains(event.target)
            ) {
                setSearchOpen(false);
            }
            if (megaMenuRef.current && !megaMenuRef.current.contains(event.target)) {
                setIsMegaMenuOpen(false);
            }
            if (ofertasMegaMenuRef.current && !ofertasMegaMenuRef.current.contains(event.target)) {
                setIsOfertasMegaMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, [search]);

    let isCustomer = false;
    let dashboardUrl = "/admin/home";
    if (isUser && Array.isArray(isUser.roles)) {
        const roleNames = isUser.roles.map((r) => r.name?.toLowerCase());
        isCustomer =
            !roleNames.includes("admin") &&
            !roleNames.includes("root") &&
            !roleNames.includes("provider");
        if (roleNames.includes("provider")) {
            dashboardUrl = "/provider/home";
        }
    }

    const menuItems = [
        { icon: <User size={16} />, label: "Mi Perfil", href: "/profile" },
        {
            icon: <ShoppingBag size={16} />,
            label: "Mis Pedidos",
            href: "/customer/dashboard",
        },
        {
            icon: <Settings size={16} />,
            label: "Configuración",
            href: "/account",
        },
        { icon: <DoorClosed size={16} />, label: "Cerrar Sesión", onClick: Logout },
    ];

    // Categoría activa o primera de la lista
    const currentCategory = activeCategory || (categoriesList.length > 0 ? categoriesList[0] : null);

    // Subcategorías de la categoría activa
    const currentSubcategories = currentCategory?.subcategories && currentCategory.subcategories.length > 0
        ? currentCategory.subcategories
        : [
            { id: 1, name: `${currentCategory?.name || 'Subcategoría'} 1`, slug: `${currentCategory?.slug || 'sub'}-1`, image: null },
            { id: 2, name: `${currentCategory?.name || 'Subcategoría'} 2`, slug: `${currentCategory?.slug || 'sub'}-2`, image: null },
            { id: 3, name: `${currentCategory?.name || 'Subcategoría'} 3`, slug: `${currentCategory?.slug || 'sub'}-3`, image: null },
            { id: 4, name: `${currentCategory?.name || 'Subcategoría'} 4`, slug: `${currentCategory?.slug || 'sub'}-4`, image: null },
        ];

    useEffect(() => {
        if (tiendaSwiperRef.current) {
            tiendaSwiperRef.current.slideTo(0);
            setCanSlidePrev(false);
            setCanSlideNext(currentSubcategories.length > 3);
        }
    }, [activeCategory, currentSubcategories.length]);

    // Resalta coincidencias del buscador con Epilogue Semibold
    const highlightMatch = (text, query) => {
        if (!query || !query.trim()) {
            return (
                <span style={{ fontFamily: "'Epilogue', sans-serif" }} className="font-normal text-neutral-600 text-[14px] sm:text-[15px]">
                    {text}
                </span>
            );
        }
        const cleanQuery = query.trim();
        const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(${escaped})`, "gi");
        const parts = text.split(regex);

        return (
            <span style={{ fontFamily: "'Epilogue', sans-serif" }} className="text-[14px] sm:text-[15px] leading-snug">
                {parts.map((part, index) => {
                    const isMatch = part.toLowerCase() === cleanQuery.toLowerCase();
                    return isMatch ? (
                        <span key={index} className="font-semibold text-black">
                            {part}
                        </span>
                    ) : (
                        <span key={index} className="font-normal text-neutral-600">
                            {part}
                        </span>
                    );
                })}
            </span>
        );
    };

    const demoProducts = [
        {
            id: "dp-1",
            name: "Purificador de aire Winix T500 Wifi",
            slug: "purificador-de-aire-winix-t500-wifi",
            sku: "10318",
            price: 229.99,
            discount: 179.99,
            final_price: 179.99,
            image: "/assets/img/maqueta/blue_dog_sculpture.jpg",
            badges: [{ id: 1, name: "Últimas unidades", background_color: "#F8A8B8", text_color: "#FFFFFF" }],
            color: "Azul",
            rating: 4.9,
            reviews_count: 49,
        },
        {
            id: "dp-2",
            name: "Purificador de aire Winix T500 Wifi",
            slug: "purificador-de-aire-winix-t500-wifi",
            sku: "10318",
            price: 229.99,
            discount: 179.99,
            final_price: 179.99,
            image: "/assets/img/maqueta/blue_dog_sculpture.jpg",
            badges: [{ id: 2, name: "Últimas unidades", background_color: "#F8A8B8", text_color: "#FFFFFF" }],
            color: "Azul",
            rating: 4.9,
            reviews_count: 49,
        },
        {
            id: "dp-3",
            name: "Purificador de aire Winix T500 Wifi",
            slug: "purificador-de-aire-winix-t500-wifi",
            sku: "10318",
            price: 229.99,
            discount: 179.99,
            final_price: 179.99,
            image: "/assets/img/maqueta/blue_dog_sculpture.jpg",
            badges: [{ id: 3, name: "Últimas unidades", background_color: "#F8A8B8", text_color: "#FFFFFF" }],
            color: "Azul",
            rating: 4.9,
            reviews_count: 49,
        },
        {
            id: "dp-4",
            name: "Purificador de aire Winix T500 Wifi",
            slug: "purificador-de-aire-winix-t500-wifi",
            sku: "10318",
            price: 229.99,
            discount: 179.99,
            final_price: 179.99,
            image: "/assets/img/maqueta/blue_dog_sculpture.jpg",
            badges: [{ id: 4, name: "Últimas unidades", background_color: "#F8A8B8", text_color: "#FFFFFF" }],
            color: "Azul",
            rating: 4.9,
            reviews_count: 49,
        },
    ];

    // Sugerencias dinámicas basadas en palabras contenidas en productos y categorías
    const dynamicSuggestions = useMemo(() => {
        const query = (search || "").trim().toLowerCase();
        const suggestionsMap = new Map();

        // 1. Extraer palabras y nombres de los productos reales y demo
        const sourceProducts = [
            ...(Array.isArray(searchSuggestions) ? searchSuggestions : []),
            ...demoProducts,
        ];

        sourceProducts.forEach((item) => {
            if (item?.name) {
                const name = item.name.trim();
                const lowerName = name.toLowerCase();

                if (!query) {
                    suggestionsMap.set(lowerName, name);
                } else if (lowerName.includes(query)) {
                    suggestionsMap.set(lowerName, name);

                    // Extraer frases cortas alrededor del término de búsqueda
                    const words = name.split(/\s+/);
                    for (let i = 0; i < words.length; i++) {
                        if (words[i].toLowerCase().includes(query)) {
                            const start = Math.max(0, i - 1);
                            const end = Math.min(words.length, i + 3);
                            const phrase = words.slice(start, end).join(" ");
                            if (phrase.toLowerCase().includes(query)) {
                                suggestionsMap.set(phrase.toLowerCase(), phrase);
                            }
                        }
                    }
                }
            }

            if (item?.category?.name) {
                const catName = item.category.name.trim();
                const lowerCat = catName.toLowerCase();
                if (!query || lowerCat.includes(query)) {
                    suggestionsMap.set(lowerCat, catName);
                }
            }
        });

        // 2. Extraer términos de categorías y subcategorías
        if (Array.isArray(categoriesList)) {
            categoriesList.forEach((cat) => {
                if (cat?.name) {
                    const cName = cat.name.trim();
                    const lowerC = cName.toLowerCase();
                    if (!query || lowerC.includes(query)) {
                        suggestionsMap.set(lowerC, cName);
                    }
                }
                if (Array.isArray(cat?.subcategories)) {
                    cat.subcategories.forEach((sub) => {
                        if (sub?.name) {
                            const sName = sub.name.trim();
                            const lowerS = sName.toLowerCase();
                            if (!query || lowerS.includes(query)) {
                                suggestionsMap.set(lowerS, sName);
                            }
                        }
                    });
                }
            });
        }

        // 3. Fallbacks populares
        const fallbackTerms = [
            "Calefactor de interior",
            "Calefactor de exterior",
            "Accesorios de calefacción",
            "Purificador de aire",
            "Deshumedecedor",
            "Control de Clima Smart",
        ];

        fallbackTerms.forEach((term) => {
            if (!query || term.toLowerCase().includes(query)) {
                suggestionsMap.set(term.toLowerCase(), term);
            }
        });

        return Array.from(suggestionsMap.values()).slice(0, 6);
    }, [search, searchSuggestions, demoProducts, categoriesList]);

    const handleSelectSuggestion = (suggestionText) => {
        const clean = suggestionText.replace(/\.\.\.$/, "").trim();
        setSearch(clean);
        fetchSearchSuggestions(clean);
        if (searchInputRef.current) {
            searchInputRef.current.focus();
        }
    };

    const displayProducts = searchSuggestions && searchSuggestions.length > 0
        ? searchSuggestions.slice(0, 4)
        : demoProducts;

    const isAnyMegaMenuOpen = isOfertasMegaMenuOpen || isMegaMenuOpen;
    const isHeaderScrolled = isFixed || isAnyMegaMenuOpen;

    return (
        <header
            id={data?.element_id || null}
            className="relative w-full z-[100] font-sans"
        >
            {/* TopBar (Cintillo Marquee) */}
            {data?.type_topbar && data.type_topbar !== "none" && (
                <div className="w-full">
                    <TopBar
                        which={data.type_topbar}
                        data={data}
                        items={items}
                        generals={generals}
                        cart={cart}
                        setCart={setCart}
                        isUser={isUser}
                        pages={pages}
                    />
                </div>
            )}

            {/* Main Navigation Header */}
            <div
                className={`w-full ${isAnyMegaMenuOpen ? "" : "transition-colors duration-200"} ${isHeaderScrolled
                    ? `${isFixed ? "fixed top-0" : "absolute"} left-0 right-0 shadow-md bg-white/95 backdrop-blur-md z-[100] text-neutral-dark`
                    : "absolute left-0 right-0 z-[100] bg-transparent text-white"
                    }`}
                style={
                    !isFixed && data?.type_topbar && data.type_topbar !== "none"
                        ? { top: "40px" }
                        : !isFixed
                            ? { top: 0 }
                            : {}
                }
            >
                {/* Search Bar Overlay - Aparece encima de la barra de navegación desde arriba con efecto fade-down */}
                <AnimatePresence>
                    {searchOpen && (
                        <motion.div
                            ref={searchBarRef}
                            initial={{ opacity: 0, y: -24 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -24 }}
                            transition={{ duration: 0.44, ease: "easeOut" }}
                            className="absolute inset-0 bg-white z-[120] flex items-center shadow-xs border-b border-[#E5E5E2]"
                        >
                            <div className="w-full max-w-[2000px] mx-auto px-[5%] flex items-center justify-between gap-3 sm:gap-4">
                                {/* Icono de búsqueda a la izquierda */}
                                <Search size={22} className="text-gray-400 shrink-0 select-none" strokeWidth={1.8} />

                                {/* Formulario e Input con borde pill según la imagen de referencia */}
                                <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center">
                                    <div className="w-full rounded-full border-2 border-gray-300 transition-colors bg-white">
                                        <input
                                            ref={searchInputRef}
                                            type="text"
                                            value={search}
                                            onChange={(e) => handleSearchChange(e.target.value)}
                                            placeholder="Buscar productos, marcas y más..."
                                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                                            className="w-full py-2 sm:py-3 px-5 sm:px-6 bg-transparent text-[15px] sm:text-[16px] font-semibold text-black placeholder:text-gray-400 focus:outline-none border-0 shadow-none rounded-full"
                                        />
                                    </div>
                                </form>

                                {/* Botón Cerrar (X) */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchOpen(false);
                                        setSearch("");
                                        clearSuggestions();
                                    }}
                                    aria-label="Cerrar búsqueda"
                                    className="p-1.5 text-gray-400 hover:text-black transition-colors shrink-0 rounded-full select-none cursor-pointer hover:bg-gray-100"
                                >
                                    <XIcon size={22} strokeWidth={2} />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="max-w-[1450px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-6 relative">
                    {/* Brand Logo */}
                    <a href="/"
                        onMouseEnter={() => {
                            setIsMegaMenuOpen(false);
                            setIsOfertasMegaMenuOpen(false);
                        }}
                        className="flex items-center shrink-0"
                    >
                        <img
                            src={`/assets/resources/logo.png?v=${crypto.randomUUID()}`}
                            alt={Global.APP_NAME}
                            className={`h-14 md:h-16 object-contain ${!isHeaderScrolled ? "brightness-0 invert" : ""
                                } ${data?.class_logo || ""}`}
                            onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = "/assets/img/logo-bk.svg";
                            }}
                        />
                    </a>

                    {/* Desktop Navigation Links */}
                    <nav className={`hidden lg:flex items-center gap-8 font-semibold text-xl tracking-tight ${isHeaderScrolled ? "text-neutral-dark" : "text-white"
                        }`}>
                        {/* Ofertas (con Megamenu desplegable solo si hay tags con switch menu activo) */}
                        {ofertasTags && ofertasTags.length > 0 ? (
                            <div
                                className="relative flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity py-1"
                                onMouseEnter={() => {
                                    setIsOfertasMegaMenuOpen(true);
                                    setIsMegaMenuOpen(false);
                                    setSearchOpen(false);
                                }}
                            >
                                <a
                                    href="/tienda?offer=true"
                                    className={`relative pb-1 ${isOfertasMegaMenuOpen ? "font-semibold border-b-2 border-current" : ""
                                        }`}
                                >
                                    Ofertas
                                </a>
                                <ChevronDown
                                    size={16}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setIsOfertasMegaMenuOpen(!isOfertasMegaMenuOpen);
                                        setIsMegaMenuOpen(false);
                                        setSearchOpen(false);
                                    }}
                                    className={`transition-transform duration-300 ${isOfertasMegaMenuOpen ? "rotate-180" : ""
                                        } ${isHeaderScrolled ? "text-gray-500" : "text-white/80"}`}
                                />
                            </div>
                        ) : (
                            <a
                                href="/tienda?offer=true"
                                onMouseEnter={() => {
                                    setIsOfertasMegaMenuOpen(false);
                                    setIsMegaMenuOpen(false);
                                    setSearchOpen(false);
                                }}
                                className="relative hover:opacity-80 transition-opacity py-1"
                            >
                                Ofertas
                            </a>
                        )}

                        {/* Tienda con Megamenu (Sin enlace directo al hacer clic) */}
                        <div
                            className="relative flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity py-1"
                            onMouseEnter={() => {
                                setIsMegaMenuOpen(true);
                                setIsOfertasMegaMenuOpen(false);
                                setSearchOpen(false);
                            }}
                            onClick={() => {
                                setIsMegaMenuOpen(!isMegaMenuOpen);
                                setIsOfertasMegaMenuOpen(false);
                                setSearchOpen(false);
                            }}
                        >
                            <span
                                className={`relative pb-1 select-none ${isMegaMenuOpen ? "font-semibold border-b-2 border-current" : ""
                                    }`}
                            >
                                Tienda
                            </span>
                            <ChevronDown
                                size={16}
                                className={`transition-transform duration-300 ${isMegaMenuOpen ? "rotate-180" : ""
                                    } ${isHeaderScrolled ? "text-gray-500" : "text-white/80"}`}
                            />
                        </div>

                        <div
                            onMouseEnter={() => {
                                setIsMegaMenuOpen(false);
                                setIsOfertasMegaMenuOpen(false);
                            }}
                            className="relative group flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
                        >
                            <a href="/explorar">Explorar</a>

                        </div>
                        {/* Soporte con Dropdown Modal */}
                        <div
                            onMouseEnter={() => {
                                setIsMegaMenuOpen(false);
                                setIsOfertasMegaMenuOpen(false);
                            }}
                            className="relative group py-2"
                        >
                            <div className="flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity">
                                <span>Soporte</span>
                                <ChevronDown
                                    size={16}
                                    className={`group-hover:rotate-180 transition-transform duration-200 ${isHeaderScrolled ? "text-gray-500" : "text-white/80"
                                        }`}
                                />
                            </div>

                            {/* Floating Dropdown Modal matching mockup */}
                            <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none group-hover:pointer-events-auto z-50">
                                <div className="bg-white rounded-2xl shadow-xl border border-gray-100/90 p-5 space-y-3.5 text-neutral-dark">
                                    <a
                                        href="/contactanos"
                                        className="block text-sm md:text-base font-semibold text-neutral-dark hover:text-neutral-dark transition-colors"
                                    >
                                        Contáctanos
                                    </a>
                                    <a
                                        href="/nosotros"
                                        className="block text-sm md:text-base font-semibold text-neutral-dark hover:text-neutral-dark transition-colors"
                                    >
                                        Nosotros
                                    </a>
                                    <a
                                        href="/b2b"
                                        className="block text-sm md:text-base font-semibold text-neutral-dark hover:text-neutral-dark transition-colors"
                                    >
                                        B2B
                                    </a>
                                </div>
                            </div>
                        </div>
                    </nav>

                    {/* Right Action Icons */}
                    <div
                        onMouseEnter={() => {
                            setIsMegaMenuOpen(false);
                            setIsOfertasMegaMenuOpen(false);
                        }}
                        className={`flex items-center gap-4 ${isHeaderScrolled ? "text-neutral-dark" : "text-white"
                            }`}
                    >
                        {/* Search Icon Trigger */}
                        <div className="relative" ref={searchRef}>
                            <button
                                aria-label="Buscar"
                                onClick={() => {
                                    const nextSearch = !searchOpen;
                                    setSearchOpen(nextSearch);
                                    if (nextSearch) {
                                        setIsMegaMenuOpen(false);
                                        setIsOfertasMegaMenuOpen(false);
                                    }
                                    setTimeout(() => {
                                        searchInputRef.current?.focus();
                                    }, 100);
                                }}
                                className={`p-2 rounded-full transition-colors flex items-center justify-center ${isHeaderScrolled ? "hover:bg-gray-100" : "hover:bg-white/20"
                                    }`}
                            >
                                <Search size={22} strokeWidth={1.8} className={isHeaderScrolled ? "text-neutral-dark" : "text-white"} />
                            </button>
                        </div>

                        {/* User Account / Profile */}
                        <div ref={menuRef} className="relative">
                            {isUser ? (
                                <button
                                    aria-label="Perfil"
                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                    className={`p-1.5 rounded-full transition-colors flex items-center justify-center gap-1 ${isHeaderScrolled ? "hover:bg-gray-100" : "hover:bg-white/20"
                                        }`}
                                >
                                    {isUser.uuid ? (
                                        <ProfileImage
                                            uuid={isUser.uuid}
                                            name={isUser.name}
                                            lastname={isUser.lastname}
                                            className="w-7 h-7 rounded-full object-cover border border-gray-300"
                                            classCircleUser={isHeaderScrolled ? "text-neutral-dark" : "text-white"}
                                        />
                                    ) : (
                                        <CircleUser size={22} strokeWidth={1.8} className={isHeaderScrolled ? "text-neutral-dark" : "text-white"} />
                                    )}
                                </button>
                            ) : (
                                <a
                                    href="/iniciar-sesion"
                                    aria-label="Iniciar Sesión"
                                    className={`p-2 rounded-full transition-colors flex items-center justify-center ${isHeaderScrolled ? "hover:bg-gray-100" : "hover:bg-white/20"
                                        }`}
                                >
                                    <CircleUser size={22} strokeWidth={1.8} className={isHeaderScrolled ? "text-neutral-dark" : "text-white"} />
                                </a>
                            )}

                            {/* User Profile Dropdown */}
                            <AnimatePresence>
                                {isMenuOpen && isUser && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        transition={{ duration: 0.15 }}
                                        className="absolute right-0 mt-2 w-48 bg-white text-gray-900 rounded-xl shadow-xl border border-gray-100 py-2 z-[110]"
                                    >
                                        {isCustomer ? (
                                            menuItems.map((item, idx) => (
                                                <div key={idx}>
                                                    {item.onClick ? (
                                                        <button
                                                            onClick={() => {
                                                                setIsMenuOpen(false);
                                                                item.onClick();
                                                            }}
                                                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                        >
                                                            {item.icon}
                                                            <span>{item.label}</span>
                                                        </button>
                                                    ) : (
                                                        <a
                                                            href={item.href}
                                                            onClick={() => setIsMenuOpen(false)}
                                                            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                        >
                                                            {item.icon}
                                                            <span>{item.label}</span>
                                                        </a>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <>
                                                <a
                                                    href={dashboardUrl}
                                                    onClick={() => setIsMenuOpen(false)}
                                                    className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                >
                                                    <Home size={16} />
                                                    <span>Dashboard</span>
                                                </a>
                                                <button
                                                    onClick={() => {
                                                        setIsMenuOpen(false);
                                                        Logout();
                                                    }}
                                                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                >
                                                    <DoorClosed size={16} />
                                                    <span>Cerrar Sesión</span>
                                                </button>
                                            </>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Favorites / Wishlist Icon */}
                        <a
                            href="/deseos"
                            aria-label="Lista de Deseos"
                            className={`p-2 rounded-full transition-colors relative flex items-center justify-center ${isHeaderScrolled ? "hover:bg-gray-100" : "hover:bg-white/20"
                                }`}
                        >
                            <Heart size={22} strokeWidth={1.8} className={isHeaderScrolled ? "text-neutral-dark" : "text-white"} />
                            <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-neutral-dark text-white rounded-full text-[10px] font-semibold flex items-center justify-center">
                                {wishlistCount}
                            </span>
                        </a>

                        {/* Cart Icon */}
                        <button
                            aria-label="Carrito de compras"
                            onClick={() => setModalOpen(true)}
                            className={`p-2 rounded-full transition-colors relative flex items-center justify-center ${isHeaderScrolled ? "hover:bg-gray-100" : "hover:bg-white/20"
                                }`}
                        >
                            <ShoppingBag size={22} strokeWidth={1.8} className={isHeaderScrolled ? "text-neutral-dark" : "text-white"} />
                            <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-neutral-dark text-white rounded-full text-[10px] font-semibold flex items-center justify-center">
                                {totalCartCount}
                            </span>
                        </button>

                        {/* Mobile Hamburger Toggle */}
                        <button
                            aria-label="Abrir Menú"
                            onClick={() => setOpenMobileMenu(!openMobileMenu)}
                            className={`lg:hidden p-2 rounded-lg transition-colors ${isHeaderScrolled ? "text-neutral-dark hover:bg-gray-100" : "text-white hover:bg-white/20"
                                }`}
                        >
                            {openMobileMenu ? <XIcon size={24} /> : (
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <line x1="4" x2="20" y1="12" y2="12" />
                                    <line x1="4" x2="20" y1="6" y2="6" />
                                    <line x1="4" x2="20" y1="18" y2="18" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>

                {/* Megamenu Dropdown para Ofertas (Full Width con Tags e Imágenes dinamicas con switch menu == 1) */}
                <AnimatePresence>
                    {isOfertasMegaMenuOpen && ofertasTags && ofertasTags.length > 0 && (
                        <motion.div
                            ref={ofertasMegaMenuRef}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            onMouseLeave={() => setIsOfertasMegaMenuOpen(false)}
                            className="absolute left-0 right-0 top-full w-full bg-[#F9F9F7] border-t border-b border-[#E5E5E2] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] z-[150] text-neutral-dark"
                        >
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                                {/* Borde interno del megamenu según diseño de referencia */}
                                <div className="p-6 sm:p-8 lg:p-10">
                                    <div className="grid grid-cols-12 gap-8 lg:gap-12 items-start">
                                        {/* Sidebar Izquierdo: Lista dinámica de Tags alineados desde arriba en la misma línea que las imágenes */}
                                        <div className="col-span-12 md:col-span-3 flex flex-col space-y-4 sm:space-y-5 pt-0.5">
                                            {ofertasTags.map((tag) => {
                                                const isSelected = activeOfertasTag?.id
                                                    ? activeOfertasTag.id === tag.id
                                                    : tag.id === ofertasTags[0]?.id;

                                                return (
                                                    <button
                                                        key={tag.id}
                                                        type="button"
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        onClick={() => setActiveOfertasTag(tag)}
                                                        style={{
                                                            fontFamily: "'Epilogue', sans-serif",
                                                            outline: "none",
                                                            border: "none",
                                                            boxShadow: "none",
                                                            WebkitTapHighlightColor: "transparent",
                                                        }}
                                                        className={`block transition-all duration-200 text-[18px] sm:text-[20px] lg:text-[21px] leading-tight text-left cursor-pointer outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 active:outline-none border-0 shadow-none select-none ${
                                                            isSelected
                                                                ? "font-semibold text-black translate-x-1"
                                                                : "font-normal text-neutral-800 hover:font-semibold hover:text-black hover:translate-x-0.5"
                                                        }`}
                                                    >
                                                        {tag.name}
                                                    </button>
                                                );
                                            })}

                                            {/* Enlace "Ver todo" con el mismo estilo que los demás items */}
                                            <a
                                                href="/tienda?offer=true"
                                                onClick={() => setIsOfertasMegaMenuOpen(false)}
                                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                className="block transition-all duration-200 text-[18px] sm:text-[20px] lg:text-[21px] leading-tight text-left cursor-pointer font-normal text-neutral-800 hover:font-semibold hover:text-black hover:translate-x-0.5 select-none"
                                            >
                                                Ver todo
                                            </a>
                                        </div>

                                        {/* Panel Derecho: Tarjetas dinámicas de los Tags con menu activo (máximo 3) */}
                                        <div className="col-span-12 md:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
                                            {ofertasTags.slice(0, 3).map((tag, idx) => {
                                                const fallbackImages = [
                                                    "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80",
                                                    "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80",
                                                    "https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?auto=format&fit=crop&w=800&q=80",
                                                ];

                                                let resolvedImage = tag.image;
                                                if (resolvedImage) {
                                                    if (!resolvedImage.startsWith("http") && !resolvedImage.startsWith("/")) {
                                                        resolvedImage = `/storage/images/tag/${resolvedImage}`;
                                                    }
                                                } else if (tag.icon) {
                                                    resolvedImage = tag.icon.startsWith("http") || tag.icon.startsWith("/")
                                                        ? tag.icon
                                                        : `/storage/images/tag/${tag.icon}`;
                                                } else {
                                                    resolvedImage = fallbackImages[idx % fallbackImages.length];
                                                }

                                                const isSelected = activeOfertasTag?.id
                                                    ? activeOfertasTag.id === tag.id
                                                    : tag.id === ofertasTags[0]?.id;

                                                return (
                                                    <a
                                                        key={tag.id || idx}
                                                        href={`/tienda?tag=${tag.id}`}
                                                        onClick={() => setIsOfertasMegaMenuOpen(false)}
                                                        className="group relative rounded-[20px] overflow-hidden bg-neutral-100 shadow-sm flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] max-h-[380px] cursor-pointer"
                                                    >
                                                        {/* Imagen con animación scale al seleccionarse */}
                                                        <motion.img
                                                            src={resolvedImage}
                                                            alt={tag.name}
                                                            animate={{
                                                                scale: isSelected ? 1.08 : 1,
                                                            }}
                                                            transition={{
                                                                duration: 0.45,
                                                                ease: [0.16, 1, 0.3, 1],
                                                            }}
                                                            className="absolute inset-0 w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.target.onerror = null;
                                                                e.target.src = fallbackImages[idx % fallbackImages.length];
                                                            }}
                                                        />

                                                        {/* Degradado inferior para legibilidad del texto */}
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none transition-opacity duration-300 group-hover:from-black/85" />

                                                        {/* Título del Tag en la esquina inferior izquierda */}
                                                        <div className="relative z-10 p-5 sm:p-6">
                                                            <span
                                                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                                className="text-white text-[15px] sm:text-[16px] font-semibold tracking-tight leading-snug drop-shadow-sm block"
                                                            >
                                                                {tag.name}
                                                            </span>
                                                        </div>
                                                    </a>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Megamenu Dropdown para Tienda (Full Width con Carrusel de Subcategorías) */}
                <AnimatePresence>
                    {isMegaMenuOpen && (
                        <motion.div
                            ref={megaMenuRef}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            onMouseLeave={() => setIsMegaMenuOpen(false)}
                            className="absolute left-0 right-0 top-full w-full bg-[#F9F9F7] border-t border-b border-[#E5E5E2] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] z-[150] text-neutral-dark"
                        >
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                                {/* Borde interno del megamenu según diseño de referencia */}
                                <div className="p-6 sm:p-8 lg:p-10">
                                    <div className="grid grid-cols-12 gap-8 lg:gap-12 items-start">
                                        {/* Sidebar Izquierdo: Lista de Categorías alineadas desde arriba en la misma línea que las imágenes */}
                                        <div className="col-span-12 md:col-span-3 flex flex-col space-y-4 sm:space-y-5 pt-0.5">
                                            {categoriesList.map((category) => {
                                                const isSelected = (activeCategory?.id || activeCategory?.slug)
                                                    ? (activeCategory?.id === category.id || activeCategory?.slug === category.slug)
                                                    : category.id === categoriesList[0]?.id;

                                                return (
                                                    <button
                                                        key={category.id || category.slug}
                                                        type="button"
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        onClick={() => setActiveCategory(category)}
                                                        style={{
                                                            fontFamily: "'Epilogue', sans-serif",
                                                            outline: "none",
                                                            border: "none",
                                                            boxShadow: "none",
                                                            WebkitTapHighlightColor: "transparent",
                                                        }}
                                                        className={`block transition-all duration-200 text-[18px] sm:text-[20px] lg:text-[21px] leading-tight text-left cursor-pointer outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 active:outline-none border-0 shadow-none select-none ${isSelected
                                                                ? "font-semibold text-black translate-x-1"
                                                                : "font-normal text-neutral-800 hover:text-black hover:translate-x-0.5"
                                                            }`}
                                                    >
                                                        {category.name}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Panel Derecho: Carrusel dinámico de Subcategorías con flechas de navegación */}
                                        <div className="col-span-12 md:col-span-9 relative">
                                            {/* Botón Anterior */}
                                            <button
                                                type="button"
                                                aria-label="Anterior"
                                                onClick={() => tiendaSwiperRef.current?.slidePrev()}
                                                disabled={!canSlidePrev}
                                                className={`absolute -left-3 sm:-left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-gray-200/90 shadow-md flex items-center justify-center text-gray-500 hover:text-black hover:border-black hover:scale-105 active:scale-95 transition-all duration-200 ${!canSlidePrev ? "opacity-0 pointer-events-none" : "opacity-100"
                                                    }`}
                                            >
                                                <ChevronLeft size={20} strokeWidth={2} />
                                            </button>

                                            {/* Swiper Container */}
                                            <Swiper
                                                onSwiper={(swiper) => {
                                                    tiendaSwiperRef.current = swiper;
                                                    setCanSlidePrev(!swiper.isBeginning);
                                                    setCanSlideNext(!swiper.isEnd && currentSubcategories.length > 3);
                                                }}
                                                onSlideChange={(swiper) => {
                                                    setCanSlidePrev(!swiper.isBeginning);
                                                    setCanSlideNext(!swiper.isEnd);
                                                }}
                                                spaceBetween={20}
                                                slidesPerView={1}
                                                breakpoints={{
                                                    480: { slidesPerView: 2, spaceBetween: 16 },
                                                    768: { slidesPerView: 2.5, spaceBetween: 20 },
                                                    1024: { slidesPerView: 3, spaceBetween: 24 },
                                                }}
                                                className="w-full !overflow-hidden rounded-[20px]"
                                            >
                                                {currentSubcategories.map((sub, idx) => {
                                                    const fallbackImages = [
                                                        "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
                                                        "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80",
                                                        "https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?auto=format&fit=crop&w=800&q=80",
                                                        "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80",
                                                        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
                                                    ];

                                                    let resolvedImage = sub.image;
                                                    if (resolvedImage) {
                                                        if (!resolvedImage.startsWith("http") && !resolvedImage.startsWith("/")) {
                                                            resolvedImage = `/storage/images/sub_category/${resolvedImage}`;
                                                        }
                                                    } else {
                                                        resolvedImage = fallbackImages[idx % fallbackImages.length];
                                                    }

                                                    return (
                                                        <SwiperSlide key={sub.id || sub.slug || idx} className="h-auto">
                                                            <a
                                                                href={`/tienda?category=${currentCategory?.slug || ""}&subcategory=${sub.slug}`}
                                                                onClick={() => setIsMegaMenuOpen(false)}
                                                                className="group relative rounded-[20px] overflow-hidden bg-neutral-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] max-h-[380px] cursor-pointer w-full block"
                                                            >
                                                                {/* Imagen con zoom suave */}
                                                                <img
                                                                    src={resolvedImage}
                                                                    alt={sub.name}
                                                                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                                                                    onError={(e) => {
                                                                        e.target.onerror = null;
                                                                        e.target.src = fallbackImages[idx % fallbackImages.length];
                                                                    }}
                                                                />

                                                                {/* Degradado inferior para legibilidad del texto */}
                                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none transition-opacity duration-300 group-hover:from-black/85" />

                                                                {/* Título de la Subcategoría en la esquina inferior izquierda */}
                                                                <div className="relative z-10 p-5 sm:p-6">
                                                                    <span
                                                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                                        className="text-white text-[15px] sm:text-[16px] font-semibold tracking-tight leading-snug drop-shadow-sm block"
                                                                    >
                                                                        {sub.name}
                                                                    </span>
                                                                </div>
                                                            </a>
                                                        </SwiperSlide>
                                                    );
                                                })}
                                            </Swiper>

                                            {/* Botón Siguiente */}
                                            <button
                                                type="button"
                                                aria-label="Siguiente"
                                                onClick={() => tiendaSwiperRef.current?.slideNext()}
                                                disabled={!canSlideNext}
                                                className={`absolute -right-3 sm:-right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-gray-200/90 shadow-md flex items-center justify-center text-gray-500 hover:text-black hover:border-black hover:scale-105 active:scale-95 transition-all duration-200 ${!canSlideNext ? "opacity-0 pointer-events-none" : "opacity-100"
                                                    }`}
                                            >
                                                <ChevronRight size={20} strokeWidth={2} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Animated Dropdown Search Results - Aparece dinámicamente cuando hay texto ingresado */}
                <AnimatePresence>
                    {searchOpen && search.trim().length > 0 && (
                        <motion.div
                            ref={searchDropdownRef}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                            className="absolute left-0 right-0 top-full w-full bg-[#F9F9F7] border-t border-b border-[#E5E5E2] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.12)] z-[115] text-neutral-dark max-h-[85vh] overflow-y-auto"
                        >
                            <div className="w-full max-w-[2000px] mx-auto px-[5%] min-[1600px]:px-[8%] py-6 sm:py-8">
                                {/* Cuadro de Sugerencias y Tipo de Producto */}
                                <div className="border border-[#E5E5E2] p-6 sm:p-8 lg:p-10 rounded-2xl bg-white shadow-xs">
                                    <div className="grid grid-cols-12 gap-8 lg:gap-12 items-start">
                                        {/* Columna Izquierda: Bloque Único de Sugerencias dinámicas con coincidencia en Epilogue Semibold */}
                                        <div className="col-span-12 md:col-span-4 lg:col-span-3 space-y-6">
                                            <div>
                                                <h4
                                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                    className="text-[16px] font-semibold text-black tracking-tight"
                                                >
                                                    Sugerencias
                                                </h4>
                                                <div className="border-b border-gray-200 mt-2 mb-3.5 w-full" />
                                                <div className="flex flex-col space-y-2.5">
                                                    {dynamicSuggestions && dynamicSuggestions.length > 0 ? (
                                                        dynamicSuggestions.map((item, idx) => (
                                                            <div
                                                                key={idx}
                                                                onClick={() => handleSelectSuggestion(item)}
                                                                className="cursor-pointer group flex items-center py-1 hover:translate-x-1 transition-transform"
                                                            >
                                                                {highlightMatch(item, search)}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <span className="text-sm text-gray-400">
                                                            No hay sugerencias para "{search}"
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Columna Derecha: Tipo de Producto con CardProductSearchLarBis */}
                                        <div className="col-span-12 md:col-span-8 lg:col-span-9">
                                            <div className="flex items-center justify-between mb-5">
                                                <h3
                                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                    className="text-[17px] sm:text-[18px] font-semibold text-black mb-0 tracking-tight"
                                                >
                                                    Tipo de producto
                                                </h3>
                                                {searchSuggestions.length > 4 && (
                                                    <a
                                                        href={`/tienda?search=${encodeURIComponent(search.trim())}`}
                                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                                        className="text-[14px] font-medium text-neutral-600 hover:text-black transition-colors"
                                                    >
                                                        Ver todos ({searchSuggestions.length}) →
                                                    </a>
                                                )}
                                            </div>

                                            {displayProducts && displayProducts.length > 0 ? (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                                                    {displayProducts.map((prod, idx) => (
                                                        <div key={prod.id || idx} className="h-full">
                                                            <CardProductSearchLarBis
                                                                product={prod}
                                                                cart={cart}
                                                                setCart={setCart}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="py-12 text-center text-gray-500">
                                                    <p className="text-[15px]">No se encontraron productos para "{search}"</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Mobile Drawer Menu */}
            <AnimatePresence>
                {openMobileMenu && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="lg:hidden bg-white border-b border-gray-200 px-6 py-4 space-y-4 text-base font-semibold"
                    >
                        {ofertasTags && ofertasTags.length > 0 && (
                            <div>
                                <span className="block text-neutral-dark font-semibold mb-2">Ofertas / Promociones</span>
                                <div className="pl-3 space-y-2 border-l-2 border-gray-200 mb-3">
                                    {ofertasTags.map((tag) => (
                                        <a key={tag.id} href={`/tienda?tag=${tag.id}`} className="block text-sm text-gray-700 font-medium hover:text-neutral-dark">
                                            {tag.name}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div>
                            <span className="block text-neutral-dark font-semibold mb-2">Tienda / Categorías</span>
                            <div className="pl-3 space-y-2 border-l-2 border-gray-200">
                                {categoriesList.map((cat) => (
                                    <div key={cat.id || cat.slug}>
                                        <a href={`/tienda?category=${cat.slug}`} className="block text-sm text-gray-700 font-medium hover:text-neutral-dark">
                                            {cat.name}
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <a href="/explorar" className="block text-neutral-dark hover:text-neutral-dark">
                            Explorar
                        </a>
                        <div>
                            <span className="block text-neutral-dark font-semibold mb-2">Soporte</span>
                            <div className="pl-3 space-y-2 border-l-2 border-gray-200">
                                <a href="/contactanos" className="block text-sm text-gray-700 font-medium hover:text-neutral-dark">
                                    Contáctanos
                                </a>
                                <a href="/nosotros" className="block text-sm text-gray-700 font-medium hover:text-neutral-dark">
                                    Nosotros
                                </a>
                                <a href="/b2b" className="block text-sm text-gray-700 font-medium hover:text-neutral-dark">
                                    B2B
                                </a>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Cart Modal Integration */}
            <CartModalSelector
                modalOpen={modalOpen}
                setModalOpen={setModalOpen}
                cart={cart}
                setCart={setCart}
                data={data}
            />
        </header>
    );
};

export default HeaderLarBis;
