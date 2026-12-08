import React, { useState, useEffect } from "react";
import Modal from "@Adminto/Modal";
import Swal from "sweetalert2";

const ModalCategoryAttributes = ({ modalRef, category, onSaved }) => {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [attributes, setAttributes] = useState([]);
    const [filterVisibility, setFilterVisibility] = useState({
        show_category: true,
        show_subcategory: true,
        show_price: true,
    });
    const [priceFilter, setPriceFilter] = useState({
        display_type: "slider",
        step: 10,
        ranges: [],
    });
    const [activeAttrId, setActiveAttrId] = useState("price");

    const loadCategoryAttributes = async (catId) => {
        if (!catId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/category-attributes/${catId}`);
            const data = await res.json();
            if (res.ok && data.status === 200) {
                const rawAttrs = data.data?.attributes || [];
                const sortedAttrs = [...rawAttrs].sort(
                    (a, b) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0)
                );
                setAttributes(sortedAttrs);

                if (data.data?.filter_visibility) {
                    setFilterVisibility(data.data.filter_visibility);
                } else if (data.data?.price_filter) {
                    setFilterVisibility({
                        show_category: data.data.price_filter.show_category !== false,
                        show_subcategory: data.data.price_filter.show_subcategory !== false,
                        show_price: data.data.price_filter.show_price !== false,
                    });
                }

                if (data.data?.price_filter) {
                    const loadedRanges = Array.isArray(data.data.price_filter.ranges) ? data.data.price_filter.ranges : [];
                    const loadedType = data.data.price_filter.display_type || (loadedRanges.length > 0 ? "ranges" : "slider");
                    setPriceFilter({
                        display_type: loadedType,
                        step: data.data.price_filter.step !== undefined ? Number(data.data.price_filter.step) : 10,
                        ranges: loadedRanges,
                    });
                } else {
                    setPriceFilter({
                        display_type: "slider",
                        step: 10,
                        ranges: [],
                    });
                }

                setActiveAttrId((prev) => (prev ? prev : "price"));
            } else {
                throw new Error(data.message || "Error al cargar atributos");
            }
        } catch (err) {
            console.error("Error loading category attributes:", err);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: "No se pudieron cargar los atributos de esta categoría.",
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (category?.id) {
            loadCategoryAttributes(category.id);
        } else {
            setAttributes([]);
            setActiveAttrId("price");
            setFilterVisibility({
                show_category: true,
                show_subcategory: true,
                show_price: true,
            });
            setPriceFilter({
                display_type: "slider",
                step: 10,
                ranges: [],
            });
        }
    }, [category?.id]);

    const activeAttr = attributes.find((a) => a.id === activeAttrId);

    // ─── Ordenación de Atributos (Mover Arriba / Abajo) ───────────────────────────
    const moveAttributeUp = (index) => {
        if (index <= 0) return;
        setAttributes((prev) => {
            const nextList = [...prev];
            const temp = nextList[index];
            nextList[index] = nextList[index - 1];
            nextList[index - 1] = temp;
            return nextList.map((a, i) => ({ ...a, order_index: i + 1 }));
        });
    };

    const moveAttributeDown = (index) => {
        if (index >= attributes.length - 1) return;
        setAttributes((prev) => {
            const nextList = [...prev];
            const temp = nextList[index];
            nextList[index] = nextList[index + 1];
            nextList[index + 1] = temp;
            return nextList.map((a, i) => ({ ...a, order_index: i + 1 }));
        });
    };

    const handleAttrOrderChange = (attrId, newOrder) => {
        setAttributes((prev) => {
            const val = newOrder === "" ? "" : Number(newOrder);
            const updated = prev.map((a) => (a.id === attrId ? { ...a, order_index: val } : a));
            return updated.sort((a, b) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0));
        });
    };

    const toggleAttributeVisibility = (attrId) => {
        setAttributes((prev) =>
            prev.map((a) => (a.id === attrId ? { ...a, visible: !(a.visible !== false) } : a))
        );
    };

    // ─── Handlers para Atributos Normales ─────────────────────────────────────────
    const handleDisplayTypeChange = (newType) => {
        setAttributes((prev) =>
            prev.map((a) => {
                if (a.id !== activeAttrId) return a;
                let updatedRanges = a.ranges || [];
                if (newType === "ranges" && updatedRanges.length === 0) {
                    updatedRanges = [{ label: "Rango 1", min: 0, max: 100 }];
                }
                return {
                    ...a,
                    display_type: newType,
                    ranges: updatedRanges,
                };
            })
        );
    };

    const handleAddRange = () => {
        if (!activeAttrId || activeAttrId === "price") return;
        setAttributes((prev) =>
            prev.map((a) => {
                if (a.id !== activeAttrId) return a;
                const ranges = a.ranges || [];
                const last = ranges[ranges.length - 1];
                const nextMin = last && last.max !== undefined && last.max !== null ? Number(last.max) : 0;
                const nextMax = nextMin + 100;
                const newRange = {
                    label: `De ${nextMin} a ${nextMax}${a.unit ? ` ${a.unit}` : ""}`,
                    min: nextMin,
                    max: nextMax,
                };
                return {
                    ...a,
                    ranges: [...ranges, newRange],
                };
            })
        );
    };

    const handleRemoveRange = (idx) => {
        if (!activeAttrId || activeAttrId === "price") return;
        setAttributes((prev) =>
            prev.map((a) => {
                if (a.id !== activeAttrId) return a;
                const ranges = (a.ranges || []).filter((_, i) => i !== idx);
                return {
                    ...a,
                    ranges,
                };
            })
        );
    };

    const handleRangeChange = (idx, field, value) => {
        if (!activeAttrId || activeAttrId === "price") return;
        setAttributes((prev) =>
            prev.map((a) => {
                if (a.id !== activeAttrId) return a;
                const ranges = [...(a.ranges || [])];
                ranges[idx] = {
                    ...ranges[idx],
                    [field]: field === "label" ? value : value === "" ? "" : Number(value),
                };
                return {
                    ...a,
                    ranges,
                };
            })
        );
    };

    // ─── Handlers para Filtro de Precio ───────────────────────────────────────────
    const handlePriceDisplayTypeChange = (newType) => {
        setPriceFilter((prev) => {
            let ranges = prev.ranges || [];
            if (newType === "ranges" && ranges.length === 0) {
                ranges = [
                    { label: "Hasta S/ 100", min: 0, max: 100 },
                    { label: "S/ 100 a S/ 500", min: 100, max: 500 },
                    { label: "Más de S/ 500", min: 500, max: 99999 },
                ];
            }
            return {
                ...prev,
                display_type: newType,
                ranges,
            };
        });
    };

    const handlePriceStepChange = (val) => {
        const stepNum = val === "" ? "" : Math.max(1, Number(val));
        setPriceFilter((prev) => ({
            ...prev,
            step: stepNum,
        }));
    };

    const handleAddPriceRange = () => {
        setPriceFilter((prev) => {
            const ranges = prev.ranges || [];
            const last = ranges[ranges.length - 1];
            const nextMin = last && last.max !== undefined && last.max !== null ? Number(last.max) : 0;
            const nextMax = nextMin + 100;
            return {
                ...prev,
                display_type: "ranges",
                ranges: [
                    ...ranges,
                    {
                        label: `S/ ${nextMin} a S/ ${nextMax}`,
                        min: nextMin,
                        max: nextMax,
                    },
                ],
            };
        });
    };

    const handleRemovePriceRange = (idx) => {
        setPriceFilter((prev) => ({
            ...prev,
            ranges: (prev.ranges || []).filter((_, i) => i !== idx),
        }));
    };

    const handlePriceRangeChange = (idx, field, value) => {
        setPriceFilter((prev) => {
            const ranges = [...(prev.ranges || [])];
            ranges[idx] = {
                ...ranges[idx],
                [field]: field === "label" ? value : value === "" ? "" : Number(value),
            };
            return {
                ...prev,
                ranges,
            };
        });
    };

    // ─── Guardar Configuración General ────────────────────────────────────────────
    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!category?.id) return;

        setSaving(true);
        try {
            const finalPriceDisplayType = priceFilter.display_type || "slider";
            const finalPriceRanges = finalPriceDisplayType === "slider" ? [] : (priceFilter.ranges || []);

            const res = await fetch("/api/admin/category-attributes/save", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN":
                        document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "",
                },
                body: JSON.stringify({
                    category_id: category.id,
                    price_filter: {
                        ...priceFilter,
                        display_type: finalPriceDisplayType,
                        ranges: finalPriceRanges,
                        show_category: filterVisibility.show_category,
                        show_subcategory: filterVisibility.show_subcategory,
                        show_price: filterVisibility.show_price,
                    },
                    attributes: attributes.map((a, idx) => ({
                        id: a.id,
                        display_type: a.display_type,
                        order_index: a.order_index !== undefined && a.order_index !== "" ? Number(a.order_index) : idx + 1,
                        visible: a.visible !== false,
                        ranges: a.ranges || [],
                    })),
                }),
            });

            const data = await res.json();
            if (res.ok && data.status === 200) {
                Swal.fire({
                    icon: "success",
                    title: "Configuración guardada",
                    text: data.message || "Filtros y visibilidad actualizados con éxito",
                    timer: 2000,
                    showConfirmButton: false,
                });
                if (modalRef?.current) {
                    $(modalRef.current).modal("hide");
                }
                if (onSaved) onSaved();
            } else {
                throw new Error(data.message || "Error al guardar");
            }
        } catch (err) {
            console.error("Error saving category attributes:", err);
            Swal.fire({
                icon: "error",
                title: "Error al guardar",
                text: err.message || "Ocurrió un error al guardar la configuración.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            modalRef={modalRef}
            title={
                <div className="d-flex align-items-center gap-2">
                    <i className="fas fa-sliders-h text-primary"></i>
                    <span>
                        Configurar Filtros del Catálogo — <b>{category?.name || "Categoría"}</b>
                    </span>
                </div>
            }
            size="xl"
            btnSubmitText="Guardar Cambios"
            onSubmit={handleSave}
            loading={saving}
        >
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                    <p className="mt-2 text-muted small">Cargando configuración de filtros y atributos...</p>
                </div>
            ) : (
                <div className="row g-3">
                    {/* Columna Izquierda: Menú de Filtros y Atributos */}
                    <div className="col-12 col-md-4 col-lg-3 border-end">
                        {/* 1. Filtros Principales / Generales */}
                        <div className="mb-3">
                            <label className="form-label fw-bold text-muted small text-uppercase mb-2">
                                Filtros Principales
                            </label>
                            <div className="list-group rounded-3 border">
                                {/* Toggle Categoría */}
                                <div className="list-group-item p-2.5 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-2">
                                        <i className="fas fa-folder text-warning"></i>
                                        <span className="small fw-semibold text-dark">Categorías</span>
                                    </div>
                                    <div className="form-check form-switch m-0">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            role="switch"
                                            checked={filterVisibility.show_category}
                                            onChange={(e) =>
                                                setFilterVisibility((prev) => ({
                                                    ...prev,
                                                    show_category: e.target.checked,
                                                }))
                                            }
                                            title="Mostrar/ocultar filtro de categoría en esta categoría"
                                        />
                                    </div>
                                </div>

                                {/* Toggle Subcategoría */}
                                <div className="list-group-item p-2.5 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-2">
                                        <i className="fas fa-folder-open text-info"></i>
                                        <span className="small fw-semibold text-dark">Subcategorías</span>
                                    </div>
                                    <div className="form-check form-switch m-0">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            role="switch"
                                            checked={filterVisibility.show_subcategory}
                                            onChange={(e) =>
                                                setFilterVisibility((prev) => ({
                                                    ...prev,
                                                    show_subcategory: e.target.checked,
                                                }))
                                            }
                                            title="Mostrar/ocultar filtro de subcategoría en esta categoría"
                                        />
                                    </div>
                                </div>

                                {/* Toggle y Configuración de Precio */}
                                <div
                                    onClick={() => setActiveAttrId("price")}
                                    className={`list-group-item p-2.5 d-flex align-items-center justify-content-between cursor-pointer transition-all ${
                                        activeAttrId === "price"
                                            ? "bg-light border-primary border-start border-3 fw-bold"
                                            : ""
                                    }`}
                                    style={{ cursor: "pointer" }}
                                >
                                    <div className="d-flex align-items-center gap-2 min-w-0">
                                        <i className="fas fa-tag text-success"></i>
                                        <div>
                                            <span className="small fw-bold text-dark d-block">
                                                Rango de Precio
                                            </span>
                                            <small className="text-muted" style={{ fontSize: "10px" }}>
                                                {priceFilter.display_type === "ranges"
                                                    ? `${priceFilter.ranges?.length || 0} rangos`
                                                    : `Slider (Paso: ${priceFilter.step || 10})`}
                                            </small>
                                        </div>
                                    </div>
                                    <div className="form-check form-switch m-0" onClick={(e) => e.stopPropagation()}>
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            role="switch"
                                            checked={filterVisibility.show_price}
                                            onChange={(e) =>
                                                setFilterVisibility((prev) => ({
                                                    ...prev,
                                                    show_price: e.target.checked,
                                                }))
                                            }
                                            title="Mostrar/ocultar filtro de precio"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Lista de Atributos Específicos */}
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <label className="form-label fw-bold text-muted small text-uppercase mb-0">
                                    Atributos ({attributes.length})
                                </label>
                                <small className="text-muted" style={{ fontSize: "11px" }}>
                                    Usa ▲▼ para ordenar
                                </small>
                            </div>

                            {attributes.length === 0 ? (
                                <div className="alert alert-light border small text-muted p-2">
                                    {category?.id === "global"
                                        ? "No se encontraron atributos en uso por productos de la tienda."
                                        : "No se encontraron atributos en los productos de esta categoría."}
                                </div>
                            ) : (
                                <div
                                    className="list-group list-group-flush border rounded-3 overflow-auto"
                                    style={{ maxHeight: "360px" }}
                                >
                                    {attributes.map((attr, idx) => {
                                        const isSelected = attr.id === activeAttrId;
                                        const isRanges = attr.display_type === "ranges";
                                        const isSlider = attr.display_type === "slider";
                                        const isVisible = attr.visible !== false;

                                        return (
                                            <div
                                                key={attr.id}
                                                onClick={() => setActiveAttrId(attr.id)}
                                                className={`list-group-item text-start p-2.5 transition-all d-flex align-items-center justify-content-between gap-1 select-none ${
                                                    isSelected
                                                        ? "bg-light border-primary border-start border-3 fw-bold"
                                                        : "hover-bg-light"
                                                } ${!isVisible ? "opacity-60" : ""}`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                {/* Botones de posición / orden */}
                                                <div
                                                    className="d-flex flex-column align-items-center me-1.5 shrink-0"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <button
                                                        type="button"
                                                        className="btn btn-xs btn-link p-0 text-muted"
                                                        disabled={idx === 0}
                                                        onClick={() => moveAttributeUp(idx)}
                                                        title="Mover arriba"
                                                        style={{ fontSize: "11px", lineHeight: "1" }}
                                                    >
                                                        <i className="fas fa-chevron-up"></i>
                                                    </button>
                                                    <span
                                                        className="badge bg-light text-dark border px-1 my-0.5"
                                                        style={{ fontSize: "9px" }}
                                                        title={`Posición ${idx + 1}`}
                                                    >
                                                        {idx + 1}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="btn btn-xs btn-link p-0 text-muted"
                                                        disabled={idx === attributes.length - 1}
                                                        onClick={() => moveAttributeDown(idx)}
                                                        title="Mover abajo"
                                                        style={{ fontSize: "11px", lineHeight: "1" }}
                                                    >
                                                        <i className="fas fa-chevron-down"></i>
                                                    </button>
                                                </div>

                                                {/* Info del Atributo */}
                                                <div className="flex-grow-1 min-w-0">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <span
                                                            className={`text-truncate small ${!isVisible ? "text-decoration-line-through text-muted" : "text-dark fw-semibold"}`}
                                                            title={attr.name}
                                                        >
                                                            {attr.name}
                                                        </span>
                                                        {attr.unit && (
                                                            <span className="badge bg-light text-muted border ms-1" style={{ fontSize: "9px" }}>
                                                                {attr.unit}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="mt-1 d-flex align-items-center gap-1">
                                                        {!isVisible ? (
                                                            <span className="badge bg-secondary text-white font-monospace" style={{ fontSize: "9px" }}>
                                                                <i className="fas fa-eye-slash me-1"></i> Oculto
                                                            </span>
                                                        ) : isRanges ? (
                                                            <span className="badge bg-primary text-white font-monospace" style={{ fontSize: "9px" }}>
                                                                <i className="fas fa-layer-group me-1"></i>
                                                                {attr.ranges?.length || 0} rangos
                                                            </span>
                                                        ) : isSlider ? (
                                                            <span className="badge bg-info text-white font-monospace" style={{ fontSize: "9px" }}>
                                                                <i className="fas fa-sliders-h me-1"></i> Slider
                                                            </span>
                                                        ) : (
                                                            <span className="badge bg-light text-dark border font-monospace" style={{ fontSize: "9px" }}>
                                                                <i className="fas fa-check-square me-1"></i> Checkbox
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Switch / Botón de visibilidad rápida */}
                                                <div
                                                    className="ms-1 shrink-0"
                                                    onClick={(e) => e.stopPropagation()}
                                                    title={isVisible ? "Visible en catálogo (clic para ocultar)" : "Oculto en catálogo (clic para mostrar)"}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleAttributeVisibility(attr.id)}
                                                        className={`btn btn-xs ${isVisible ? "btn-soft-success" : "btn-soft-danger"} px-1 py-0.5`}
                                                    >
                                                        <i className={`fas ${isVisible ? "fa-eye" : "fa-eye-slash"}`}></i>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Columna Derecha: Configuración */}
                    <div className="col-12 col-md-8 col-lg-9">
                        {activeAttrId === "price" ? (
                            /* ─── CONFIGURACIÓN DE PRECIO ────────────────────────────── */
                            <div className="p-2">
                                <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom flex-wrap gap-2">
                                    <div>
                                        <h5 className="mb-1 text-dark d-flex align-items-center gap-2">
                                            <i className="fas fa-tag text-success"></i>
                                            <span>Filtro de Rango de Precio</span>
                                        </h5>
                                        <p className="text-muted small mb-0">
                                            Configura si el cliente filtrará el precio con barra deslizante o con rangos fijos para <b>{category?.name}</b>.
                                        </p>
                                    </div>
                                    <div className="d-flex align-items-center gap-2 bg-light border p-1.5 rounded-3">
                                        <label className="form-label mb-0 small fw-bold text-muted text-nowrap">
                                            Mostrar en catálogo:
                                        </label>
                                        <div className="form-check form-switch m-0">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                role="switch"
                                                checked={filterVisibility.show_price}
                                                onChange={(e) =>
                                                    setFilterVisibility((prev) => ({
                                                        ...prev,
                                                        show_price: e.target.checked,
                                                    }))
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Selección de Modo para Precio */}
                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark small">
                                        Modo de Visualización de Precio
                                    </label>
                                    <div className="row g-2">
                                        {/* Opción 1: Slider Continuo */}
                                        <div className="col-md-6">
                                            <div
                                                onClick={() => handlePriceDisplayTypeChange("slider")}
                                                className={`card h-100 p-3 cursor-pointer border text-center transition-all ${
                                                    priceFilter.display_type === "slider"
                                                        ? "border-primary bg-light shadow-sm"
                                                        : "border-gray-200 hover-border-secondary"
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <i className="fas fa-sliders-h fa-lg mb-2 text-info"></i>
                                                <h6 className="mb-1 fw-bold text-dark small">Slider Continuo</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                                                    Barra de dos extremos desde el menor al mayor precio vigente.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Opción 2: Rangos Personalizados */}
                                        <div className="col-md-6">
                                            <div
                                                onClick={() => handlePriceDisplayTypeChange("ranges")}
                                                className={`card h-100 p-3 cursor-pointer border text-center transition-all ${
                                                    priceFilter.display_type === "ranges"
                                                        ? "border-primary bg-light shadow-sm"
                                                        : "border-gray-200 hover-border-secondary"
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <i className="fas fa-layer-group fa-lg mb-2 text-primary"></i>
                                                <h6 className="mb-1 fw-bold text-dark small">Rangos Personalizados</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                                                    Checkboxes por intervalos fijos (ej: Hasta S/100, S/100 - S/500).
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {priceFilter.display_type === "slider" ? (
                                    /* Controles para Slider */
                                    <div className="card border-0 bg-light p-3 rounded-3 space-y-3">
                                        <div className="mb-3">
                                            <label className="form-label fw-bold text-dark small">
                                                Paso de avance del monto (Step)
                                            </label>
                                            <div className="input-group" style={{ maxWidth: "260px" }}>
                                                <span className="input-group-text bg-white fw-bold">S/</span>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    className="form-control"
                                                    placeholder="Ej: 10, 50, 100"
                                                    value={priceFilter.step ?? 10}
                                                    onChange={(e) => handlePriceStepChange(e.target.value)}
                                                />
                                            </div>
                                            <small className="text-muted mt-1 d-block">
                                                Define de cuánto en cuánto cambiará el monto al arrastrar el slider (ej: 10 avanza de 10 en 10).
                                            </small>
                                        </div>

                                        <div className="alert alert-info border-0 shadow-2xs small mb-0">
                                            <div className="d-flex align-items-start gap-2">
                                                <i className="fas fa-info-circle text-primary mt-1"></i>
                                                <div>
                                                    <b>Cálculo automático de límites de precio:</b>
                                                    <div className="text-muted mt-0.5">
                                                        En el catálogo, el valor <b>mínimo</b> tomará automáticamente el producto de esta categoría con menor costo vigente (precio final con descuento si aplica), y el valor <b>máximo</b> el de mayor costo vigente.
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Controles para Rangos de Precio */
                                    <div className="card border-0 bg-light p-3 rounded-3">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <h6 className="fw-bold mb-0 text-dark">
                                                    Intervalos de Precio
                                                </h6>
                                                <small className="text-muted">
                                                    Opciones de precio que verá el cliente como checkboxes en el catálogo.
                                                </small>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleAddPriceRange}
                                                className="btn btn-sm btn-primary d-flex align-items-center gap-1 shadow-sm"
                                            >
                                                <i className="fas fa-plus"></i>
                                                <span>Agregar Rango de Precio</span>
                                            </button>
                                        </div>

                                        {(!priceFilter.ranges || priceFilter.ranges.length === 0) ? (
                                            <div className="text-center py-4 bg-white rounded border border-dashed">
                                                <i className="fas fa-tag fa-2x text-muted mb-2"></i>
                                                <p className="text-muted small mb-2">
                                                    No has definido intervalos de precio para esta categoría.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={handleAddPriceRange}
                                                    className="btn btn-xs btn-outline-primary"
                                                >
                                                    + Crear primer rango de precio
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="table-responsive bg-white rounded border">
                                                <table className="table table-sm table-hover align-middle mb-0">
                                                    <thead className="table-light">
                                                        <tr className="small text-muted text-uppercase">
                                                            <th style={{ width: "45%" }}>Etiqueta visible</th>
                                                            <th style={{ width: "23%" }}>Mínimo (S/)</th>
                                                            <th style={{ width: "23%" }}>Máximo (S/)</th>
                                                            <th style={{ width: "9%" }} className="text-center">Quitar</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {priceFilter.ranges.map((rng, rIdx) => (
                                                            <tr key={rIdx}>
                                                                <td>
                                                                    <input
                                                                        type="text"
                                                                        className="form-control form-control-sm"
                                                                        placeholder="Ej: De S/ 0 a S/ 100"
                                                                        value={rng.label || ""}
                                                                        onChange={(e) =>
                                                                            handlePriceRangeChange(rIdx, "label", e.target.value)
                                                                        }
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <input
                                                                        type="number"
                                                                        step="any"
                                                                        className="form-control form-control-sm"
                                                                        placeholder="Min"
                                                                        value={rng.min ?? ""}
                                                                        onChange={(e) =>
                                                                            handlePriceRangeChange(rIdx, "min", e.target.value)
                                                                        }
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <input
                                                                        type="number"
                                                                        step="any"
                                                                        className="form-control form-control-sm"
                                                                        placeholder="Max"
                                                                        value={rng.max ?? ""}
                                                                        onChange={(e) =>
                                                                            handlePriceRangeChange(rIdx, "max", e.target.value)
                                                                        }
                                                                    />
                                                                </td>
                                                                <td className="text-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleRemovePriceRange(rIdx)}
                                                                        className="btn btn-xs btn-outline-danger"
                                                                        title="Eliminar este rango"
                                                                    >
                                                                        <i className="fas fa-trash-alt"></i>
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : activeAttr ? (
                            /* ─── CONFIGURACIÓN DE ATRIBUTO SELECCIONADO ────────────── */
                            <div className="p-2">
                                <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom flex-wrap gap-2">
                                    <div>
                                        <h5 className="mb-1 text-dark d-flex align-items-center gap-2">
                                            <span>{activeAttr.name}</span>
                                            {activeAttr.unit && (
                                                <span className="badge bg-soft-primary text-primary fs-6">
                                                    {activeAttr.unit}
                                                </span>
                                            )}
                                        </h5>
                                        <p className="text-muted small mb-0">
                                            Configura el tipo de visualización y el orden de aparición para esta categoría.
                                        </p>
                                    </div>
                                    <div className="d-flex align-items-center gap-3">
                                        {/* Switch Mostrar / Ocultar */}
                                        <div className="d-flex align-items-center gap-2 bg-light border p-1.5 rounded-3">
                                            <label className="form-label mb-0 small fw-bold text-muted text-nowrap">
                                                Visible:
                                            </label>
                                            <div className="form-check form-switch m-0">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    role="switch"
                                                    checked={activeAttr.visible !== false}
                                                    onChange={() => toggleAttributeVisibility(activeAttr.id)}
                                                    title="Mostrar u ocultar este atributo en los filtros"
                                                />
                                            </div>
                                        </div>

                                        {/* Input Orden */}
                                        <div className="d-flex align-items-center gap-2 bg-light border p-1.5 rounded-3">
                                            <label className="form-label mb-0 small fw-bold text-muted text-nowrap">
                                                <i className="fas fa-sort-numeric-down me-1 text-primary"></i> Orden:
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                className="form-control form-control-sm text-center fw-bold"
                                                style={{ width: "65px" }}
                                                value={activeAttr.order_index ?? (attributes.findIndex((a) => a.id === activeAttrId) + 1)}
                                                onChange={(e) => handleAttrOrderChange(activeAttr.id, e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Selección de Tipo de Visualización */}
                                <div className="mb-4">
                                    <label className="form-label fw-bold text-dark small">
                                        Modo de Filtro en Catálogo
                                    </label>
                                    <div className="row g-2">
                                        {/* Opción 1: Por Defecto */}
                                        <div className="col-md-4">
                                            <div
                                                onClick={() => handleDisplayTypeChange("default")}
                                                className={`card h-100 p-3 cursor-pointer border text-center transition-all ${
                                                    activeAttr.display_type === "default" || !activeAttr.display_type
                                                        ? "border-primary bg-light shadow-sm"
                                                        : "border-gray-200 hover-border-secondary"
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <i className="fas fa-list-ul fa-lg mb-2 text-secondary"></i>
                                                <h6 className="mb-1 fw-bold text-dark small">Valores Estándar</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                                                    Checkboxes individuales con los valores registrados.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Opción 2: Slider */}
                                        <div className="col-md-4">
                                            <div
                                                onClick={() => handleDisplayTypeChange("slider")}
                                                className={`card h-100 p-3 cursor-pointer border text-center transition-all ${
                                                    activeAttr.display_type === "slider"
                                                        ? "border-primary bg-light shadow-sm"
                                                        : "border-gray-200 hover-border-secondary"
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <i className="fas fa-sliders-h fa-lg mb-2 text-info"></i>
                                                <h6 className="mb-1 fw-bold text-dark small">Slider Numérico</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                                                    Barra continua deslizable del valor mínimo al máximo.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Opción 3: Rangos Personalizados */}
                                        <div className="col-md-4">
                                            <div
                                                onClick={() => handleDisplayTypeChange("ranges")}
                                                className={`card h-100 p-3 cursor-pointer border text-center transition-all ${
                                                    activeAttr.display_type === "ranges"
                                                        ? "border-primary bg-light shadow-sm"
                                                        : "border-gray-200 hover-border-secondary"
                                                }`}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <i className="fas fa-layer-group fa-lg mb-2 text-primary"></i>
                                                <h6 className="mb-1 fw-bold text-dark small">Rangos Personalizados</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                                                    Grupos por intervalos (ej: 0 - 500W, 500 - 1000W).
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {activeAttr.display_type === "ranges" ? (
                                    <div className="card border-0 bg-light p-3 rounded-3">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <h6 className="fw-bold mb-0 text-dark">
                                                    Intervalos de Rango
                                                </h6>
                                                <small className="text-muted">
                                                    Define las opciones que verá el cliente como checkboxes en el catálogo.
                                                </small>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleAddRange}
                                                className="btn btn-sm btn-primary d-flex align-items-center gap-1 shadow-sm"
                                            >
                                                <i className="fas fa-plus"></i>
                                                <span>Agregar Rango</span>
                                            </button>
                                        </div>

                                        {(!activeAttr.ranges || activeAttr.ranges.length === 0) ? (
                                            <div className="text-center py-4 bg-white rounded border border-dashed">
                                                <i className="fas fa-layer-group fa-2x text-muted mb-2"></i>
                                                <p className="text-muted small mb-2">
                                                    No has definido ningún intervalo de rango para este atributo.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={handleAddRange}
                                                    className="btn btn-xs btn-outline-primary"
                                                >
                                                    + Crear primer rango
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="table-responsive bg-white rounded border">
                                                <table className="table table-sm table-hover align-middle mb-0">
                                                    <thead className="table-light">
                                                        <tr className="small text-muted text-uppercase">
                                                            <th style={{ width: "45%" }}>Etiqueta visible</th>
                                                            <th style={{ width: "23%" }}>Mínimo</th>
                                                            <th style={{ width: "23%" }}>Máximo</th>
                                                            <th style={{ width: "9%" }} className="text-center">Quitar</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {activeAttr.ranges.map((rng, rIdx) => (
                                                            <tr key={rIdx}>
                                                                <td>
                                                                    <input
                                                                        type="text"
                                                                        className="form-control form-control-sm"
                                                                        placeholder="Ej: De 0 a 500 W"
                                                                        value={rng.label || ""}
                                                                        onChange={(e) =>
                                                                            handleRangeChange(rIdx, "label", e.target.value)
                                                                        }
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <div className="input-group input-group-sm">
                                                                        <input
                                                                            type="number"
                                                                            step="any"
                                                                            className="form-control"
                                                                            placeholder="Min"
                                                                            value={rng.min ?? ""}
                                                                            onChange={(e) =>
                                                                                handleRangeChange(rIdx, "min", e.target.value)
                                                                            }
                                                                        />
                                                                        {activeAttr.unit && (
                                                                            <span className="input-group-text bg-light text-muted small">
                                                                                {activeAttr.unit}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="input-group input-group-sm">
                                                                        <input
                                                                            type="number"
                                                                            step="any"
                                                                            className="form-control"
                                                                            placeholder="Max"
                                                                            value={rng.max ?? ""}
                                                                            onChange={(e) =>
                                                                                handleRangeChange(rIdx, "max", e.target.value)
                                                                            }
                                                                        />
                                                                        {activeAttr.unit && (
                                                                            <span className="input-group-text bg-light text-muted small">
                                                                                {activeAttr.unit}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td className="text-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleRemoveRange(rIdx)}
                                                                        className="btn btn-xs btn-outline-danger"
                                                                        title="Eliminar este rango"
                                                                    >
                                                                        <i className="fas fa-trash-alt"></i>
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                ) : activeAttr.display_type === "slider" ? (
                                    <div className="alert alert-light border small text-muted">
                                        <i className="fas fa-info-circle me-1 text-info"></i>
                                        El filtro se mostrará automáticamente como una barra deslizante continua en el catálogo, calculando los límites desde los productos asignados a esta categoría.
                                    </div>
                                ) : (
                                    <div className="alert alert-light border small text-muted">
                                        <i className="fas fa-info-circle me-1 text-secondary"></i>
                                        Se mostrarán opciones de checkbox normales para cada valor único presente en los productos de esta categoría.
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-5 text-muted">
                                <i className="fas fa-arrow-left me-1"></i> Selecciona un filtro o atributo de la lista de la izquierda para configurarlo.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
};

export default ModalCategoryAttributes;
