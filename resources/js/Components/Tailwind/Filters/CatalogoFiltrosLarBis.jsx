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
const PriceRangeSlider = ({ min = 0, max = 10000, value, onChange }) => {
    const [localMin, setLocalMin] = useState(value?.[0] ?? min);
    const [localMax, setLocalMax] = useState(value?.[1] ?? max);

    useEffect(() => {
        setLocalMin(value?.[0] ?? min);
        setLocalMax(value?.[1] ?? max);
    }, [value, min, max]);

    const handleMinChange = (e) => {
        const val = Math.min(Number(e.target.value), localMax - 1);
        setLocalMin(val);
    };
    const handleMaxChange = (e) => {
        const val = Math.max(Number(e.target.value), localMin + 1);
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
                <span>{CurrencySymbol()} {Number(localMax).toLocaleString("es-PE")}+</span>
            </div>

            {/* Dual range slider */}
            <div className="relative h-7 flex items-center">
                {/* Background Track */}
                <div className="absolute w-full h-2 bg-gray-200 rounded-full" />

                {/* Active Highlight Range Track (Black / Primary) */}
                <div
                    className="absolute h-2 bg-black rounded-full transition-all"
                    style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
                />

                {/* Min Handle Input */}
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={Math.max(1, Math.floor((max - min) / 100))}
                    value={localMin}
                    onChange={handleMinChange}
                    onMouseUp={handleCommit}
                    onTouchEnd={handleCommit}
                    className="absolute w-full h-2 appearance-none bg-transparent pointer-events-none 
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:active:cursor-grabbing [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
                    style={{ zIndex: localMin > max - (max - min) * 0.1 ? 5 : 3 }}
                />

                {/* Max Handle Input */}
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={Math.max(1, Math.floor((max - min) / 100))}
                    value={localMax}
                    onChange={handleMaxChange}
                    onMouseUp={handleCommit}
                    onTouchEnd={handleCommit}
                    className="absolute w-full h-2 appearance-none bg-transparent pointer-events-none 
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-black [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:active:cursor-grabbing [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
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
            <div className="relative h-7 flex items-center">
                <div className="absolute w-full h-2 bg-gray-200 rounded-full" />
                <div
                    className="absolute h-2 bg-black rounded-full transition-all"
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
                    className="absolute w-full h-2 appearance-none bg-transparent cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
                        [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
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
    const [priceMetadata, setPriceMetadata] = useState({ min: 0, max: 10000 });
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

        return {
            brand_id: initialBrand,
            category_id: initialCategory,
            subcategory_id: initialSubcategory,
            price: null,
            attribute_values: {}, // { [attrId]: [value, ...] }
            name: GET.search || null,
            sort: initialSort,
            is_master: data?.is_master !== false ? 1 : 0,
        };
    });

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

        if (filters.price && Array.isArray(filters.price) && filters.price.length === 2) {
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
                        ["item_attribute.value", "=", v],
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

                if (response?.summary?.priceRange) {
                    setPriceMetadata({
                        min: Number(response.summary.priceRange.min) || 0,
                        max: Number(response.summary.priceRange.max) || 0,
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
            setSubcategories(filteredData.subcategories || []);
            if (filteredData.attributes) {
                setAttributes(filteredData.attributes);
            }
        }
        if (!hasSearched) setLoading(true);
    }, [filteredData]);

    const isPendingSlugResolution =
        (Boolean(GET.category) && selectedFilters.category_id.length === 0) ||
        (Boolean(GET.subcategory) && selectedFilters.subcategory_id.length === 0) ||
        (Boolean(GET.brand) && selectedFilters.brand_id.length === 0);

    useEffect(() => {
        if (isPendingSlugResolution) {
            convertSlugsToIds();
        }
    }, [convertSlugsToIds, isPendingSlugResolution]);

    useEffect(() => {
        if (!isPendingSlugResolution) {
            fetchProducts(1, hasSearched);
        }
    }, [selectedFilters, isPendingSlugResolution]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const toggleAttributeValue = (attrId, value) => {
        setSelectedFilters((prev) => {
            const curr = prev.attribute_values?.[attrId] || [];
            const updated = curr.includes(value)
                ? curr.filter((v) => v !== value)
                : [...curr, value];
            return {
                ...prev,
                attribute_values: {
                    ...prev.attribute_values,
                    [attrId]: updated,
                },
            };
        });
    };

    const clearAllFilters = () => {
        setSelectedFilters((prev) => ({
            ...prev,
            brand_id: [],
            price: null,
            attribute_values: {},
            name: null,
        }));
    };

    const totalActiveFilters =
        (selectedFilters.brand_id?.length || 0) +
        (selectedFilters.price ? 1 : 0) +
        Object.values(selectedFilters.attribute_values || {}).reduce((acc, v) => acc + v.length, 0);

    // Current subcategory & parent category metadata for Breadcrumbs and Banner
    const currentSubcategory = subcategories.find((s) => selectedFilters.subcategory_id.includes(s.id));
    const currentCategory = categories.find((c) =>
        selectedFilters.category_id.includes(c.id) ||
        (currentSubcategory && (currentSubcategory.category_id === c.id || currentSubcategory.categories?.some?.(cat => cat.id === c.id)))
    );

    const bannerTitle = currentSubcategory?.name || currentCategory?.name || data?.title || "Catálogo de Productos";
    const bannerDescription = currentSubcategory?.description || currentCategory?.description || data?.subtitle || null;

    const bannerImgUrl = (() => {
        // 1. Banner explícito de la subcategoría
        if (currentSubcategory?.banner) {
            const img = currentSubcategory.banner;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/sub_category/${img}`;
        }
        // 2. Banner explícito de la categoría padre
        if (currentCategory?.banner) {
            const img = currentCategory.banner;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/category/${img}`;
        }
        // 3. Imagen de portada de la subcategoría (fallback)
        if (currentSubcategory?.image) {
            const img = currentSubcategory.image;
            return img.startsWith("http") || img.startsWith("/")
                ? img
                : `/storage/images/sub_category/${img}`;
        }
        // 4. Imagen de portada de la categoría (fallback)
        if (currentCategory?.image) {
            const img = currentCategory.image;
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
        const filterableAttributes = attributes.filter(
            (attr) => attr.values && attr.values.length > 1
        );
        const hasPriceRange = priceMetadata.max > priceMetadata.min;
        const hasAvailableFilters =
            filterableAttributes.length > 0 || hasPriceRange || totalActiveFilters > 0;

        if (!hasAvailableFilters || (pagination.totalItems <= 1 && totalActiveFilters === 0)) {
            return (
                <div className="bg-gray-50/80 border border-gray-200/80 rounded-2xl p-6 text-center space-y-3.5 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 flex items-center justify-center mx-auto text-gray-400 shadow-xs">
                        <SlidersHorizontal size={22} strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-xs font-bold text-primaryuppercase tracking-wider">
                            Sin filtros adicionales
                        </h3>
                        <p className="text-xs text-neutral-light leading-relaxed max-w-[200px] mx-auto">
                            No hay suficientes productos en esta sección para aplicar filtros.
                        </p>
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-7">
                {/* Header FILTROS */}
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h2 className="font-extrabold text-sm text-neutral-dark tracking-wider uppercase">
                        FILTROS
                    </h2>
                    {totalActiveFilters > 0 && (
                        <button
                            onClick={clearAllFilters}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 hover:text-nuetral-dark transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Limpiar</span>
                        </button>
                    )}
                </div>

                {/* Atributos Dinámicos (ejemplo: Uso, Potencia, Cobertura, etc.) */}
                {filterableAttributes.map((attr) => {
                    const selectedVals = selectedFilters.attribute_values?.[attr.id] || [];
                    const isNumericAttr = attr.values?.every((v) => !isNaN(Number(v)));

                    return (
                        <div key={attr.id} className="space-y-3">
                            <h3 className="text-sm font-bold text-neutral-dark">
                                {attr.name} {attr.unit ? `(${attr.unit})` : ""}
                            </h3>

                            {isNumericAttr && attr.values?.length > 3 ? (
                                /* Range slider para atributos numéricos (Potencia, Cobertura) */
                                <AttributeRangeSlider
                                    min={Math.min(...attr.values.map(Number))}
                                    max={Math.max(...attr.values.map(Number))}
                                    unit={attr.unit || ""}
                                    value={selectedVals[0] ? Number(selectedVals[0]) : null}
                                    onChange={(val) => toggleAttributeValue(attr.id, String(val))}
                                />
                            ) : (
                                /* Lista de Checkboxes para atributos de texto (Uso: Interior, Exterior, Industrial) */
                                <div className="space-y-2.5">
                                    {(attr.values || []).map((val) => {
                                        const isChecked = selectedVals.includes(val);
                                        return (
                                            <label
                                                key={val}
                                                className="group flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 hover:text-nuetral-dark transition-colors select-none py-0.5"
                                                onClick={() => toggleAttributeValue(attr.id, val)}
                                            >
                                                <div
                                                    className={`w-4.5 h-4.5 min-w-[18px] max-w-[18px] min-h-[18px] max-h-[18px] rounded-[6px] border flex items-center justify-center transition-all shrink-0 ${isChecked
                                                        ? "bg-nuetral-dark border-nuetral-dark text-white shadow-xs"
                                                        : "bg-white border-gray-300 group-hover:border-gray-400 group-hover:bg-gray-50"
                                                        }`}
                                                >
                                                    {isChecked && <Check className="w-3.5 h-3.5 stroke-[3] text-white" />}
                                                </div>
                                                <span className="text-sm font-medium text-gray-700 group-hover:text-nuetral-dark leading-tight">
                                                    {val}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* Rango de precio */}
                {hasPriceRange && (
                    <div className="space-y-3 pt-3 border-t border-gray-100">
                        <h3 className="text-sm font-bold text-neutral-dark">
                            Rango de precio
                        </h3>
                        <PriceRangeSlider
                            min={priceMetadata.min}
                            max={priceMetadata.max}
                            value={selectedFilters.price || [priceMetadata.min, priceMetadata.max]}
                            onChange={(range) =>
                                setSelectedFilters((prev) => ({ ...prev, price: range }))
                            }
                        />
                    </div>
                )}

                {/* Botón Borrar Filtros Pill */}
                {totalActiveFilters > 0 && (
                    <button
                        onClick={clearAllFilters}
                        className="w-full py-2.5 px-4 border border-gray-300 rounded-full text-xs font-bold text-primaryhover:bg-nuetral-dark hover:text-white hover:border-nuetral-dark transition-all text-center mt-4 shadow-xs inline-flex items-center justify-center gap-2"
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
            className="min-h-screen bg-white text-neutral-dark pt-16 lg:pt-20"
        >
            {/* Breadcrumb Navigation matching mockup */}
            <div className="max-w-[2000px] mx-auto px-[3%] pb-6">
                <nav className="flex items-center gap-1.5 text-sm font-medium text-neutral-light" aria-label="Breadcrumb">
                    <a href="/tienda" className="hover:text-nuetral-dark transition-colors">Tienda</a>
                    {currentCategory && (
                        <>
                            <ChevronRight className="w-3 h-3 text-gray-400" />
                            <span className="hover:text-nuetral-dark transition-colors">{currentCategory.name}</span>
                        </>
                    )}
                    {currentSubcategory && (
                        <>
                            <ChevronRight className="w-3 h-3 text-gray-400" />
                            <span className="text-neutral-dark font-bold">{currentSubcategory.name}</span>
                        </>
                    )}
                    {!currentCategory && !currentSubcategory && data?.title && (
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
                            <div className="absolute inset-0 bg-gradient-to-r from-nuetral-dark/85 via-nuetral-dark/55 to-transparent" />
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
                                    className="flex items-center gap-2 px-4 py-2 border border-gray-200/90 rounded-full text-xs font-bold text-primarybg-white shadow-xs hover:border-gray-400 transition-all"
                                >
                                    <Filter className="w-3.5 h-3.5" />
                                    <span>Filtros</span>
                                    {totalActiveFilters > 0 && (
                                        <span className="w-4 h-4 bg-nuetral-dark text-white text-[10px] font-bold rounded-full flex items-center justify-center">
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
                                        className="appearance-none pl-4 pr-9 py-3 text-xs md:text-sm bg-white border border-gray-200/90 rounded-xl cursor-pointer focus:outline-none focus:border-nuetral-dark font-semibold text-primaryshadow-xs hover:border-gray-400 transition-all"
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
                                        className="mt-4 px-4 py-2 bg-nuetral-dark text-white text-xs font-semibold rounded-full hover:bg-primarytransition-colors"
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
                            className="fixed inset-0 bg-nuetral-dark/40 z-40 lg:hidden"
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
