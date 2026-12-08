import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import React, { useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import CategoriesRest from "../Actions/Admin/CategoriesRest";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import BannersJsonEditor from "../Components/Adminto/form/BannersJsonEditor";
import SelectAPIFormGroup from "../Components/Adminto/form/SelectAPIFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript, { hasRole } from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";
import Fillable from "../Utils/Fillable";
import BooleanLimit from "../Utils/BooleanLimit";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import SetSelectValue from "../Utils/SetSelectValue";
import ModalCategoryAttributes from "./Components/ModalCategoryAttributes";
const categoriesRest = new CategoriesRest();

/**
 * Componente interactivo para definir el Punto de Enfoque arrastrando o haciendo clic sobre la imagen
 */
const FocusPointPicker = ({ imageUrl, focusX, focusY, onChange }) => {
    const containerRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);

    const updatePoint = (e) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
        onChange(Number(x.toFixed(1)), Number(y.toFixed(1)));
    };

    const handleMouseDown = (e) => {
        setIsDragging(true);
        updatePoint(e);
    };

    useEffect(() => {
        const handleGlobalMouseUp = () => setIsDragging(false);
        const handleGlobalMouseMove = (e) => {
            if (isDragging) updatePoint(e);
        };
        window.addEventListener("mouseup", handleGlobalMouseUp);
        window.addEventListener("mousemove", handleGlobalMouseMove);
        window.addEventListener("touchend", handleGlobalMouseUp);
        window.addEventListener("touchmove", handleGlobalMouseMove);
        return () => {
            window.removeEventListener("mouseup", handleGlobalMouseUp);
            window.removeEventListener("mousemove", handleGlobalMouseMove);
            window.removeEventListener("touchend", handleGlobalMouseUp);
            window.removeEventListener("touchmove", handleGlobalMouseMove);
        };
    }, [isDragging]);

    return (
        <div className="mt-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label mb-0 fw-semibold text-dark small">
                    <i className="fas fa-crosshairs me-1 text-danger"></i>
                    Punto de Enfoque (Arrastra o haz clic sobre el producto)
                </label>
                <div className="d-flex gap-2 align-items-center">
                    <span className="badge bg-primary text-white font-monospace">
                        X: {focusX}% | Y: {focusY}%
                    </span>
                    <button
                        type="button"
                        className="btn btn-xs btn-outline-secondary py-0 px-2"
                        onClick={() => onChange(50, 50)}
                        title="Centrar punto al 50%"
                    >
                        Centrar
                    </button>
                </div>
            </div>

            <div
                ref={containerRef}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                className="position-relative w-100 rounded-3 overflow-hidden border border-secondary shadow-sm select-none"
                style={{
                    height: "260px",
                    cursor: "crosshair",
                    backgroundColor: "#1a1a1a",
                }}
            >
                <img
                    src={imageUrl || "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80"}
                    alt="Category preview"
                    className="w-100 h-100 object-fit-cover pointer-events-none"
                    onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80";
                    }}
                />

                {/* Hotspot pin matching the reference design */}
                <div
                    className="position-absolute"
                    style={{
                        left: `${focusX}%`,
                        top: `${focusY}%`,
                        transform: "translate(-50%, -50%)",
                        pointerEvents: "none",
                        zIndex: 10,
                    }}
                >
                    <div
                        className="rounded-circle d-flex align-items-center justify-center shadow"
                        style={{
                            width: "36px",
                            height: "36px",
                            border: "2px solid rgba(255, 255, 255, 0.95)",
                            backgroundColor: "rgba(255, 255, 255, 0.4)",
                            backdropFilter: "blur(4px)",
                            boxShadow: "0 0 15px rgba(255, 255, 255, 0.8)",
                        }}
                    >
                        <div
                            className="rounded-circle bg-white shadow-sm"
                            style={{ width: "12px", height: "12px" }}
                        />
                    </div>
                </div>

                <div
                    className="position-absolute bottom-0 start-0 end-0 p-2 text-center text-white small"
                    style={{
                        background: "linear-gradient(to top, rgba(0,0,0,0.75), transparent)",
                        fontSize: "11px",
                        pointerEvents: "none",
                    }}
                >
                    <i className="fas fa-hand-pointer me-1"></i>
                    Haz clic o arrastra el punto blanco sobre el producto en la imagen
                </div>
            </div>
        </div>
    );
};

const Categories = () => {
    const gridRef = useRef();
    const modalRef = useRef();
    const categoryAttributesModalRef = useRef();
    const [selectedCategoryForAttrs, setSelectedCategoryForAttrs] = useState(null);
    const modelKey = "categories";

    // Form elements ref
    const idRef = useRef();
    const nameRef = useRef();
    const aliasRef = useRef();
    const descriptionRef = useRef();
    const bannerRef = useRef();
    const imageRef = useRef();
    const bannersJsonRef = useRef();
    const storesRef = useRef();
    const isPerceptionTaxableRef = useRef();
    const perceptionPercentageRef = useRef();
    const hideTitleRef = useRef();
    const isMegamenuRef = useRef();
    const isMegamenuOfertasRef = useRef();
    const textPositionRef = useRef();
    const featuredItemRef = useRef();

    const [selectedProductId, setSelectedProductId] = useState(null);
    const [selectedProductData, setSelectedProductData] = useState(null);
    const [focusX, setFocusX] = useState(50);
    const [focusY, setFocusY] = useState(50);
    const [categoryPreviewImg, setCategoryPreviewImg] = useState("");

    const [isEditing, setIsEditing] = useState(false);

    const onModalOpen = (data) => {


        if (data?.id) setIsEditing(true);
        else setIsEditing(false);

        idRef.current.value = data?.id ?? "";
        nameRef.current.value = data?.name ?? "";
        aliasRef.current.value = data?.alias ?? "";
        descriptionRef.current.value = data?.description ?? "";

        // Validar si banner está disponible (Fillable)
        if (bannerRef.current && bannerRef.image) {
            bannerRef.image.src = data?.banner
                ? `/storage/images/category/${data.banner}`
                : "";
            bannerRef.current.value = null;
            if (bannerRef.resetDeleteFlag) bannerRef.resetDeleteFlag();
        }

        // Validar si image está disponible (Fillable)
        if (imageRef.current && imageRef.image) {
            imageRef.image.src = data?.image
                ? `/storage/images/category/${data.image}`
                : "";
            imageRef.current.value = null;
            if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();
        }

        // Load banners JSON (solo si está habilitado en Fillable)
        if (bannersJsonRef.current && Fillable.has("categories", "banners")) {
            let banners = data?.banners || [];
            console.log(
                "Categories.onModalOpen - data.banners:",
                data?.banners,
            );
            console.log(
                "Categories.onModalOpen - banners type:",
                typeof banners,
            );
            // If banners is a string, parse it
            if (typeof banners === "string") {
                try {
                    banners = JSON.parse(banners);
                } catch (e) {
                    console.error("Error parsing banners JSON:", e);
                    banners = [];
                }
            }
            console.log(
                "Categories.onModalOpen - calling setValue with:",
                banners,
            );
            bannersJsonRef.current.setValue(banners);

            // Load images AFTER setValue - wait for refs to be ready
            const tryLoadImages = (attempt = 1) => {
                console.log(`Attempt ${attempt} to load banner images...`);
                const imageRefs = bannersJsonRef.current.getImageRefs();
                console.log("imageRefs:", imageRefs);

                let allLoaded = true;
                banners.forEach((banner, index) => {
                    if (banner.image) {
                        const imgRef = imageRefs[index];
                        console.log(`Banner ${index} - Full ref:`, imgRef);
                        console.log(
                            `Banner ${index} - imgRef.image:`,
                            imgRef?.image,
                        );
                        console.log(
                            `Banner ${index} - All properties:`,
                            Object.keys(imgRef || {}),
                        );

                        if (imgRef?.image) {
                            imgRef.image.src = `/storage/images/category/${banner.image}`;
                            console.log(
                                `✓ Loaded image for banner ${index}:`,
                                banner.image,
                            );
                        } else {
                            allLoaded = false;
                            console.log(`✗ Ref not ready for banner ${index}`);
                        }
                    }
                });

                // Retry if not all loaded and less than 5 attempts
                if (!allLoaded && attempt < 5) {
                    setTimeout(() => tryLoadImages(attempt + 1), 300);
                }
            };

            setTimeout(() => tryLoadImages(), 500);
        }

        // Load stores (solo si está habilitado en Fillable)
        if (storesRef.current && Fillable.has("categories", "stores")) {
            SetSelectValue(storesRef.current, data?.stores ?? [], "id", "name");
        }

        if (isPerceptionTaxableRef.current) {
            isPerceptionTaxableRef.current.checked = data?.is_perception_taxable == 1;
            $(isPerceptionTaxableRef.current).next(".switchery").remove();
            new Switchery(isPerceptionTaxableRef.current, {
                size: "small",
                color: "#64b0f2",
            });
        }

        if (perceptionPercentageRef.current)
            perceptionPercentageRef.current.value =
                data?.perception_percentage ?? 2.0;

        if (hideTitleRef.current) {
            hideTitleRef.current.checked = data?.hide_title == 1;
            $(hideTitleRef.current).next(".switchery").remove();
            new Switchery(hideTitleRef.current, {
                size: "small",
                color: "#64b0f2",
            });
        }

        if (isMegamenuRef.current) {
            isMegamenuRef.current.checked = data ? (data.is_megamenu == 1 || data.is_megamenu === true) : true;
            $(isMegamenuRef.current).next(".switchery").remove();
            new Switchery(isMegamenuRef.current, {
                size: "small",
                color: "#64b0f2",
            });
        }

        if (isMegamenuOfertasRef.current) {
            isMegamenuOfertasRef.current.checked = data ? (data.is_megamenu_ofertas == 1 || data.is_megamenu_ofertas === true) : false;
            $(isMegamenuOfertasRef.current).next(".switchery").remove();
            new Switchery(isMegamenuOfertasRef.current, {
                size: "small",
                color: "#f05050",
            });
        }

        // Exclusividad mutua en modal: al activar uno se desactiva el otro
        $(isMegamenuRef.current).off("change.exclusive").on("change.exclusive", function () {
            if (this.checked && isMegamenuOfertasRef.current?.checked) {
                isMegamenuOfertasRef.current.checked = false;
                $(isMegamenuOfertasRef.current).next(".switchery").remove();
                new Switchery(isMegamenuOfertasRef.current, { size: "small", color: "#f05050" });
            }
        });
        $(isMegamenuOfertasRef.current).off("change.exclusive").on("change.exclusive", function () {
            if (this.checked && isMegamenuRef.current?.checked) {
                isMegamenuRef.current.checked = false;
                $(isMegamenuRef.current).next(".switchery").remove();
                new Switchery(isMegamenuRef.current, { size: "small", color: "#64b0f2" });
            }
        });

        if (textPositionRef.current) {
            textPositionRef.current.value = data?.text_position ?? "bottom";
        }

        const currentProdId = data?.featured_item_id || data?.featured_item?.id || null;
        setSelectedProductId(currentProdId);
        setSelectedProductData(data?.featured_item || null);
        setFocusX(data?.focus_point_x != null ? Number(data.focus_point_x) : 50);
        setFocusY(data?.focus_point_y != null ? Number(data.focus_point_y) : 50);

        const imgUrl = data?.image
            ? `/storage/images/category/${data.image}`
            : data?.banner
            ? `/storage/images/category/${data.banner}`
            : "";
        setCategoryPreviewImg(imgUrl);

        if (featuredItemRef.current) {
            if (data?.featured_item) {
                SetSelectValue(featuredItemRef.current, data.featured_item.id, data.featured_item.name);
            } else if (data?.featured_item_id) {
                SetSelectValue(featuredItemRef.current, data.featured_item_id);
            } else {
                SetSelectValue(featuredItemRef.current, null);
            }
        }

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        const request = {
            id: idRef.current.value || undefined,
            name: nameRef.current.value,
            alias: aliasRef.current.value,
            description: descriptionRef.current.value,
            is_perception_taxable:
                isPerceptionTaxableRef.current?.checked || false,
            perception_percentage:
                perceptionPercentageRef.current?.value || 2.0,
            hide_title: hideTitleRef.current?.checked ? 1 : 0,
            is_megamenu: isMegamenuRef.current?.checked ? 1 : 0,
            is_megamenu_ofertas: isMegamenuOfertasRef.current?.checked ? 1 : 0,
            text_position: textPositionRef.current?.value || "bottom",
            featured_item_id: selectedProductId || "",
            focus_point_x: focusX,
            focus_point_y: focusY,
        };

        const formData = new FormData();
        for (const key in request) {
            formData.append(key, request[key]);
        }

        // Validar si image está disponible (Fillable)
        if (imageRef.current && Fillable.has("categories", "image")) {
            const file = imageRef.current.files[0];
            if (file) {
                formData.append("image", file);
            }
            // Check for image deletion flag
            if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
                formData.append("image_delete", "DELETE");
            }
        }

        // Validar si banner está disponible (Fillable)
        if (bannerRef.current && Fillable.has("categories", "banner")) {
            const file2 = bannerRef.current.files[0];
            if (file2) {
                formData.append("banner", file2);
            }
            // Check for banner deletion flag
            if (bannerRef.getDeleteFlag && bannerRef.getDeleteFlag()) {
                formData.append("banner_delete", "DELETE");
            }
        }

        // Add banners JSON (solo si está habilitado en Fillable)
        if (bannersJsonRef.current && Fillable.has("categories", "banners")) {
            formData.append("banners", bannersJsonRef.current.getValue());

            // Add banner images
            const bannerImages = bannersJsonRef.current.getImageFiles();
            Object.keys(bannerImages).forEach((key) => {
                formData.append(key, bannerImages[key]);
            });
        }

        // Add stores array (solo si está habilitado en Fillable)
        if (storesRef.current && Fillable.has("categories", "stores")) {
            const storesValue = $(storesRef.current).val();
            if (storesValue && storesValue.length > 0) {
                formData.append("stores", JSON.stringify(storesValue));
            } else {
                formData.append("stores", JSON.stringify([]));
            }
        }

        for (let [key, value] of formData.entries()) {
        }

        const result = await categoriesRest.save(formData);
        if (!result) return;

        // Reset delete flags after successful save
        if (bannerRef.current && bannerRef.resetDeleteFlag)
            bannerRef.resetDeleteFlag();
        if (imageRef.current && imageRef.resetDeleteFlag)
            imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
    };

    const onFeaturedChange = async ({ id, value, previous }) => {
        if (value && BooleanLimit.shouldBlock(modelKey, "featured", previous)) {
            const limitInfo = BooleanLimit.get(modelKey, "featured");
            const message =
                limitInfo?.message ??
                "Se alcanzó el límite de categorías destacadas.";

            let text = message;
            if (limitInfo) {
                text += ` Actualmente hay ${limitInfo.active ?? 0} de ${limitInfo.max ?? 0} categorías activas.`;
                if (hasRole("Root") && limitInfo.general_key) {
                    text += ` Puedes ajustar el límite en Generales usando la clave ${limitInfo.general_key}.`;
                }
            }
            Swal.fire({
                icon: "warning",
                title: "Límite alcanzado",
                text,
            });
            return;
        }

        const result = await categoriesRest.boolean({
            id,
            field: "featured",
            value,
        });
        if (!result) return;

        if (BooleanLimit.has(modelKey, "featured")) {
            if (typeof result === "object" && result?.limit) {
                BooleanLimit.updateFromServer(modelKey, result);
            } else {
                BooleanLimit.applyChange(modelKey, "featured", {
                    previous,
                    next: value,
                });
            }
        }

        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await categoriesRest.boolean({
            id,
            field: "visible",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onBooleanChange = async ({ id, field, value }) => {
        const result = await categoriesRest.boolean({ id, field, value });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (row) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar registro",
            text: "¿Estas seguro de eliminar este registro?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Si, eliminar",
            cancelButtonText: "Cancelar",
        });
        if (!isConfirmed) return;
        const result = await categoriesRest.delete(row.id);
        if (!result) return;
        if (BooleanLimit.has(modelKey, "featured") && row.featured) {
            BooleanLimit.applyChange(modelKey, "featured", {
                previous: true,
                next: false,
            });
        }
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onCategoryAttributesOpen = (data) => {
        setSelectedCategoryForAttrs(data);
        $(categoryAttributesModalRef.current).modal("show");
    };

    // Función para manejar el reordering remoto
    const onReorder = async (e) => {
        // e.toIndex es la nueva posición donde se quiere insertar el elemento
        const newOrderIndex = e.toIndex;

        try {
            const result = await categoriesRest.reorder(
                e.itemData.id,
                newOrderIndex,
            );
            if (result) {
                await e.component.refresh();
            }
        } catch (error) {
            console.error("Error reordering category:", error);
        }
    };

    return (
        <>
            <Table
                gridRef={gridRef}
                title="Categorías"
                rest={categoriesRest}
                toolBar={(container) => {
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "refresh",
                            hint: "Refrescar tabla",
                            onClick: () =>
                                $(gridRef.current)
                                    .dxDataGrid("instance")
                                    .refresh(),
                        },
                    });
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "plus",
                            text: "Nuevo registro",
                            hint: "Nuevo registro",
                            onClick: () => onModalOpen(),
                        },
                    });
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "fa fa-sliders-h",
                            text: "Filtros Tienda General",
                            hint: "Configurar rangos y filtros para la vista general de la tienda",
                            stylingMode: "outlined",
                            type: "default",
                            onClick: () =>
                                onCategoryAttributesOpen({
                                    id: "global",
                                    name: "Tienda / Catálogo General",
                                }),
                        },
                    });
                }}
                rowDragging={{
                    allowReordering: true,
                    onReorder: onReorder,
                    dropFeedbackMode: "push",
                }}
                sorting={{
                    mode: "single",
                }}
                columns={[
                    {
                        dataField: "id",
                        caption: "ID",
                        visible: false,
                    },
                    {
                        dataField: "order_index",
                        caption: "Orden",
                        visible: false,
                        sortOrder: "asc",
                        sortIndex: 0,
                    },
                    {
                        dataField: "name",
                        caption: "Categoría",
                        width: "30%",
                    },
                    {
                        dataField: "description",
                        caption: "Descripción",
                        width: "50%",
                    },
                    Fillable.has("categories", "image") && {
                        dataField: "image",
                        caption: "Imagen",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={`/storage/images/category/${data.image}`}
                                    style={{
                                        width: "80px",
                                        height: "48px",
                                        objectFit: "cover",
                                        objectPosition: "center",
                                        borderRadius: "4px",
                                    }}
                                    onError={(e) =>
                                    (e.target.src =
                                        "/api/cover/thumbnail/null")
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("categories", "banner") && {
                        dataField: "banner",
                        caption: "Banner",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={`/storage/images/category/${data.banner}`}
                                    style={{
                                        width: "80px",
                                        height: "48px",
                                        objectFit: "cover",
                                        objectPosition: "center",
                                        borderRadius: "4px",
                                    }}
                                    onError={(e) =>
                                    (e.target.src =
                                        "/api/cover/thumbnail/null")
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("categories", "featured") &&
                    {
                        dataField: "featured",
                        caption: "Destacado",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            const isFeatured = data.featured == 1;
                            const hasLimit = BooleanLimit.has(
                                modelKey,
                                "featured",
                            );
                            const isBlocked =
                                hasLimit &&
                                BooleanLimit.shouldBlock(
                                    modelKey,
                                    "featured",
                                    isFeatured,
                                );
                            const limitMessage = isBlocked
                                ? BooleanLimit.getMessage(modelKey, "featured")
                                : null;

                            if (limitMessage) {
                                $(container).attr("title", limitMessage);
                            } else {
                                $(container).removeAttr("title");
                            }

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={isFeatured}
                                    disabled={isBlocked}
                                    onChange={() =>
                                        onFeaturedChange({
                                            id: data.id,
                                            value: !isFeatured,
                                            previous: isFeatured,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    {
                        dataField: "visible",
                        caption: "Visible",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.visible == 1}
                                    onChange={() =>
                                        onVisibleChange({
                                            id: data.id,
                                            value: !data.visible,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    {
                        dataField: "is_megamenu",
                        caption: "Megamenú Tienda",
                        dataType: "boolean",
                        width: 130,
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.is_megamenu == 1 || data.is_megamenu === true}
                                    onChange={() =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_megamenu",
                                            value: !(data.is_megamenu == 1 || data.is_megamenu === true),
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    {
                        dataField: "is_megamenu_ofertas",
                        caption: "Megamenú Ofertas",
                        dataType: "boolean",
                        width: 130,
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.is_megamenu_ofertas == 1 || data.is_megamenu_ofertas === true}
                                    onChange={() =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_megamenu_ofertas",
                                            value: !(data.is_megamenu_ofertas == 1 || data.is_megamenu_ofertas === true),
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    (Fillable.has("categories", "is_perception_taxable") ||
                        Fillable.has("categories", "perception_percentage")) && {
                        dataField: "is_perception_taxable",
                        caption: "Sujeto a Percepción",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.is_perception_taxable == 1}
                                    onChange={() =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_perception_taxable",
                                            value: !data.is_perception_taxable,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    {
                        caption: "Acciones",
                        cellTemplate: (container, { data }) => {
                            container.css("text-overflow", "unset");
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-primary",
                                    title: "Editar",
                                    icon: "fa fa-pen",
                                    onClick: () => onModalOpen(data),
                                }),
                            );
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-info ms-1",
                                    title: "Atributos y Rangos de Filtro",
                                    icon: "fa fa-sliders-h",
                                    onClick: () => onCategoryAttributesOpen(data),
                                }),
                            );
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-danger ms-1",
                                    title: "Eliminar",
                                    icon: "fa fa-trash",
                                    onClick: () => onDeleteClicked(data),
                                }),
                            );
                        },
                        allowFiltering: false,
                        allowExporting: false,
                    },
                ]}
            />
            <Modal
                modalRef={modalRef}
                title={isEditing ? "Editar categoría" : "Agregar categoría"}
                onSubmit={onModalSubmit}
                size="xl"
            >
                <input ref={idRef} type="hidden" />

                <div id="categories-container">
                    {/* Sistema de Pestañas */}
                    <ul
                        className="nav nav-pills nav-justified mb-4"
                        role="tablist"
                        style={{
                            backgroundColor: "#f8f9fa",
                            borderRadius: "8px",
                            padding: "4px",
                            border: "1px solid #e9ecef",
                        }}
                    >
                        <li className="nav-item" role="presentation">
                            <button
                                className="nav-link active"
                                id="basic-info-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#basic-info"
                                type="button"
                                role="tab"
                                aria-controls="basic-info"
                                aria-selected="true"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-info-circle me-2"></i>
                                Información Básica
                            </button>
                        </li>
                        {(Fillable.has("categories", "banner") ||
                            Fillable.has("categories", "image")) && (
                                <li className="nav-item" role="presentation">
                                    <button
                                        className="nav-link"
                                        id="multimedia-tab"
                                        data-bs-toggle="pill"
                                        data-bs-target="#multimedia"
                                        type="button"
                                        role="tab"
                                        aria-controls="multimedia"
                                        aria-selected="false"
                                        style={{
                                            borderRadius: "6px",
                                            fontWeight: "500",
                                            transition: "all 0.3s ease",
                                        }}
                                    >
                                        <i className="fas fa-images me-2"></i>
                                        Multimedia
                                    </button>
                                </li>
                            )}
                        {Fillable.has("categories", "banners") && (
                            <li className="nav-item" role="presentation">
                                <button
                                    className="nav-link"
                                    id="banners-tab"
                                    data-bs-toggle="pill"
                                    data-bs-target="#banners"
                                    type="button"
                                    role="tab"
                                    aria-controls="banners"
                                    aria-selected="false"
                                    style={{
                                        borderRadius: "6px",
                                        fontWeight: "500",
                                        transition: "all 0.3s ease",
                                    }}
                                >
                                    <i className="fas fa-panorama me-2"></i>
                                    Banners del Catálogo
                                </button>
                            </li>
                        )}
                        {Fillable.has("categories", "stores") && (
                            <li className="nav-item" role="presentation">
                                <button
                                    className="nav-link"
                                    id="stores-tab"
                                    data-bs-toggle="pill"
                                    data-bs-target="#stores"
                                    type="button"
                                    role="tab"
                                    aria-controls="stores"
                                    aria-selected="false"
                                    style={{
                                        borderRadius: "6px",
                                        fontWeight: "500",
                                        transition: "all 0.3s ease",
                                    }}
                                >
                                    <i className="fas fa-store me-2"></i>
                                    Ubicaciones
                                </button>
                            </li>
                        )}
                    </ul>

                    {/* Contenido de las Pestañas */}
                    <div className="tab-content">
                        {/* Pestaña: Información Básica */}
                        <div
                            className="tab-pane fade show active"
                            id="basic-info"
                            role="tabpanel"
                            aria-labelledby="basic-info-tab"
                        >
                            <div className="row g-3">
                                <div className="col-12">
                                    <div className="card border-0 shadow-sm">
                                        <div className="card-header bg-light">
                                            <h6 className="mb-0">
                                                <i className="fas fa-tag me-2 text-primary"></i>
                                                Identificación
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            <div className="row">
                                                <div className="col-md-6">
                                                    <InputFormGroup
                                                        eRef={nameRef}
                                                        label="Nombre de la Categoría"
                                                        placeholder="Ej: Electrónica"
                                                        required
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <InputFormGroup
                                                        eRef={aliasRef}
                                                        label="Alias (Nombre para mostrar)"
                                                        placeholder="Ej: Tecnología y Electrónica"
                                                        hidden={
                                                            !Fillable.has(
                                                                "categories",
                                                                "alias",
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="col-12">
                                                    <TextareaFormGroup
                                                        eRef={descriptionRef}
                                                        label="Descripción"
                                                        rows={4}
                                                        placeholder="Descripción detallada de la categoría..."
                                                        hidden={
                                                            !Fillable.has(
                                                                "categories",
                                                                "description",
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="col-12 mt-2" hidden={
                                                    !Fillable.has(
                                                        "categories",
                                                        "is_perception_taxable",
                                                    ) ||
                                                    !Fillable.has(
                                                        "categories",
                                                        "perception_percentage",
                                                    )
                                                } >
                                                    <div className="row align-items-end">
                                                        <div className="col-md-6" hidden={
                                                            !Fillable.has(
                                                                "categories",
                                                                "is_perception_taxable",
                                                            )
                                                        }>
                                                            <SwitchFormGroup
                                                                eRef={
                                                                    isPerceptionTaxableRef
                                                                }
                                                                label="Sujeto a Percepción"
                                                            />
                                                        </div>
                                                        <div className="col-md-6" hidden={
                                                            !Fillable.has(
                                                                "categories",
                                                                "perception_percentage",
                                                            )
                                                        }>
                                                            <InputFormGroup
                                                                eRef={perceptionPercentageRef}
                                                                label="Porcentaje de Percepción (%)"
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                placeholder="Ej: 2.00"
                                                            />
                                                        </div>
                                                    </div>
                                                    <small className="text-muted d-block mt-1">
                                                        <i className="fas fa-info-circle me-1"></i>
                                                        Si se activa, se aplicará el porcentaje configurado cuando el subtotal de productos sujetos a percepción supere los S/ 100.
                                                    </small>
                                                </div>

                                                {/* Configuración de Megamenú Tienda */}
                                                <div className="col-12 mt-3 pt-3 border-top">
                                                    <div className="card border border-light shadow-none bg-light-subtle rounded-3 p-3">
                                                        <div className="d-flex align-items-center justify-content-between">
                                                            <div>
                                                                <h6 className="mb-1 text-primary">
                                                                    <i className="fas fa-bars me-2"></i>
                                                                    Mostrar en Megamenú de Tienda
                                                                </h6>
                                                                <p className="text-muted small mb-0">
                                                                    Determina si esta categoría aparece en el menú desplegable (Megamenú) de la tienda en el Header.
                                                                </p>
                                                            </div>
                                                            <div className="ms-3">
                                                                <SwitchFormGroup
                                                                    eRef={isMegamenuRef}
                                                                    label=""
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Configuración de Megamenú Ofertas */}
                                                <div className="col-12 mt-2">
                                                    <div className="card border border-light shadow-none bg-light-subtle rounded-3 p-3">
                                                        <div className="d-flex align-items-center justify-content-between">
                                                            <div>
                                                                <h6 className="mb-1 text-danger">
                                                                    <i className="fas fa-tag me-2"></i>
                                                                    Mostrar en Megamenú de Ofertas
                                                                </h6>
                                                                <p className="text-muted small mb-0">
                                                                    Determina si esta categoría aparece en el menú desplegable (Megamenú) de Ofertas en el Header (exclusivo con Tienda).
                                                                </p>
                                                            </div>
                                                            <div className="ms-3">
                                                                <SwitchFormGroup
                                                                    eRef={isMegamenuOfertasRef}
                                                                    label=""
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Configuración específica para Mosaico LarBis */}
                                                <div className="col-12 mt-3 pt-3 border-top">
                                                    <div className="card border border-light shadow-none bg-light-subtle rounded-3 p-3">
                                                        <h6 className="mb-1 text-primary">
                                                            <i className="fas fa-th-large me-2"></i>
                                                            Configuración para Mosaico LarBis (3 columnas alternadas)
                                                        </h6>
                                                        <p className="text-muted small mb-3">
                                                            Estas opciones aplican específicamente a esta categoría dentro del componente <b>Mosaico LarBis</b> en la web.
                                                        </p>

                                                        {/* 1. Opciones de Título y Posición */}
                                                        <div className="row g-3 align-items-center mb-3">
                                                            <div className="col-md-6">
                                                                <SwitchFormGroup
                                                                    eRef={hideTitleRef}
                                                                    label="Ocultar título en mosaico"
                                                                />
                                                                <small className="text-muted d-block mt-1">
                                                                    Si se activa, el título y subtítulo no se mostrarán en la tarjeta del mosaico.
                                                                </small>
                                                            </div>
                                                            <div className="col-md-6">
                                                                <div className="form-group mb-0">
                                                                    <label className="form-label" htmlFor="category-text-position">
                                                                        Posición del texto en mosaico
                                                                    </label>
                                                                    <select
                                                                        id="category-text-position"
                                                                        ref={textPositionRef}
                                                                        className="form-select form-control"
                                                                        defaultValue="bottom"
                                                                    >
                                                                        <option value="bottom">Inferior (Izquierda abajo - Por defecto)</option>
                                                                        <option value="top">Superior (Izquierda arriba)</option>
                                                                    </select>
                                                                    <small className="text-muted d-block mt-1">
                                                                        Define si el texto y degradado se posicionan arriba o abajo.
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* 2. Selección de Producto Destacado y Punto de Enfoque */}
                                                        <div className="border-top pt-3 mt-2">
                                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                                <label className="form-label mb-0 fw-semibold text-dark">
                                                                    <i className="fas fa-tag me-1 text-info"></i>
                                                                    Producto Destacado (Punto de Enfoque)
                                                                </label>
                                                                {selectedProductId && (
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-xs btn-outline-danger"
                                                                        onClick={() => {
                                                                            SetSelectValue(featuredItemRef.current, null);
                                                                            setSelectedProductId(null);
                                                                            setSelectedProductData(null);
                                                                        }}
                                                                    >
                                                                        <i className="fas fa-times me-1"></i>
                                                                        Quitar producto
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <SelectAPIFormGroup
                                                                id="featured_item_id"
                                                                eRef={featuredItemRef}
                                                                searchAPI="/api/admin/items/paginate"
                                                                searchBy="name"
                                                                label="Seleccionar Producto"
                                                                dropdownParent="#categories-container"
                                                                filter={idRef.current?.value ? ["category_id", "=", idRef.current.value] : null}
                                                                onChange={(e) => {
                                                                    const val = $(e.target).val();
                                                                    setSelectedProductId(val || null);
                                                                    const s2Data = $(e.target).select2("data");
                                                                    if (s2Data && s2Data[0] && s2Data[0].data) {
                                                                        setSelectedProductData(s2Data[0].data);
                                                                    } else if (!val) {
                                                                        setSelectedProductData(null);
                                                                    }
                                                                }}
                                                            />
                                                            <small className="text-muted d-block mt-1">
                                                                Al seleccionar un producto, el bloque de categoría mostrará un <b>punto de enfoque interactivo</b>. Al hacer clic se abrirá la tarjeta del producto en lugar de redirigir al catálogo.
                                                            </small>

                                                            {/* 3. Canvas interactivo para ubicar el punto de enfoque */}
                                                            {selectedProductId ? (
                                                                <FocusPointPicker
                                                                    imageUrl={
                                                                        categoryPreviewImg ||
                                                                        (imageRef.image?.src && !imageRef.image.src.includes("null") ? imageRef.image.src : null) ||
                                                                        (bannerRef.image?.src && !bannerRef.image.src.includes("null") ? bannerRef.image.src : null)
                                                                    }
                                                                    focusX={focusX}
                                                                    focusY={focusY}
                                                                    onChange={(x, y) => {
                                                                        setFocusX(x);
                                                                        setFocusY(y);
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="alert alert-light border text-muted small mt-2 mb-0 py-2">
                                                                    <i className="fas fa-info-circle me-1 text-primary"></i>
                                                                    Si deseas habilitar el punto de enfoque interactivo en esta categoría, selecciona un producto arriba.
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Pestaña: Multimedia */}
                        {(Fillable.has("categories", "banner") ||
                            Fillable.has("categories", "image")) && (
                                <div
                                    className="tab-pane fade"
                                    id="multimedia"
                                    role="tabpanel"
                                    aria-labelledby="multimedia-tab"
                                >
                                    <div className="row g-3">
                                        <div className="col-12">
                                            <div className="card border-0 shadow-sm">
                                                <div className="card-header bg-light">
                                                    <h6 className="mb-0">
                                                        <i className="fas fa-images me-2 text-success"></i>
                                                        Imágenes Principales
                                                    </h6>
                                                </div>
                                                <div className="card-body">
                                                    <div className="row g-3">
                                                        {Fillable.has(
                                                            "categories",
                                                            "banner",
                                                        ) && (
                                                                <div className="col-md-6">
                                                                    <ImageFormGroup
                                                                        eRef={bannerRef}
                                                                        name="banner"
                                                                        label="Banner Principal"
                                                                        col="col-12"
                                                                        aspect={16 / 9}
                                                                    />
                                                                    <small className="text-muted">
                                                                        <i className="fas fa-info-circle me-1"></i>
                                                                        Recomendado:
                                                                        1600x900px
                                                                        (proporción
                                                                        16:9)
                                                                    </small>
                                                                </div>
                                                            )}
                                                        {Fillable.has(
                                                            "categories",
                                                            "image",
                                                        ) && (
                                                                <div className="col-md-6">
                                                                    <ImageFormGroup
                                                                        eRef={imageRef}
                                                                        name="image"
                                                                        label="Imagen de Portada"
                                                                        col="col-12"
                                                                        aspect={16 / 9}
                                                                    />
                                                                    <small className="text-muted">
                                                                        <i className="fas fa-info-circle me-1"></i>
                                                                        Recomendado:
                                                                        1600x900px
                                                                        (proporción
                                                                        16:9)
                                                                    </small>
                                                                </div>
                                                            )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                        {/* Pestaña: Banners del Catálogo */}
                        {Fillable.has("categories", "banners") && (
                            <div
                                className="tab-pane fade"
                                id="banners"
                                role="tabpanel"
                                aria-labelledby="banners-tab"
                            >
                                <div className="row g-3">
                                    <div className="col-12">
                                        <div className="card border-0 shadow-sm">
                                            <div className="card-header bg-light">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-panorama me-2 text-info"></i>
                                                    Banners Personalizados del
                                                    Catálogo
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <BannersJsonEditor
                                                    ref={bannersJsonRef}
                                                    name="banners"
                                                    label="Banners del Catálogo"
                                                    initialValue={[]}
                                                    model="category"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Pestaña: Ubicaciones (Stores) */}
                        {Fillable.has("categories", "stores") && (
                            <div
                                className="tab-pane fade"
                                id="stores"
                                role="tabpanel"
                                aria-labelledby="stores-tab"
                            >
                                <div className="row g-3">
                                    <div className="col-12">
                                        <div className="card border-0 shadow-sm">
                                            <div className="card-header bg-light">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-store me-2 text-warning"></i>
                                                    Ubicaciones y Tiendas
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <SelectAPIFormGroup
                                                    id="stores"
                                                    eRef={storesRef}
                                                    searchAPI="/api/admin/stores/paginate"
                                                    searchBy="name"
                                                    label="Ubicaciones (Tiendas)"
                                                    dropdownParent="#categories-container"
                                                    tags
                                                    multiple
                                                />
                                                <small className="text-muted mt-2 d-block">
                                                    <i className="fas fa-info-circle me-1"></i>
                                                    Selecciona las tiendas donde
                                                    esta categoría estará
                                                    disponible
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </Modal>
            <ModalCategoryAttributes
                modalRef={categoryAttributesModalRef}
                category={selectedCategoryForAttrs}
            />
        </>
    );
};

CreateReactScript((el, properties) => {
    createRoot(el).render(
        <BaseAdminto {...properties} title="Categorías">
            <Categories {...properties} />
        </BaseAdminto>,
    );
});
