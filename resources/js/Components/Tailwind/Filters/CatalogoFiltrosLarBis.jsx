import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    Filter,
    Search,
    X,
    SlidersHorizontal,
    Grid3X3,
    List,
    Home,
    Tag,
    Store,
    Package,
    ArrowDown,
    Check,
    RotateCcw,
    Minus,
    ShoppingBag,
} from "lucide-react";
import ItemsRest from "../../../Actions/ItemsRest";
import ArrayJoin from "../../../Utils/ArrayJoin";
import { CurrencySymbol } from "../../../Utils/Number2Currency";
import { GET } from "sode-extend-react";
import CardProductLarBis from "../Products/Components/CardProductLarBis";

const itemsRest = new ItemsRest();

// ─── Price Range Slider Component ─────────────────────────────────────────────
const PriceRangeSlider = ({ min = 0, max = 10000, step, value, onChange }) => {
    const [localMin, setLocalMin] = useState(value?.[0] ?? min);
    const [localMax, setLocalMax] = useState(value?.[1] ?? max);

    const sliderStep = step && Number(step) > 0 ? Number(step) : Math.max(1, Math.floor((max - min) / 100));

    useEffect(() => {
        setLocalMin(value?.[0] ?? min);
        setLocalMax(value?.[1] ?? max);
    }, [value, min, max]);

    const handleMinChange = (e) => {
        const val = Math.min(Number(e.target.value), localMax);
        setLocalMin(val);
    };
    const handleMaxChange = (e) => {
        const val = Math.max(Number(e.target.value), localMin);
        setLocalMax(val);
    };
    const handleCommit = () => {
        onChange([localMin, localMax]);
    };

    const minPercent = max > min ? ((localMin - min) / (max - min)) * 100 : 0;
    const maxPercent = max > min ? ((localMax - min) / (max - min)) * 100 : 100;

    return (
        <div className="space-y-3 pt-2 pb-2">
            {/* Min and Max Value Badge Display */}
            <div className="flex items-center justify-between text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200/80 px-3 py-1.5 rounded-xl shadow-2xs">
                <span>{CurrencySymbol()} {Number(localMin).toLocaleString("es-PE")}</span>
                <span className="text-gray-400 font-normal">-</span>
                <span>{CurrencySymbol()} {Number(localMax).toLocaleString("es-PE")}</span>
            </div>

            {/* Dual range slider */}
            <div className="relative h-6 flex items-center">
                {/* Background Track */}
                <div className="absolute w-full h-1 bg-gray-200 rounded-full" />

                {/* Active Highlight Range Track (Black / Primary) */}
                <div
                    className="absolute h-1 bg-black rounded-full transition-all"
                    style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
                />

                {/* Min Handle Input */}
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={sliderStep}
                    value={localMin}
                    onChange={handleMinChange}
                    onMouseUp={handleCommit}
                    onTouchEnd={handleCommit}
                    className="absolute w-full h-1 appearance-none bg-transparent pointer-events-none 
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-xs [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:active:cursor-grabbing [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
                    style={{ zIndex: localMin > max - (max - min) * 0.1 ? 5 : 3 }}
                />

                {/* Max Handle Input */}
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={sliderStep}
                    value={localMax}
                    onChange={handleMaxChange}
                    onMouseUp={handleCommit}
                    onTouchEnd={handleCommit}
                    className="absolute w-full h-1 appearance-none bg-transparent pointer-events-none 
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-black [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-xs [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:active:cursor-grabbing [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
                    style={{ zIndex: 4 }}
                />
            </div>
        </div>
    );
};

// ─── Attribute Numeric Range Slider ──────────────────────────────────────────
const AttributeRangeSlider = ({ min = 0, max = 100, unit = "", value, onChange }) => {
    const [val, setVal] = useState(value ?? max);

    useEffect(() => {
        setVal(value ?? max);
    }, [value, max]);

    const percent = ((val - min) / (max - min || 1)) * 100;

    return (
        <div className="space-y-2 pt-1 pb-1">
            <div className="flex items-center justify-between text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200/80 px-3 py-1 rounded-lg">
                <span className="text-gray-500 font-normal">Hasta:</span>
                <span>{val} {unit}</span>
            </div>
            <div className="relative h-6 flex items-center">
                <div className="absolute w-full h-1 bg-gray-200 rounded-full" />
                <div
                    className="absolute h-1 bg-black rounded-full transition-all"
                    style={{ left: "0%", width: `${percent}%` }}
                />
                <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) => setVal(Number(e.target.value))}
                    onMouseUp={() => onChange(val)}
                    onTouchEnd={() => onChange(val)}
                    className="absolute w-full h-1 appearance-none bg-transparent cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-xs [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
                />
            </div>
        </div>
    );
};

// ─── Sort Options ─────────────────────────────────────────────────────────────
const sortOptions = [
    { value: "created_at:desc", label: "Ordenar por: Más reciente" },
    { value: "final_price:asc", label: "Precio: Menor a Mayor" },
    { value: "final_price:desc", label: "Precio: Mayor a Menor" },
    { value: "name:asc", label: "Nombre: A-Z" },
    { value: "most_sold:desc", label: "Más vendidos" },
    { value: "featured:desc", label: "Destacados" },
];

// ─── Main Component ───────────────────────────────────────────────────────────
const CatalogoFiltrosLarBis = ({
    items,
    data,
    filteredData,
    cart,
    setCart,
    setFavorites,
    favorites,
    onClickTracking,
}) => {
    // ── State ─────────────────────────────────────────────────────────────────
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFiltering, setIsFiltering] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [showNoResults, setShowNoResults] = useState(false);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    // Filter metadata
    const [brands, setBrands] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [categories, setCategories] = useState([]);
    const [attributes, setAttributes] = useState([]);
    const [searchCategory, setSearchCategory] = useState("");
    const [searchSubcategory, setSearchSubcategory] = useState("");
    const [filterVisibility, setFilterVisibility] = useState({
        show_category: true,
        show_subcategory: true,
        show_price: true,
    });
    const [priceMetadata, setPriceMetadata] = useState({
        min: 0,
        max: 0,
        step: 10,
        display_type: "slider",
        ranges: [],
    });
    const [validFilterCounts, setValidFilterCounts] = useState(null);

    // Pagination state
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: Number(data?.items_per_page || data?.limit) || 9,
    });

    // Selected filter values
    const [selectedFilters, setSelectedFilters] = useState(() => {
        const initialSort = (() => {
            if (GET.sortBy) {
                const found = sortOptions.find((o) => o.value === GET.sortBy);
                if (found) {
                    const [selector, order] = found.value.split(":");
                    return [{ selector, desc: order === "desc" }];
                }
            }
            return [{ selector: "created_at", desc: true }];
        })();

        // Resolver IDs de slug síncronamente desde filteredData si están disponibles
        const initialCategory = GET.category && filteredData?.categories
            ? filteredData.categories.filter((c) => c.slug === GET.category).map((c) => c.id)
            : [];
        const initialSubcategory = GET.subcategory && filteredData?.subcategories
            ? filteredData.subcategories.filter((s) => s.slug === GET.subcategory).map((s) => s.id)
            : [];
        const initialBrand = GET.brand && filteredData?.brands
            ? filteredData.brands.filter((b) => b.slug === GET.brand).map((b) => b.id)
            : [];
        const initialTag = GET.tag ? GET.tag.split(",") : (GET.tag_id ? GET.tag_id.split(",") : []);

        return {
            brand_id: initialBrand,
            category_id: initialCategory,
            subcategory_id: initialSubcategory,
            tag_id: initialTag,
            price: null,
            price_ranges: [], // [{ min, max }, ...]
            attribute_values: {}, // { [attrId]: [value, ...] }
            attribute_ranges: {}, // { [attrId]: [{ min, max }, ...] }
            name: GET.search || null,
            sort: initialSort,
            is_master: data?.is_master !== false ? 1 : 0,
        };
    });

    // Estado para controlar qué filtros están desplegados (solo Categoría abierto por defecto)
    const [openSections, setOpenSections] = useState({
        category: true,
    });

    const isSectionOpen = (key) => {
        if (openSections[key] !== undefined) {
            return Boolean(openSections[key]);
        }
        return key === "category";
    };

    const toggleSection = (key) => {
        setOpenSections((prev) => {
            const current = prev[key] !== undefined ? prev[key] : (key === "category");
            return {
                ...prev,
                [key]: !current,
            };
        });
    };

    // ── Transform Filters ─────────────────────────────────────────────────────
    const transformFilters = useCallback((filters) => {
        const conditions = [];

        // Filtrar para mostrar únicamente el producto Master o productos sin variantes
        if (filters.is_master) {
            conditions.push([
                ["is_master", "=", 1],
                "or",
                ["agrupador", "=", null],
                "or",
                ["agrupador", "=", ""],
            ]);
        }

        if (filters.brand_id?.length > 0) {
            const brandConds = filters.brand_id.map((id) => ["brand.id", "=", id]);
            conditions.push(brandConds.length === 1 ? brandConds[0] : ArrayJoin(brandConds, "or"));
        }

        if (filters.category_id?.length > 0) {
            const catConds = filters.category_id.map((id) => ["category.id", "=", id]);
            conditions.push(catConds.length === 1 ? catConds[0] : ArrayJoin(catConds, "or"));
        }

        if (filters.subcategory_id?.length > 0) {
            const subcatConds = filters.subcategory_id.map((id) => ["subcategory.id", "=", id]);
            conditions.push(subcatConds.length === 1 ? subcatConds[0] : ArrayJoin(subcatConds, "or"));
        }

        if (filters.tag_id?.length > 0) {
            const tagConds = filters.tag_id.map((id) => ["item_tag.tag_id", "=", id]);
            conditions.push(tagConds.length === 1 ? tagConds[0] : ArrayJoin(tagConds, "or"));
        }

        if (filters.price_ranges && Array.isArray(filters.price_ranges) && filters.price_ranges.length > 0) {
            const priceConds = filters.price_ranges.map((rng) => {
                const sub = [];
                if (rng.min !== null && rng.min !== undefined && rng.min !== "") {
                    sub.push(["final_price", ">=", Number(rng.min)]);
                }
                if (rng.max !== null && rng.max !== undefined && rng.max !== "") {
                    sub.push(["final_price", "<=", Number(rng.max)]);
                }
                if (sub.length === 2) return [sub[0], "and", sub[1]];
                if (sub.length === 1) return sub[0];
                return null;
            }).filter(Boolean);
            if (priceConds.length > 0) {
                conditions.push(priceConds.length === 1 ? priceConds[0] : ArrayJoin(priceConds, "or"));
            }
        } else if (filters.price && Array.isArray(filters.price) && filters.price.length === 2) {
            conditions.push([
                ["final_price", ">=", Number(filters.price[0])],
                "and",
                ["final_price", "<=", Number(filters.price[1])],
            ]);
        }

        if (filters.attribute_values) {
            Object.entries(filters.attribute_values).forEach(([attrId, vals]) => {
                if (vals && vals.length > 0) {
                    const valConds = vals.map((v) => [
                        ["item_attribute.attribute_id", "=", attrId],
                        "and",
                        ["item_attribute.value", "contains", v],
                    ]);
                    conditions.push(valConds.length === 1 ? valConds[0] : ArrayJoin(valConds, "or"));
                }
            });
        }

        if (filters.name) {
            conditions.push([
                ["name", "contains", filters.name],
                "or",
                ["summary", "contains", filters.name],
                "or",
                ["description", "contains", filters.name],
            ]);
        }

        return ArrayJoin(conditions, "and");
    }, []);

    // ── Fetch Products ────────────────────────────────────────────────────────
    const fetchProducts = useCallback(
        async (page = 1, isNewFilter = false) => {
            setShowNoResults(false);
            if (isNewFilter) setIsFiltering(true);
            else setLoading(true);

            try {
                const filter = transformFilters(selectedFilters);
                const itemsPerPage = Number(data?.items_per_page || data?.limit) || 9;

                const response = await itemsRest.paginate({
                    filter,
                    category_id: selectedFilters.category_id,
                    subcategory_id: selectedFilters.subcategory_id,
                    brand_id: selectedFilters.brand_id,
                    tag_id: selectedFilters.tag_id,
                    is_category_route: Boolean(GET.category),
                    category_slug: GET.category || null,
                    price_ranges: selectedFilters.price_ranges,
                    attribute_values: selectedFilters.attribute_values,
                    attribute_ranges: selectedFilters.attribute_ranges,
                    sort: selectedFilters.sort.length > 0 ? selectedFilters.sort : [{ selector: "created_at", desc: true }],
                    skip: (page - 1) * itemsPerPage,
                    take: itemsPerPage,
                    requireTotalCount: true,
                });

                if (response.status !== 200) throw new Error("API error");

                setProducts(response.data || []);
                setHasSearched(true);
                if (!response.data || response.data.length === 0) {
                    setTimeout(() => setShowNoResults(true), 300);
                }

                const totalCount = response.totalCount || 0;
                setPagination({
                    currentPage: page,
                    totalPages: Math.ceil(totalCount / itemsPerPage) || 1,
                    totalItems: totalCount,
                    itemsPerPage,
                });

                if (response?.summary?.brands) {
                    setValidFilterCounts({
                        brands: response.summary.brands || [],
                        categories: response.summary.categories || [],
                        subcategories: response.summary.subcategories || [],
                    });
                }

                if (response?.summary?.filterVisibility) {
                    setFilterVisibility({
                        show_category: response.summary.filterVisibility.show_category !== false,
                        show_subcategory: response.summary.filterVisibility.show_subcategory !== false,
                        show_price: response.summary.filterVisibility.show_price !== false,
                    });
                }

                if (response?.summary?.priceRange) {
                    const newMin = Number(response.summary.priceRange.min) || 0;
                    const newMax = Number(response.summary.priceRange.max) || 0;
                    const loadedRanges = Array.isArray(response.summary.priceRange.ranges) ? response.summary.priceRange.ranges : [];
                    const loadedType = response.summary.priceRange.display_type || (loadedRanges.length > 0 ? "ranges" : "slider");
                    setPriceMetadata({
                        min: newMin,
                        max: newMax,
                        step: Number(response.summary.priceRange.step) || 10,
                        display_type: loadedType,
                        ranges: loadedRanges,
                    });

                    setSelectedFilters((prev) => {
                        if (prev.price && Array.isArray(prev.price)) {
                            if (prev.price[0] < newMin || prev.price[1] > newMax) {
                                return { ...prev, price: null };
                            }
                        }
                        return prev;
                    });
                }

                if (response?.summary?.attributes) {
                    setAttributes(response.summary.attributes);
                }
            } catch (err) {
                console.error("Error fetching products:", err);
                setTimeout(() => setShowNoResults(true), 300);
            } finally {
                setLoading(false);
                setIsFiltering(false);
            }
        },
        [selectedFilters, transformFilters, data?.items_per_page, data?.limit]
    );

    // ── Handle Page Change ────────────────────────────────────────────────────
    const handlePageChange = (newPage) => {
        if (newPage === pagination.currentPage || newPage < 1 || newPage > pagination.totalPages) {
            return;
        }
        fetchProducts(newPage, false);
        const catalogContainer = document.getElementById(data?.element_id || "catalogoFiltrosLarBis");
        if (catalogContainer) {
            const headerOffset = 100;
            const elementPosition = catalogContainer.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth",
            });
        }
    };

    // Convert GET slugs to IDs
    const convertSlugsToIds = useCallback(async () => {
        const params = {};
        if (GET.category) params.category_slugs = GET.category;
        if (GET.brand) params.brand_slugs = GET.brand;
        if (GET.subcategory) params.subcategory_slugs = GET.subcategory;

        if (Object.keys(params).length === 0) return;

        try {
            const response = await itemsRest.convertSlugs(params);
            if (response.status === 200) {
                setSelectedFilters((prev) => ({
                    ...prev,
                    category_id: response.data.category_ids
                        ? Array.isArray(response.data.category_ids)
                            ? response.data.category_ids
                            : [response.data.category_ids]
                        : prev.category_id,
                    brand_id: response.data.brand_ids
                        ? Array.isArray(response.data.brand_ids)
                            ? response.data.brand_ids
                            : [response.data.brand_ids]
                        : prev.brand_id,
                    subcategory_id: response.data.subcategory_ids
                        ? Array.isArray(response.data.subcategory_ids)
                            ? response.data.subcategory_ids
                            : [response.data.subcategory_ids]
                        : prev.subcategory_id,
                }));
            }
        } catch (e) {
            console.error("Error converting slugs:", e);
        }
    }, []);

    // ── Effects ───────────────────────────────────────────────────────────────
    useEffect(() => {
        if (filteredData) {
            setBrands(filteredData.brands || []);
            setCategories(filteredData.categories || []);

            let allSubs = [];
            if (filteredData.categories) {
                const subMap = new Map();

                // 1. Poblar a partir de la relación categories.subcategories (M:M y 1:M)
                filteredData.categories.forEach((cat) => {
                    if (cat.subcategories && Array.isArray(cat.subcategories)) {
                        cat.subcategories.forEach((sub) => {
                            const subId = String(sub.id);
                            const existing = subMap.get(subId) || { ...sub, categories: [] };
                            if (!existing.categories.some((c) => String(c.id) === String(cat.id))) {
                                existing.categories.push(cat);
                            }
                            existing.category_id = cat.id;
                            subMap.set(subId, existing);
                        });
                    }
                });

                // 2. Agregar o enriquecer con los datos de filteredData.subcategories
                const rawSubs = filteredData.subcategories || [];
                rawSubs.forEach((sub) => {
                    const subId = String(sub.id);
                    const existing = subMap.get(subId);
                    if (existing) {
                        subMap.set(subId, { ...sub, ...existing });
                    } else {
                        const categoriesForSub = [];
                        if (sub.category_id) {
                            const matchedCat = filteredData.categories.find(
                                (c) => String(c.id) === String(sub.category_id)
                            );
                            if (matchedCat) categoriesForSub.push(matchedCat);
                        }
                        subMap.set(subId, {
                            ...sub,
                            categories: categoriesForSub,
                        });
                    }
                });

                allSubs = Array.from(subMap.values());
            } else {
                allSubs = filteredData.subcategories || [];
            }
            setSubcategories(allSubs);

            if (filteredData.attributes) {
                setAttributes(filteredData.attributes);
            }

            // Si estamos en una ruta fija de categoría y aún no se asignó su ID
            if (GET.category && filteredData.categories && (!selectedFilters.category_id || selectedFilters.category_id.length === 0)) {
                const matchedCats = filteredData.categories.filter((c) => c.slug === GET.category).map((c) => c.id);
                if (matchedCats.length > 0) {
                    setSelectedFilters((prev) => ({
                        ...prev,
                        category_id: matchedCats,
                    }));
                }
            }
        }
        if (!hasSearched) setLoading(true);
    }, [filteredData]);

    // Control para que la resolución de slugs de la URL sólo ocurra UNA VEZ en la carga inicial
    const hasInitialSlugs = Boolean(GET.category || GET.subcategory || GET.brand);
    const slugsResolvedRef = useRef(!hasInitialSlugs);

    useEffect(() => {
        if (hasInitialSlugs && !slugsResolvedRef.current) {
            convertSlugsToIds().finally(() => {
                slugsResolvedRef.current = true;
                fetchProducts(1, false);
            });
        } else if (!hasSearched) {
            slugsResolvedRef.current = true;
            fetchProducts(1, false);
        }
    }, [convertSlugsToIds, hasInitialSlugs]);

    // Ejecuta fetchProducts en cambios posteriores de filtros (sin volver a resolver slugs de URL si se desmarcan)
    useEffect(() => {
        if (slugsResolvedRef.current && hasSearched) {
            fetchProducts(1, true);
        }
    }, [selectedFilters]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const toggleCategory = (catId) => {
        if (Boolean(GET.category)) {
            // En una ruta específica de categoría, se mantiene fija la categoría de la ruta
            return;
        }
        setSelectedFilters((prev) => {
            const curr = prev.category_id || [];
            const exists = curr.some((id) => String(id) === String(catId));
            return {
                ...prev,
                category_id: exists
                    ? curr.filter((id) => String(id) !== String(catId))
                    : [...curr, catId],
                price: null, // Resetear rango de precio para tomar los del nuevo contexto de categoría
            };
        });
    };

    const toggleSubcategory = (subcatId) => {
        setSelectedFilters((prev) => {
            const curr = prev.subcategory_id || [];
            const exists = curr.some((id) => String(id) === String(subcatId));
            return {
                ...prev,
                subcategory_id: exists
                    ? curr.filter((id) => String(id) !== String(subcatId))
                    : [...curr, subcatId],
            };
        });
    };

    const toggleAttributeValue = (attrId, value) => {
        const strVal = String(value);
        setSelectedFilters((prev) => {
            const curr = prev.attribute_values?.[attrId] || [];
            const updated = curr.some((v) => String(v) === strVal)
                ? curr.filter((v) => String(v) !== strVal)
                : [...curr, strVal];
            return {
                ...prev,
                attribute_values: {
                    ...prev.attribute_values,
                    [attrId]: updated,
                },
            };
        });
    };

    const toggleAttributeRange = (attrId, range) => {
        setSelectedFilters((prev) => {
            const curr = prev.attribute_ranges?.[attrId] || [];
            const exists = curr.some(
                (r) => Number(r.min) === Number(range.min) && Number(r.max) === Number(range.max)
            );
            const updated = exists
                ? curr.filter(
                      (r) => !(Number(r.min) === Number(range.min) && Number(r.max) === Number(range.max))
                  )
                : [...curr, { min: Number(range.min), max: Number(range.max) }];
            return {
                ...prev,
                attribute_ranges: {
                    ...prev.attribute_ranges,
                    [attrId]: updated,
                },
            };
        });
    };

    const setAttributeSingleValue = (attrId, value) => {
        setSelectedFilters((prev) => ({
            ...prev,
            attribute_values: {
                ...prev.attribute_values,
                [attrId]: value !== null && value !== undefined && value !== "" ? [String(value)] : [],
            },
        }));
    };

    const isRangeMatch = (a, b) => {
        if (!a || !b) return false;
        const aMin = a.min !== null && a.min !== undefined && a.min !== "" ? Number(a.min) : null;
        const aMax = a.max !== null && a.max !== undefined && a.max !== "" ? Number(a.max) : null;
        const bMin = b.min !== null && b.min !== undefined && b.min !== "" ? Number(b.min) : null;
        const bMax = b.max !== null && b.max !== undefined && b.max !== "" ? Number(b.max) : null;
        return aMin === bMin && aMax === bMax;
    };

    const togglePriceRange = (range) => {
        setSelectedFilters((prev) => {
            const curr = prev.price_ranges || [];
            const exists = curr.some((r) => isRangeMatch(r, range));
            const minVal = range.min !== null && range.min !== undefined && range.min !== "" ? Number(range.min) : null;
            const maxVal = range.max !== null && range.max !== undefined && range.max !== "" ? Number(range.max) : null;
            const updated = exists
                ? curr.filter((r) => !isRangeMatch(r, range))
                : [...curr, { min: minVal, max: maxVal }];
            return {
                ...prev,
                price: null,
                price_ranges: updated,
            };
        });
    };

    const clearAllFilters = () => {
        setSearchCategory("");
        setSearchSubcategory("");
        setSelectedFilters((prev) => ({
            ...prev,
            brand_id: [],
            category_id: Boolean(GET.category) && routeCategory ? [routeCategory.id] : (Boolean(GET.category) ? prev.category_id : []),
            subcategory_id: Boolean(GET.subcategory) && routeSubcategory ? [routeSubcategory.id] : (Boolean(GET.subcategory) ? prev.subcategory_id : []),
            price: null,
            price_ranges: [],
            attribute_values: {},
            attribute_ranges: {},
            name: null,
        }));
    };

    const totalActiveFilters =
        (selectedFilters.category_id?.length || 0) +
        (selectedFilters.subcategory_id?.length || 0) +
        (selectedFilters.brand_id?.length || 0) +
        (selectedFilters.price ? 1 : 0) +
        (selectedFilters.price_ranges?.length || 0) +
        Object.values(selectedFilters.attribute_values || {}).reduce((acc, v) => acc + v.length, 0) +
        Object.values(selectedFilters.attribute_ranges || {}).reduce((acc, v) => acc + v.length, 0);

    // ── Metadata fija de la ruta (Banner y Breadcrumbs permanecen fijas a la ruta URL) ──
    const routeSubcategory =
        (GET.subcategory &&
            (subcategories.find((s) => s.slug === GET.subcategory) ||
             filteredData?.subcategories?.find((s) => s.slug === GET.subcategory))) ||
        null;

    const routeCategory =
        (GET.category &&
            (categories.find((c) => c.slug === GET.category) ||
             filteredData?.categories?.find((c) => c.slug === GET.category))) ||
        (routeSubcategory &&
            (categories.find(
                (c) =>
                    String(c.id) === String(routeSubcategory.category_id) ||
                    routeSubcategory.categories?.some((cat) => String(cat.id) === String(c.id))
            ) ||
            filteredData?.categories?.find(
                (c) =>
                    String(c.id) === String(routeSubcategory.category_id) ||
                    routeSubcategory.categories?.some((cat) => String(cat.id) === String(c.id))
            ))) ||
        null;

    const bannerTitle =
        routeSubcategory?.name || routeCategory?.name || data?.title || "Catálogo de Productos";
    const bannerDescription =
        routeSubcategory?.description || routeCategory?.description || data?.subtitle || null;

    const bannerImgUrl = (() => {
        // 1. Banner explícito de la subcategoría de la ruta
        if (routeSubcategory?.banner) {
            const img = routeSubcategory.banner;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/sub_category/${img}`;
        }
        // 2. Banner explícito de la categoría padre de la ruta
        if (routeCategory?.banner) {
            const img = routeCategory.banner;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/category/${img}`;
        }
        // 3. Imagen de portada de la subcategoría de la ruta (fallback)
        if (routeSubcategory?.image) {
            const img = routeSubcategory.image;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/sub_category/${img}`;
        }
        // 4. Imagen de portada de la categoría de la ruta (fallback)
        if (routeCategory?.image) {
            const img = routeCategory.image;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/category/${img}`;
        }
        // 5. Banner/Imagen general del catálogo
        if (data?.banner || data?.image) {
            const img = data.banner || data.image;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/${img}`;
        }
        return null;
    })();

    // ── Sidebar Filter Panel ──────────────────────────────────────────────────
    const FilterPanel = () => {
        const showCategory = filterVisibility.show_category !== false && categories.length > 0;
        const showSubcategory = filterVisibility.show_subcategory !== false && subcategories.length > 0;
        const filterableAttributes = attributes
            .filter((attr) => (attr.visible ?? true) !== false && attr.values && attr.values.length > 0)
            .map((attr) => {
                const rawValues = Array.isArray(attr.values) ? attr.values : [];
                const splitValues = [];
                rawValues.forEach((val) => {
                    if (typeof val === "string") {
                        val.split(/\s+-\s+|,\s*|;\s*|\s+\/\s+/).forEach((part) => {
                            const trimmed = part.trim();
                            if (trimmed && !splitValues.includes(trimmed)) {
                                splitValues.push(trimmed);
                            }
                        });
                    } else if (val !== null && val !== undefined) {
                        const str = String(val).trim();
                        if (str && !splitValues.includes(str)) {
                            splitValues.push(str);
                        }
                    }
                });
                return { ...attr, values: splitValues };
            })
            .sort((a, b) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0));
        const hasCustomPriceRanges =
            priceMetadata.display_type === "ranges" &&
            Boolean(priceMetadata.ranges && Array.isArray(priceMetadata.ranges) && priceMetadata.ranges.length > 0);
        const hasPriceRange = priceMetadata.max > priceMetadata.min;
        const showPrice = filterVisibility.show_price !== false && (hasCustomPriceRanges || hasPriceRange);

        const hasAvailableFilters =
            showCategory ||
            showSubcategory ||
            filterableAttributes.length > 0 ||
            showPrice ||
            totalActiveFilters > 0;

        if (!hasAvailableFilters || (!loading && hasSearched && pagination.totalItems <= 1 && totalActiveFilters === 0)) {
            return (
                <div className="bg-gray-50/80 border border-gray-200/80 rounded-2xl p-6 text-center space-y-3.5 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 flex items-center justify-center mx-auto text-gray-400 shadow-xs">
                        <SlidersHorizontal size={22} strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                            Sin filtros adicionales
                        </h3>
                        <p className="text-xs text-neutral-light leading-relaxed max-w-[200px] mx-auto">
                            No hay suficientes productos en esta sección para aplicar filtros.
                        </p>
                    </div>
                </div>
            );
        }

        const isCategoryRoute = Boolean(GET.category);
        const filteredCategoriesList = categories.filter((category) => {
            // Si estamos en una ruta de categoría específica (GET.category):
            // Solo debe mostrarse la categoría de la ruta marcada en check, mas no las demás
            if (isCategoryRoute) {
                const matchesRouteCategory =
                    category.slug === GET.category ||
                    (routeCategory && String(category.id) === String(routeCategory.id)) ||
                    selectedFilters.category_id?.some((id) => String(id) === String(category.id));
                return matchesRouteCategory;
            }

            // Si estamos en una ruta de subcategoría específica (GET.subcategory) y tenemos routeCategory:
            if (GET.subcategory && routeCategory) {
                return String(category.id) === String(routeCategory.id) || category.slug === routeCategory.slug;
            }

            const matchesSearch = !searchCategory || category.name?.toLowerCase().includes(searchCategory.toLowerCase().trim());
            if (!matchesSearch) return false;

            if (validFilterCounts && Array.isArray(validFilterCounts.categories) && validFilterCounts.categories.length > 0) {
                const hasItems = validFilterCounts.categories.some((c) => String(c.id) === String(category.id) || c.slug === category.slug);
                return hasItems || selectedFilters.category_id?.some((id) => String(id) === String(category.id));
            }
            return true;
        });

        const filteredSubcategoriesList = subcategories.filter((subcategory) => {
            const matchesSearch = !searchSubcategory || subcategory.name?.toLowerCase().includes(searchSubcategory.toLowerCase().trim());
            if (!matchesSearch) return false;

            // Si hay categorías seleccionadas, mostrar SOLO las subcategorías que pertenecen a esas categorías
            if (selectedFilters.category_id && selectedFilters.category_id.length > 0) {
                const selectedCatIds = selectedFilters.category_id.map(String);

                // 1. Relación M:M (subcategory.categories)
                let belongs = false;
                if (subcategory.categories && Array.isArray(subcategory.categories)) {
                    belongs = subcategory.categories.some(
                        (c) => selectedCatIds.includes(String(c.id)) || selectedCatIds.includes(String(c.slug))
                    );
                }

                // 2. Relación 1:M directa (subcategory.category_id)
                if (!belongs && subcategory.category_id) {
                    belongs = selectedCatIds.includes(String(subcategory.category_id));
                }

                // Si pertenece a alguna de las categorías seleccionadas, mostrar directamente
                if (belongs) return true;

                // Si la subcategoría está actualmente seleccionada en los filtros, mantenerla visible
                if (
                    selectedFilters.subcategory_id?.some(
                        (id) => String(id) === String(subcategory.id) || String(id) === String(subcategory.slug)
                    )
                ) {
                    return true;
                }

                return false;
            }

            // Si no hay categorías seleccionadas, usar filtro cruzado inteligente de validFilterCounts si está disponible
            if (validFilterCounts && Array.isArray(validFilterCounts.subcategories) && validFilterCounts.subcategories.length > 0) {
                const hasItems = validFilterCounts.subcategories.some(
                    (s) => String(s.id) === String(subcategory.id) || s.slug === subcategory.slug
                );
                return (
                    hasItems ||
                    selectedFilters.subcategory_id?.some(
                        (id) => String(id) === String(subcategory.id) || String(id) === String(subcategory.slug)
                    )
                );
            }
            return true;
        });

        return (
            <div className="space-y-4 pt-4">
                {/* Header FILTROS */}
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h2 className="font-extrabold text-sm text-neutral-dark tracking-wider uppercase">
                        FILTROS
                    </h2>
                    {/* {totalActiveFilters > 0 && (
                        <button
                            onClick={clearAllFilters}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 hover:text-neutral-dark transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Limpiar</span>
                        </button>
                    )} */}
                </div>

                {/* 1. Categoría */}
                {showCategory && (
                    <div className="border-b border-gray-100 pb-4">
                        <div
                            className="flex items-center justify-between cursor-pointer select-none py-1 group"
                            onClick={() => toggleSection("category")}
                        >
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-neutral-dark group-hover:text-primary transition-colors">
                                    Categoría
                                </h3>
                                {selectedFilters.category_id?.length > 0 && (
                                    <span className="w-5 h-5 rounded-full bg-neutral-dark text-white text-[10px] font-bold flex items-center justify-center">
                                        {selectedFilters.category_id.length}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {selectedFilters.category_id?.length > 0 && !isCategoryRoute && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedFilters((prev) => ({ ...prev, category_id: [], price: null }));
                                        }}
                                        className="text-[11px] text-gray-400 hover:text-neutral-dark font-medium underline"
                                    >
                                        Limpiar
                                    </button>
                                )}
                                <ChevronDown
                                    className={`w-4 h-4 text-gray-500 group-hover:text-neutral-dark transition-transform duration-200 ${
                                        isSectionOpen("category") ? "rotate-180" : ""
                                    }`}
                                />
                            </div>
                        </div>

                        {/* Collapsible Content */}
                        <AnimatePresence initial={false}>
                            {isSectionOpen("category") && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden pt-3 space-y-3"
                                >
                                    {/* Buscador de categorías (solo en ruta raíz o con suficientes categorías) */}
                                    {!isCategoryRoute && categories.length > 5 && (
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Buscar categoría..."
                                                value={searchCategory}
                                                onChange={(e) => setSearchCategory(e.target.value)}
                                                className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50/80 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-dark focus:border-neutral-dark transition-all placeholder:text-gray-400"
                                            />
                                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            {searchCategory && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSearchCategory("")}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* Lista de categorías con scroll */}
                                    <div className="max-h-[215px] overflow-y-auto pr-1 space-y-2.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                        {filteredCategoriesList.length === 0 ? (
                                            <p className="text-xs text-gray-400 italic py-1">No se encontraron categorías</p>
                                        ) : (
                                            filteredCategoriesList.map((category) => {
                                                const isChecked =
                                                    selectedFilters.category_id?.some((id) => String(id) === String(category.id)) ||
                                                    (isCategoryRoute && (category.slug === GET.category || String(category.id) === String(routeCategory?.id)));
                                                return (
                                                    <label
                                                        key={category.id}
                                                        className={`group flex items-center gap-3 text-sm font-medium transition-colors select-none py-0.5 ${
                                                            isCategoryRoute ? "cursor-default text-neutral-dark" : "cursor-pointer text-gray-700 hover:text-neutral-dark"
                                                        }`}
                                                        onClick={() => toggleCategory(category.id)}
                                                    >
                                                        <div
                                                            className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${
                                                                isChecked
                                                                    ? "bg-neutral-dark border-neutral-dark text-white shadow-xs"
                                                                    : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                            }`}
                                                        >
                                                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                        </div>
                                                        <span
                                                            className={`text-sm leading-tight transition-colors ${
                                                                isChecked
                                                                    ? "font-bold text-neutral-dark"
                                                                    : "font-medium text-gray-700 group-hover:text-neutral-dark"
                                                            }`}
                                                        >
                                                            {category.name}
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {/* 2. Subcategoría */}
                {showSubcategory && (
                    <div className="border-b border-gray-100 pb-4">
                        <div
                            className="flex items-center justify-between cursor-pointer select-none py-1 group"
                            onClick={() => toggleSection("subcategory")}
                        >
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-neutral-dark group-hover:text-primary transition-colors">
                                    Subcategoría
                                </h3>
                                {selectedFilters.subcategory_id?.length > 0 && (
                                    <span className="w-5 h-5 rounded-full bg-neutral-dark text-white text-[10px] font-bold flex items-center justify-center">
                                        {selectedFilters.subcategory_id.length}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {selectedFilters.subcategory_id?.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedFilters((prev) => ({ ...prev, subcategory_id: [] }));
                                        }}
                                        className="text-[11px] text-gray-400 hover:text-neutral-dark font-medium underline"
                                    >
                                        Limpiar
                                    </button>
                                )}
                                <ChevronDown
                                    className={`w-4 h-4 text-gray-500 group-hover:text-neutral-dark transition-transform duration-200 ${
                                        isSectionOpen("subcategory") ? "rotate-180" : ""
                                    }`}
                                />
                            </div>
                        </div>

                        <AnimatePresence initial={false}>
                            {isSectionOpen("subcategory") && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden pt-3 space-y-3"
                                >
                                    {/* Buscador de subcategorías */}
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Buscar subcategoría..."
                                            value={searchSubcategory}
                                            onChange={(e) => setSearchSubcategory(e.target.value)}
                                            className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50/80 border border-gray-200 rounded-lg transition-all placeholder:text-gray-400"
                                        />
                                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        {searchSubcategory && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchSubcategory("")}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Lista de subcategorías con scroll */}
                                    <div className="max-h-[215px] overflow-y-auto pr-1 space-y-2.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                        {filteredSubcategoriesList.length === 0 ? (
                                            <p className="text-xs text-gray-400 italic py-1">No se encontraron subcategorías</p>
                                        ) : (
                                            filteredSubcategoriesList.map((subcategory) => {
                                                const isChecked = selectedFilters.subcategory_id?.some((id) => String(id) === String(subcategory.id));
                                                return (
                                                    <label
                                                        key={subcategory.id}
                                                        className="group flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 hover:text-neutral-dark transition-colors select-none py-0.5"
                                                        onClick={() => toggleSubcategory(subcategory.id)}
                                                    >
                                                        <div
                                                            className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${
                                                                isChecked
                                                                    ? "bg-neutral-dark border-neutral-dark text-white shadow-xs"
                                                                    : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                            }`}
                                                        >
                                                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                        </div>
                                                        <span
                                                            className={`text-sm leading-tight transition-colors ${
                                                                isChecked
                                                                    ? "font-bold text-neutral-dark"
                                                                    : "font-medium text-gray-700 group-hover:text-neutral-dark"
                                                            }`}
                                                        >
                                                            {subcategory.name}
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {/* 3. Atributos Dinámicos (ordenados por order_index) */}
                {filterableAttributes.map((attr) => {
                    const sectionKey = `attr_${attr.id}`;
                    const selectedVals = selectedFilters.attribute_values?.[attr.id] || [];
                    const selectedRanges = selectedFilters.attribute_ranges?.[attr.id] || [];
                    const activeCount = selectedVals.length + selectedRanges.length;
                    const hasRanges = attr.display_type === "ranges" && Array.isArray(attr.ranges) && attr.ranges.length > 0;
                    const isSlider = attr.display_type === "slider" || (!attr.display_type && attr.values?.every((v) => !isNaN(Number(v))) && attr.values?.length > 3);

                    return (
                        <div key={attr.id} className="border-b border-gray-100 pb-4">
                            <div
                                className="flex items-center justify-between cursor-pointer select-none py-1 group"
                                onClick={() => toggleSection(sectionKey)}
                            >
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-bold text-neutral-dark group-hover:text-primary transition-colors">
                                        {attr.name} {attr.unit ? `(${attr.unit})` : ""}
                                    </h3>
                                    {activeCount > 0 && (
                                        <span className="w-5 h-5 rounded-full bg-neutral-dark text-white text-[10px] font-bold flex items-center justify-center">
                                            {activeCount}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {activeCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedFilters((prev) => {
                                                    const nextValues = { ...(prev.attribute_values || {}) };
                                                    const nextRanges = { ...(prev.attribute_ranges || {}) };
                                                    delete nextValues[attr.id];
                                                    delete nextRanges[attr.id];
                                                    return {
                                                        ...prev,
                                                        attribute_values: nextValues,
                                                        attribute_ranges: nextRanges,
                                                    };
                                                });
                                            }}
                                            className="text-[11px] text-gray-400 hover:text-neutral-dark font-medium underline"
                                        >
                                            Limpiar
                                        </button>
                                    )}
                                    <ChevronDown
                                        className={`w-4 h-4 text-gray-500 group-hover:text-neutral-dark transition-transform duration-200 ${
                                            isSectionOpen(sectionKey) ? "rotate-180" : ""
                                        }`}
                                    />
                                </div>
                            </div>

                            <AnimatePresence initial={false}>
                                {isSectionOpen(sectionKey) && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden pt-3 space-y-3"
                                    >
                                        {hasRanges ? (
                                            /* Rangos personalizados configurados por categoría desde el Admin */
                                            <div className="max-h-[215px] overflow-y-auto pr-1 space-y-2.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                                {attr.ranges.map((rng, rIdx) => {
                                                    const isChecked = selectedRanges.some(
                                                        (r) => Number(r.min) === Number(rng.min) && Number(r.max) === Number(rng.max)
                                                    );
                                                    return (
                                                        <label
                                                            key={rIdx}
                                                            className="group flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 hover:text-neutral-dark transition-colors select-none py-0.5"
                                                            onClick={() => toggleAttributeRange(attr.id, rng)}
                                                        >
                                                            <div
                                                                className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${isChecked
                                                                    ? "bg-neutral-dark border-neutral-dark text-white shadow-xs"
                                                                    : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                                    }`}
                                                            >
                                                                {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                            </div>
                                                            <span className={`text-sm leading-tight transition-colors ${isChecked ? "font-bold text-neutral-dark" : "font-medium text-gray-700 group-hover:text-neutral-dark"}`}>
                                                                {rng.label || `${rng.min} - ${rng.max} ${attr.unit || ""}`}
                                                            </span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        ) : isSlider ? (
                                            /* Range slider para atributos numéricos (Potencia, Cobertura) */
                                            <AttributeRangeSlider
                                                min={Math.min(...(attr.values?.map(Number) || [0]))}
                                                max={Math.max(...(attr.values?.map(Number) || [100]))}
                                                unit={attr.unit || ""}
                                                value={selectedVals[0] ? Number(selectedVals[0]) : null}
                                                onChange={(val) => setAttributeSingleValue(attr.id, val)}
                                            />
                                        ) : (
                                            /* Lista de Checkboxes para atributos de texto (Uso: Interior, Exterior, Industrial) */
                                            <div className="max-h-[215px] overflow-y-auto pr-1 space-y-2.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                                {(attr.values || []).map((val) => {
                                                    const isChecked = selectedVals.some((v) => String(v) === String(val));
                                                    return (
                                                        <label
                                                            key={val}
                                                            className="group flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 hover:text-neutral-dark transition-colors select-none py-0.5"
                                                            onClick={() => toggleAttributeValue(attr.id, val)}
                                                        >
                                                            <div
                                                                className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${isChecked
                                                                    ? "bg-neutral-dark border-neutral-dark text-white shadow-xs"
                                                                    : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                                    }`}
                                                            >
                                                                {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                            </div>
                                                            <span className={`text-sm leading-tight transition-colors ${isChecked ? "font-bold text-neutral-dark" : "font-medium text-gray-700 group-hover:text-neutral-dark"}`}>
                                                                {val}
                                                            </span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    );
                })}

                {/* 4. Rango de precio (al final) */}
                {showPrice && (
                    <div className="border-b border-gray-100 pb-4">
                        <div
                            className="flex items-center justify-between cursor-pointer select-none py-1 group"
                            onClick={() => toggleSection("price")}
                        >
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-neutral-dark group-hover:text-primary transition-colors">
                                    Rango de precio
                                </h3>
                                {((selectedFilters.price_ranges && selectedFilters.price_ranges.length > 0) || (selectedFilters.price && (selectedFilters.price[0] > priceMetadata.min || selectedFilters.price[1] < priceMetadata.max))) && (
                                    <span className="w-5 h-5 rounded-full bg-neutral-dark text-white text-[10px] font-bold flex items-center justify-center">
                                        {selectedFilters.price_ranges?.length || 1}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {((selectedFilters.price_ranges && selectedFilters.price_ranges.length > 0) || (selectedFilters.price && (selectedFilters.price[0] > priceMetadata.min || selectedFilters.price[1] < priceMetadata.max))) && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedFilters((prev) => ({
                                                ...prev,
                                                price_ranges: [],
                                                price: null,
                                            }));
                                        }}
                                        className="text-[11px] text-gray-400 hover:text-neutral-dark font-medium underline"
                                    >
                                        Limpiar
                                    </button>
                                )}
                                <ChevronDown
                                    className={`w-4 h-4 text-gray-500 group-hover:text-neutral-dark transition-transform duration-200 ${
                                        isSectionOpen("price") ? "rotate-180" : ""
                                    }`}
                                />
                            </div>
                        </div>

                        <AnimatePresence initial={false}>
                            {isSectionOpen("price") && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden pt-3 space-y-3"
                                >
                                    {hasCustomPriceRanges ? (
                                        <div className="max-h-[215px] overflow-y-auto pr-1 space-y-2.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                            {priceMetadata.ranges.map((rng, rIdx) => {
                                                const isChecked = selectedFilters.price_ranges?.some(
                                                    (r) => isRangeMatch(r, rng)
                                                );
                                                const minNum = rng.min !== null && rng.min !== undefined && rng.min !== "" ? Number(rng.min) : null;
                                                const maxNum = rng.max !== null && rng.max !== undefined && rng.max !== "" ? Number(rng.max) : null;
                                                const displayLabel = rng.label || (
                                                    minNum !== null && maxNum !== null
                                                        ? `${CurrencySymbol()} ${minNum.toLocaleString("es-PE")} - ${CurrencySymbol()} ${maxNum.toLocaleString("es-PE")}`
                                                        : minNum !== null
                                                            ? `Más de ${CurrencySymbol()} ${minNum.toLocaleString("es-PE")}`
                                                            : `Hasta ${CurrencySymbol()} ${maxNum.toLocaleString("es-PE")}`
                                                );
                                                return (
                                                    <label
                                                        key={rIdx}
                                                        className="group flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 hover:text-neutral-dark transition-colors select-none py-0.5"
                                                        onClick={() => togglePriceRange(rng)}
                                                    >
                                                        <div
                                                            className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${
                                                                isChecked
                                                                    ? "bg-neutral-dark border-neutral-dark text-white shadow-xs"
                                                                    : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                            }`}
                                                        >
                                                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                        </div>
                                                        <span className={`text-sm leading-tight transition-colors ${isChecked ? "font-bold text-neutral-dark" : "font-medium text-gray-700 group-hover:text-neutral-dark"}`}>
                                                            {displayLabel}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    ) : hasPriceRange ? (
                                        <PriceRangeSlider
                                            min={priceMetadata.min}
                                            max={priceMetadata.max}
                                            step={priceMetadata.step}
                                            value={selectedFilters.price || [priceMetadata.min, priceMetadata.max]}
                                            onChange={(range) =>
                                                setSelectedFilters((prev) => ({ ...prev, price: range }))
                                            }
                                        />
                                    ) : null}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {/* Botón Borrar Filtros Pill */}
                {totalActiveFilters > 0 && (
                    <button
                        onClick={clearAllFilters}
                        className="w-full py-2.5 px-4 border border-gray-300 rounded-full text-xs font-bold text-primary hover:bg-neutral-dark hover:text-white hover:border-neutral-dark transition-all text-center mt-4 shadow-xs inline-flex items-center justify-center gap-2"
                    >
                        <X className="w-4 h-4" />
                        <span>Borrar todos los filtros</span>
                    </button>
                )}
            </div>
        );
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <section
            id={data?.element_id || undefined}
            className="min-h-screen bg-white text-neutral-dark pt-28 sm:pt-32 md:pt-36 lg:pt-40"
        >
            {/* Breadcrumb Navigation matching mockup */}
            <div className="max-w-[2000px] mx-auto px-[3%] pb-6">
                <nav className="flex items-center gap-1.5 text-sm font-medium text-neutral-light" aria-label="Breadcrumb">
                    <a href="/tienda" className="hover:text-neutral-dark transition-colors">Tienda</a>
                    {routeCategory && (
                        <>
                            <ChevronRight className="w-3 h-3 text-gray-400" />
                            <span className="hover:text-neutral-dark transition-colors">{routeCategory.name}</span>
                        </>
                    )}
                    {routeSubcategory && (
                        <>
                            <ChevronRight className="w-3 h-3 text-gray-400" />
                            <span className="text-neutral-dark font-bold">{routeSubcategory.name}</span>
                        </>
                    )}
                    {!routeCategory && !routeSubcategory && data?.title && (
                        <>
                            <ChevronRight className="w-3 h-3 text-gray-400" />
                            <span className="text-neutral-dark font-bold">{data.title}</span>
                        </>
                    )}
                </nav>
            </div>

            {/* Hero Banner Container */}
            <div className="max-w-[2000px] mx-auto px-[3%] mb-8">
                <div className="relative w-full rounded-3xl overflow-hidden shadow-lg bg-primary min-h-[260px] md:min-h-[340px] lg:min-h-[350px] flex items-center p-6 sm:p-8 md:p-12">
                    {/* Background image or subtle pattern */}
                    {bannerImgUrl ? (
                        <>
                            <img
                                src={bannerImgUrl}
                                alt={bannerTitle}
                                className="absolute inset-0 w-full h-full object-cover object-center"
                                onError={(e) => { e.target.style.display = "none"; }}
                            />
                            {/* Dark gradient overlay to make white text pop */}
                            <div className="absolute inset-0 bg-gradient-to-r from-neutral-dark/85 via-neutral-dark/55 to-transparent" />
                        </>
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900">
                            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
                        </div>
                    )}

                    {/* Text Overlay Content in Crisp White */}
                    <div className="relative z-10 max-w-2xl space-y-2.5">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-md">
                            {bannerTitle}
                        </h1>
                        {bannerDescription && (
                            <p className="text-sm md:text-base text-gray-200/90 font-medium leading-relaxed max-w-xl drop-shadow-sm">
                                {bannerDescription}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Layout Content */}
            <div className="max-w-[2000px] mx-auto px-[3%] pb-16">
                <div className="grid grid-cols-12 gap-16">

                    {/* ── Desktop Left Sidebar (Filtros) ───────────────────────── */}
                    <aside className="hidden lg:block col-span-3">
                        <div className="sticky top-24">
                            <FilterPanel />
                        </div>
                    </aside>

                    {/* ── Right Products Area ────────────────────────────────────── */}
                    <div className="col-span-12 lg:col-span-9 min-w-0">

                        {/* Top Toolbar: Sort options & Mobile filter button */}
                        <div className="flex items-center justify-between lg:justify-end mb-6 pb-3">
                            {/* Mobile filter button */}
                            <div className="flex items-center lg:hidden">
                                <button
                                    onClick={() => setMobileFiltersOpen(true)}
                                    className="flex items-center gap-2 px-4 py-2 border border-gray-200/90 rounded-full text-xs font-bold text-primary bg-white shadow-xs hover:border-gray-400 transition-all"
                                >
                                    <Filter className="w-3.5 h-3.5" />
                                    <span>Filtros</span>
                                    {totalActiveFilters > 0 && (
                                        <span className="w-4 h-4 bg-neutral-dark text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                            {totalActiveFilters}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {/* Premium Sort dropdown */}
                            <div className="relative flex items-center">
                                <span className="hidden sm:inline-block text-xs font-bold text-gray-700 me-2.5">
                                    Ordenar por:
                                </span>
                                <div className="relative">
                                    <select
                                        value={`${selectedFilters.sort[0]?.selector}:${selectedFilters.sort[0]?.desc ? "desc" : "asc"}`}
                                        onChange={(e) => {
                                            const [selector, order] = e.target.value.split(":");
                                            setSelectedFilters((prev) => ({
                                                ...prev,
                                                sort: [{ selector, desc: order === "desc" }],
                                            }));
                                        }}
                                        className="appearance-none pl-4 pr-9 py-3 text-xs md:text-sm bg-white border border-gray-200/90 rounded-xl cursor-pointer focus:outline-none focus:border-neutral-dark font-semibold text-primary shadow-xs hover:border-gray-400 transition-all"
                                    >
                                        {sortOptions.map((o, idx) => (
                                            <option key={idx} value={o.value}>{o.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-light pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        {/* Products Grid: 3 Columns Desktop matching mockup */}
                        <div className="relative min-h-[400px]">
                            {loading ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {Array.from({ length: 6 }).map((_, i) => (
                                        <div key={i} className="aspect-[3/4] bg-gray-100 rounded-2xl animate-pulse" />
                                    ))}
                                </div>
                            ) : showNoResults ? (
                                <div className="flex flex-col items-center justify-center py-16 text-center">
                                    <ShoppingBag className="w-10 h-10 text-gray-300 mb-3" />
                                    <h3 className="text-base font-bold text-gray-800">No hay productos disponibles</h3>
                                    <p className="text-xs text-gray-400 mt-1 max-w-xs">
                                        Intenta ajustar los filtros de búsqueda para encontrar lo que necesitas.
                                    </p>
                                    <button
                                        onClick={clearAllFilters}
                                        className="mt-4 px-4 py-2 bg-neutral-dark text-white text-xs font-semibold rounded-full hover:bg-primary transition-colors"
                                    >
                                        Limpiar filtros
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {products.map((product, idx) => (
                                        <CardProductLarBis
                                            key={product.id || idx}
                                            product={product}
                                            data={data}
                                            cart={cart}
                                            setCart={setCart}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Pagination Bar redondeada estilo Blog LarBis */}
                        {pagination.totalPages > 1 && (
                            <div className="flex justify-center items-center gap-2 sm:gap-3 pt-12 pb-4">
                                <button
                                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                                    disabled={pagination.currentPage === 1}
                                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-gray-200 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed hover:border-gray-400 hover:text-black transition-colors cursor-pointer bg-white"
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    {[...Array(pagination.totalPages)].map((_, index) => {
                                        const pageNumber = index + 1;
                                        if (
                                            pageNumber === 1 ||
                                            pageNumber === pagination.totalPages ||
                                            (pageNumber >= pagination.currentPage - 1 && pageNumber <= pagination.currentPage + 1)
                                        ) {
                                            return (
                                                <button
                                                    key={pageNumber}
                                                    onClick={() => handlePageChange(pageNumber)}
                                                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                                                        pagination.currentPage === pageNumber
                                                            ? "bg-[#222222] text-white shadow-xs"
                                                            : "border border-gray-200 text-gray-700 hover:border-gray-400 hover:text-black bg-white"
                                                    }`}
                                                >
                                                    {pageNumber}
                                                </button>
                                            );
                                        } else if (
                                            pageNumber === pagination.currentPage - 2 ||
                                            pageNumber === pagination.currentPage + 2
                                        ) {
                                            return (
                                                <span key={pageNumber} className="px-1 text-gray-400 text-sm select-none">
                                                    ...
                                                </span>
                                            );
                                        }
                                        return null;
                                    })}
                                </div>

                                <button
                                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                                    disabled={pagination.currentPage === pagination.totalPages}
                                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-gray-200 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed hover:border-gray-400 hover:text-black transition-colors cursor-pointer bg-white"
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        )}

                    </div>
                </div>
            </div>

            {/* Mobile Drawer Filter */}
            <AnimatePresence>
                {mobileFiltersOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-neutral-dark/40 z-40 lg:hidden"
                            onClick={() => setMobileFiltersOpen(false)}
                        />
                        <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            className="fixed left-0 top-0 h-full w-80 max-w-[85vw] bg-white z-50 lg:hidden shadow-2xl p-6 overflow-y-auto"
                        >
                            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
                                <h2 className="font-bold text-sm text-neutral-dark uppercase">FILTROS</h2>
                                <button onClick={() => setMobileFiltersOpen(false)}>
                                    <X className="w-5 h-5 text-neutral-light" />
                                </button>
                            </div>
                            <FilterPanel />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </section>
    );
};

export default CatalogoFiltrosLarBis;
