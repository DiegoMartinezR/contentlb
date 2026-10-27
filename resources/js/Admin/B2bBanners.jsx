import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import SelectAPIFormGroup from "../Components/Adminto/form/SelectAPIFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import B2bBannersRest from "../Actions/Admin/B2bBannersRest";

const b2bBannersRest = new B2bBannersRest();

const B2bBanners = () => {
    const gridRef = useRef();
    const modalRef = useRef();

    // Form element refs
    const idRef = useRef();
    const titleRef = useRef();
    const descriptionRef = useRef();
    const bannerUrlRef = useRef();
    const imageRef = useRef();
    const selectItemsRef = useRef();

    const [isEditing, setIsEditing] = useState(false);
    const [selectedProducts, setSelectedProducts] = useState([]);

    const onModalOpen = (data) => {
        setIsEditing(!!data?.id);

        if (idRef.current) idRef.current.value = data?.id ?? "";
        if (titleRef.current) titleRef.current.value = data?.title ?? "";
        if (descriptionRef.current)
            descriptionRef.current.value = data?.description ?? "";
        if (bannerUrlRef.current)
            bannerUrlRef.current.value = data?.banner_url ?? "";

        // Cargar productos seleccionados
        setSelectedProducts(Array.isArray(data?.items) ? [...data.items] : []);

        // Limpiar selector Select2
        if (selectItemsRef.current) {
            $(selectItemsRef.current).val(null).trigger("change");
        }

        // Cargar imagen de banner
        if (imageRef.image) {
            imageRef.image.src = data?.image
                ? `/storage/images/b2b_banner/${data.image}`
                : "";
        }
        if (imageRef.current) imageRef.current.value = null;

        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(modalRef.current).modal("show");
    };

    const handleProductSelect = (event) => {
        const selectedData = $(event.target).select2("data");
        if (!selectedData || selectedData.length === 0) return;

        const newItems = selectedData
            .map((item) => item.data)
            .filter(Boolean);

        setSelectedProducts((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const unique = newItems.filter((item) => !existingIds.has(item.id));
            return [...prev, ...unique];
        });

        // Limpiar el select después de elegir para poder seguir agregando
        setTimeout(() => {
            if (selectItemsRef.current) {
                $(selectItemsRef.current).val(null).trigger("change");
            }
        }, 100);
    };

    const removeProduct = (productId) => {
        setSelectedProducts((prev) => prev.filter((p) => p.id !== productId));
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        if (selectedProducts.length < 2) {
            Swal.fire({
                icon: "warning",
                title: "Productos insuficientes",
                text: "Debes anexar como mínimo 2 productos del catálogo para este banner.",
                confirmButtonColor: "#A47D44",
            });
            return;
        }

        const formData = new FormData();
        if (idRef.current?.value) {
            formData.append("id", idRef.current.value);
        }

        formData.append("title", titleRef.current?.value || "");
        formData.append("description", descriptionRef.current?.value || "");
        formData.append("banner_url", bannerUrlRef.current?.value || "");

        // Anexar productos
        selectedProducts.forEach((prod, index) => {
            formData.append(`items[${index}][item_id]`, prod.id);
        });

        const file = imageRef.current?.files?.[0];
        if (file) {
            formData.append("image", file);
        }

        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append("image_delete", "DELETE");
        }

        const result = await b2bBannersRest.save(formData);
        if (!result) return;

        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
        setSelectedProducts([]);
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await b2bBannersRest.boolean({
            id,
            field: "visible",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (row) => {
        const { isConfirmed } = await Swal.fire({
            title: "¿Estás seguro?",
            text: `Se eliminará el banner "${row.title || "sin título"}" y sus enlaces a productos.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
        });

        if (!isConfirmed) return;

        const result = await b2bBannersRest.delete(row.id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    return (
        <div className="container-fluid">
            <Table
                gridRef={gridRef}
                title="Banners B2B con Productos"
                rest={b2bBannersRest}
                toolBar={(container) => {
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "plus",
                            text: "Nuevo Banner B2B",
                            type: "default",
                            stylingMode: "contained",
                            onClick: () => onModalOpen(null),
                        },
                    });
                }}
                columns={[
                    {
                        dataField: "image",
                        caption: "Banner",
                        width: "120px",
                        allowFiltering: false,
                        allowSorting: false,
                        cellTemplate: (container, { data }) => {
                            const imgUrl = data.image
                                ? `/storage/images/b2b_banner/${data.image}`
                                : "/api/cover/thumbnail/null";
                            $(container).empty().append(
                                `<img src="${imgUrl}" alt="Banner" style="width: 90px; height: 50px; object-fit: cover; border-radius: 6px; border: 1px solid #e5e7eb;" onerror="this.src='/api/cover/thumbnail/null'" />`
                            );
                        },
                    },
                    {
                        dataField: "title",
                        caption: "Título / Identificador",
                        cellTemplate: (container, { data }) => {
                            $(container).empty().append(
                                `<div class="fw-bold">${data.title || "Banner B2B"}</div>` +
                                (data.description ? `<small class="text-muted text-truncate d-block" style="max-width: 250px;">${data.description}</small>` : "")
                            );
                        },
                    },
                    {
                        caption: "Productos Anexados",
                        width: "180px",
                        allowFiltering: false,
                        allowSorting: false,
                        cellTemplate: (container, { data }) => {
                            const count = data.items?.length || 0;
                            const badgeClass = count >= 2 ? "bg-success" : "bg-warning";
                            $(container).empty().append(
                                `<span class="badge ${badgeClass} text-white px-2 py-1">${count} ${count === 1 ? "producto" : "productos"}</span>`
                            );
                        },
                    },
                    {
                        dataField: "banner_url",
                        caption: "Enlace Banner",
                        cellTemplate: (container, { data }) => {
                            $(container).empty().append(
                                data.banner_url
                                    ? `<a href="${data.banner_url}" target="_blank" class="text-primary text-truncate d-inline-block" style="max-width: 180px;">${data.banner_url}</a>`
                                    : `<span class="text-muted">-</span>`
                            );
                        },
                    },
                    {
                        dataField: "visible",
                        caption: "Visible",
                        dataType: "boolean",
                        width: "100px",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.visible}
                                    onChange={(e) =>
                                        onVisibleChange({
                                            id: data.id,
                                            value: e.target.checked,
                                        })
                                    }
                                />
                            );
                        },
                    },
                    {
                        caption: "Acciones",
                        width: "110px",
                        allowFiltering: false,
                        allowSorting: false,
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-primary me-1",
                                    title: "Editar",
                                    icon: "fa fa-pen",
                                    onClick: () => onModalOpen(data),
                                })
                            );
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-danger",
                                    title: "Eliminar",
                                    icon: "fa fa-trash",
                                    onClick: () => onDeleteClicked(data),
                                })
                            );
                        },
                    },
                ]}
            />

            <Modal
                modalRef={modalRef}
                title={isEditing ? "Editar Banner B2B" : "Nuevo Banner B2B"}
                onSubmit={onModalSubmit}
                size="lg"
            >
                <div id="b2b-banner-container" className="row">
                    <input ref={idRef} type="hidden" />

                    {/* Columna Izquierda: Información del Banner */}
                    <div className="col-md-6">
                        <InputFormGroup
                            eRef={titleRef}
                            label="Título / Identificador"
                            placeholder="Ej. Línea Purificadores de Aire"
                        />
                        <InputFormGroup
                            eRef={bannerUrlRef}
                            label="URL de redirección al dar clic (Opcional)"
                            placeholder="Ej. /tienda o https://..."
                        />
                        <TextareaFormGroup
                            eRef={descriptionRef}
                            label="Descripción (Opcional)"
                            rows={3}
                            placeholder="Breve descripción de la sección o categoría..."
                        />
                    </div>

                    {/* Columna Derecha: Imagen del Banner */}
                    <div className="col-md-6">
                        <ImageFormGroup
                            eRef={imageRef}
                            name="image"
                            label="Imagen del Banner"
                            aspect="16/10"
                        />
                    </div>

                    {/* Sección Inferior: Anexar Productos del Modelo Item */}
                    <div className="col-12 mt-3 pt-3 border-top">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <h5 className="mb-0 fw-bold">
                                Productos Anexados
                                <span className={`badge ms-2 ${selectedProducts.length >= 2 ? "bg-success" : "bg-warning"}`}>
                                    {selectedProducts.length} seleccionados (Mínimo 2)
                                </span>
                            </h5>
                        </div>

                        {selectedProducts.length < 2 && (
                            <div className="alert alert-warning py-1.5 px-3 mb-3 text-xs d-flex align-items-center gap-2">
                                <i className="mdi mdi-alert-circle"></i>
                                <span>Debes anexar <strong>como mínimo 2 productos</strong> del catálogo para este banner. Si son más de 2, se mostrarán en un carrusel automático.</span>
                            </div>
                        )}

                        <div className="mb-3">
                            <SelectAPIFormGroup
                                id="b2b-banner-items-select"
                                eRef={selectItemsRef}
                                searchAPI="/api/admin/items/paginate"
                                searchBy="name"
                                label="Buscar y anexar producto"
                                placeholder="Escribe el nombre del producto para buscar..."
                                dropdownParent="#b2b-banner-container"
                                multiple
                                onChange={handleProductSelect}
                            />
                        </div>

                        {/* Listado de tarjetas de productos seleccionados */}
                        {selectedProducts.length > 0 ? (
                            <div className="row g-2" style={{ maxHeight: "280px", overflowY: "auto" }}>
                                {selectedProducts.map((prod, idx) => {
                                    const imgSrc = prod.image
                                        ? `/storage/images/item/${prod.image}`
                                        : "/api/cover/thumbnail/null";

                                    return (
                                        <div key={prod.id || idx} className="col-md-6">
                                            <div className="card mb-1 border shadow-xs p-2 d-flex flex-row align-items-center justify-content-between">
                                                <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                                                    <span className="badge bg-secondary text-white font-monospace">{idx + 1}</span>
                                                    <img
                                                        src={imgSrc}
                                                        alt={prod.name}
                                                        className="rounded"
                                                        style={{ width: "42px", height: "42px", objectFit: "contain", backgroundColor: "#f9fafb" }}
                                                        onError={(e) => { e.target.src = "/api/cover/thumbnail/null"; }}
                                                    />
                                                    <div className="overflow-hidden">
                                                        <div className="fw-semibold text-truncate text-sm" style={{ maxWidth: "200px" }}>
                                                            {prod.name}
                                                        </div>
                                                        <small className="text-muted d-block">
                                                            {prod.sku ? `SKU: ${prod.sku} · ` : ""}
                                                            ${prod.final_price || prod.price || "0.00"}
                                                        </small>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger p-1"
                                                    title="Quitar producto"
                                                    onClick={() => removeProduct(prod.id)}
                                                >
                                                    <i className="fa fa-trash"></i>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-4 bg-light rounded text-muted">
                                <i className="mdi mdi-cube-outline fs-3 d-block mb-1"></i>
                                No has anexado productos aún. Usa el buscador de arriba para añadir productos.
                            </div>
                        )}
                    </div>
                </div>
            </Modal>
        </div>
    );
};

CreateReactScript((el, properties) => {
    createRoot(el).render(
        <BaseAdminto {...properties} title="Banners B2B con Productos">
            <B2bBanners {...properties} />
        </BaseAdminto>
    );
});

export default B2bBanners;
