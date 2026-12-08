import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import CollectionsRest from "../Actions/Admin/CollectionsRest";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";

const collectionsRest = new CollectionsRest();

const Collections = () => {
    const gridRef = useRef();
    const modalRef = useRef();

    // Form elements ref
    const idRef = useRef();
    const nameRef = useRef();
    const descriptionRef = useRef();
    const imageRef = useRef();
    const buttonTextRef = useRef();
    const buttonLinkRef = useRef();
    const hideTitleRef = useRef();
    const hideButtonRef = useRef();

    const [isEditing, setIsEditing] = useState(false);
    const [contentAlign, setContentAlign] = useState("left");
    const [verticalAlign, setVerticalAlign] = useState("bottom");
    const [titleFontSize, setTitleFontSize] = useState("");
    const [showOverlay, setShowOverlay] = useState(true);
    const [overlayColor, setOverlayColor] = useState("#000000");
    const [overlayOpacity, setOverlayOpacity] = useState(85);
    const [textColor, setTextColor] = useState("#ffffff");

    const onModalOpen = (data) => {
        if (data?.id) setIsEditing(true);
        else setIsEditing(false);

        // Reset delete flag when opening modal
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        idRef.current.value = data?.id ?? "";
        nameRef.current.value = data?.name ?? "";
        descriptionRef.current.value = data?.description ?? "";
        if (buttonTextRef.current) {
            buttonTextRef.current.value = data?.button_text ?? "";
        }
        if (buttonLinkRef.current) {
            buttonLinkRef.current.value = data?.button_link ?? "";
        }
        imageRef.image.src = data?.image ? `/storage/images/collection/${data.image}` : '';
        imageRef.current.value = null;

        setContentAlign(data?.content_align || "left");
        setVerticalAlign(data?.vertical_align || "bottom");
        setTitleFontSize(data?.title_font_size ? String(data.title_font_size) : "");

        setShowOverlay(data?.show_overlay !== undefined ? (data?.show_overlay == 1 || data?.show_overlay === true) : true);
        setOverlayColor(data?.overlay_color || "#000000");
        setOverlayOpacity(data?.overlay_opacity !== undefined ? Number(data?.overlay_opacity) : 85);
        setTextColor(data?.text_color || "#ffffff");

        if (hideTitleRef.current) {
            hideTitleRef.current.checked = data?.hide_title == 1;
        }
        if (hideButtonRef.current) {
            hideButtonRef.current.checked = data?.hide_button == 1;
        }

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        const request = {
            id: idRef.current.value || undefined,
            name: nameRef.current.value,
            description: descriptionRef.current.value,
            button_text: buttonTextRef.current?.value || "",
            button_link: buttonLinkRef.current?.value || "",
            show_overlay: showOverlay ? 1 : 0,
            overlay_color: overlayColor,
            overlay_opacity: overlayOpacity,
            text_color: textColor,
            title_font_size: titleFontSize ? parseInt(titleFontSize) : null,
            content_align: contentAlign,
            vertical_align: verticalAlign,
            hide_title: hideTitleRef.current.checked ? 1 : 0,
            hide_button: hideButtonRef.current.checked ? 1 : 0,
        };

        const formData = new FormData();
        for (const key in request) {
            formData.append(key, request[key]);
        }
        const file = imageRef.current.files[0];
        if (file) {
            formData.append("image", file);
        }

        // Check for image deletion flag
        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append('image_delete', 'DELETE');
        }

        const result = await collectionsRest.save(formData);
        if (!result) return;

        // Reset delete flag after successful save
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
    };

    const onFeaturedChange = async ({ id, value }) => {
        const result = await collectionsRest.boolean({
            id,
            field: "featured",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await collectionsRest.boolean({
            id,
            field: "visible",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onHideTitleChange = async ({ id, value }) => {
        const result = await collectionsRest.boolean({
            id,
            field: "hide_title",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onHideButtonChange = async ({ id, value }) => {
        const result = await collectionsRest.boolean({
            id,
            field: "hide_button",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar registro",
            text: "¿Estas seguro de eliminar este registro?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Si, eliminar",
            cancelButtonText: "Cancelar",
        });
        if (!isConfirmed) return;
        const result = await collectionsRest.delete(id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    // Función para manejar el reordering remoto
    const onReorder = async (e) => {
        // e.toIndex es la nueva posición donde se quiere insertar el elemento
        const newOrderIndex = e.toIndex;

        try {
            const result = await collectionsRest.reorder(e.itemData.id, newOrderIndex);
            if (result) {
                await e.component.refresh();
            }
        } catch (error) {
            console.error('Error reordering collection:', error);
        }
    };

    return (
        <>
            <Table
                gridRef={gridRef}
                title="Colecciones"
                rest={collectionsRest}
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
                }}
                rowDragging={{
                    allowReordering: true,
                    onReorder: onReorder,
                    dropFeedbackMode: 'push'
                }}
                sorting={{
                    mode: 'single'
                }}
                columns={[
                    {
                        dataField: "id",
                        caption: "ID",
                        visible: false,
                    },
                    {
                        dataField: 'order_index',
                        caption: 'Orden',
                        visible: false,
                        sortOrder: 'asc',
                        sortIndex: 0
                    },
                    {
                        dataField: "name",
                        caption: "Colección",
                        width: "30%",
                    },
                    {
                        dataField: "description",
                        caption: "Descripción",
                        width: "50%",
                    },
                    {
                        dataField: "image",
                        caption: "Imagen",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={`/storage/images/collection/${data.image}`}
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
                                />
                            );
                        },
                    },
                    {
                        dataField: "featured",
                        caption: "Destacado",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.featured == 1}
                                    onChange={() =>
                                        onFeaturedChange({
                                            id: data.id,
                                            value: data.featured == 1 ? 0 : 1,
                                        })
                                    }
                                />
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
                                            value: data.visible == 1 ? 0 : 1,
                                        })
                                    }
                                />
                            );
                        },
                    },
                    {
                        dataField: "hide_title",
                        caption: "Ocultar Título",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.hide_title == 1}
                                    onChange={() =>
                                        onHideTitleChange({
                                            id: data.id,
                                            value: data.hide_title == 1 ? 0 : 1,
                                        })
                                    }
                                />
                            );
                        },
                    },
                    {
                        dataField: "hide_button",
                        caption: "Ocultar Botón",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.hide_button == 1}
                                    onChange={() =>
                                        onHideButtonChange({
                                            id: data.id,
                                            value: data.hide_button == 1 ? 0 : 1,
                                        })
                                    }
                                />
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
                                })
                            );
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-danger",
                                    title: "Eliminar",
                                    icon: "fa fa-trash",
                                    onClick: () => onDeleteClicked(data.id),
                                })
                            );
                        },
                        allowFiltering: false,
                        allowExporting: false,
                    },
                ]}
            />
            <Modal
                modalRef={modalRef}
                title={isEditing ? "Editar colección" : "Agregar colección"}
                onSubmit={onModalSubmit}
                size="md"
            >
                <ImageFormGroup
                    eRef={imageRef}
                    name="image"
                    label="Imagen"
                    col="col-12"
                    aspect={16 / 9}
                />
                <div className="row" id="faqs-container">
                    <input ref={idRef} type="hidden" />
                    <InputFormGroup
                        eRef={nameRef}
                        label={
                            <span>
                                Título de colección{" "}
                                <small className="text-muted fw-normal ms-1">
                                    (usa <code>*texto*</code> para estilo más delgado y <code>/</code> para salto de línea)
                                </small>
                            </span>
                        }
                        placeholder="Ej: Confort & Estilo / *Para tu hogar*"
                        col="col-12"
                        required
                    />
                    <TextareaFormGroup
                        eRef={descriptionRef}
                        label="Descripción"
                        rows={3}
                    />

                    <div className="col-12 mt-2">
                        <div className="card bg-light border p-2 mb-0">
                            <label className="form-label fw-semibold text-muted small mb-2">
                                Posición y Alineación de Contenido
                            </label>
                            <div className="row g-2 mb-3">
                                <div className="col-6">
                                    <label className="form-label small">Alineación Horizontal</label>
                                    <select
                                        className="form-select form-select-sm"
                                        value={contentAlign}
                                        onChange={(e) => setContentAlign(e.target.value)}
                                    >
                                        <option value="left">Izquierda</option>
                                        <option value="center">Centro (Texto centrado)</option>
                                        <option value="right">Derecha</option>
                                    </select>
                                </div>
                                <div className="col-6">
                                    <label className="form-label small">Alineación Vertical</label>
                                    <select
                                        className="form-select form-select-sm"
                                        value={verticalAlign}
                                        onChange={(e) => setVerticalAlign(e.target.value)}
                                    >
                                        <option value="top">Arriba</option>
                                        <option value="middle">Al medio / Centro</option>
                                        <option value="bottom">Abajo</option>
                                    </select>
                                </div>
                                <div className="col-12 mt-2">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <label className="form-label small mb-0">
                                            Tamaño del título (px)
                                        </label>
                                        <span className="badge bg-light text-dark border font-monospace">
                                            {titleFontSize ? `${titleFontSize}px` : "Automático (responsive)"}
                                        </span>
                                    </div>
                                    <div className="d-flex align-items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-secondary px-2"
                                            title="Disminuir tamaño"
                                            onClick={() => {
                                                const current = parseInt(titleFontSize) || 44;
                                                setTitleFontSize(String(Math.max(16, current - 2)));
                                            }}
                                        >
                                            <i className="mdi mdi-minus"></i>
                                        </button>
                                        <input
                                            type="range"
                                            className="form-range flex-grow-1"
                                            min="18"
                                            max="72"
                                            step="1"
                                            value={titleFontSize || 44}
                                            onChange={(e) => setTitleFontSize(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-secondary px-2"
                                            title="Aumentar tamaño"
                                            onClick={() => {
                                                const current = parseInt(titleFontSize) || 44;
                                                setTitleFontSize(String(Math.min(96, current + 2)));
                                            }}
                                        >
                                            <i className="mdi mdi-plus"></i>
                                        </button>
                                        <input
                                            type="number"
                                            className="form-control form-control-sm text-center"
                                            style={{ width: "75px" }}
                                            min="16"
                                            max="96"
                                            placeholder="Auto"
                                            value={titleFontSize}
                                            onChange={(e) => setTitleFontSize(e.target.value)}
                                        />
                                    </div>
                                    <small className="text-muted d-block mt-1" style={{ fontSize: "11px" }}>
                                        * Ajusta el tamaño de fuente del título. Déjalo vacío para usar el tamaño por defecto.
                                    </small>
                                </div>
                            </div>

                            <label className="form-label fw-semibold text-muted small mb-2">
                                Botón y Enlace
                            </label>
                            <div className="row g-2 mb-3">
                                <div className="col-sm-5">
                                    <label className="form-label small">Texto del botón</label>
                                    <input
                                        ref={buttonTextRef}
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Descubre más"
                                    />
                                </div>
                                <div className="col-sm-7">
                                    <label className="form-label small">
                                        Ruta o enlace del botón{" "}
                                        <small className="text-muted">(opcional)</small>
                                    </label>
                                    <input
                                        ref={buttonLinkRef}
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Ej: /catalogo?tag=cyber o /ofertas"
                                    />
                                </div>
                                <div className="col-12">
                                    <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                                        * Si se deja vacío el enlace, dirigirá por defecto a <code>/catalogo?collection=[slug]</code>.
                                    </small>
                                </div>
                            </div>

                            <label className="form-label fw-semibold text-muted small mb-2">
                                Degradado y Colores
                            </label>
                            <div className="row g-2 mb-3 align-items-center">
                                <div className="col-12 mb-1">
                                    <div className="form-check form-switch mb-0">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            id="showOverlaySwitch"
                                            checked={showOverlay}
                                            onChange={(e) => setShowOverlay(e.target.checked)}
                                        />
                                        <label className="form-check-label small" htmlFor="showOverlaySwitch">
                                            Habilitar degradado oscuro sobre la imagen
                                        </label>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <label className="form-label small mb-1">Color del degradado</label>
                                    <div className="d-flex align-items-center gap-2">
                                        <input
                                            type="color"
                                            className="form-control form-control-color p-0 border-0"
                                            value={overlayColor}
                                            onChange={(e) => setOverlayColor(e.target.value)}
                                            disabled={!showOverlay}
                                            style={{ width: "36px", height: "32px", cursor: showOverlay ? "pointer" : "not-allowed" }}
                                            title="Elegir color de degradado"
                                        />
                                        <small className="text-muted font-monospace">{overlayColor}</small>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <label className="form-label small mb-1">Color del texto</label>
                                    <div className="d-flex align-items-center gap-2">
                                        <input
                                            type="color"
                                            className="form-control form-control-color p-0 border-0"
                                            value={textColor}
                                            onChange={(e) => setTextColor(e.target.value)}
                                            style={{ width: "36px", height: "32px", cursor: "pointer" }}
                                            title="Elegir color del texto"
                                        />
                                        <small className="text-muted font-monospace">{textColor}</small>
                                    </div>
                                </div>
                                <div className="col-12 mt-2">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <label className="form-label small mb-0">
                                            Intensidad del degradado
                                        </label>
                                        <span className="badge bg-secondary font-monospace">
                                            {overlayOpacity}%
                                        </span>
                                    </div>
                                    <div className="d-flex align-items-center gap-2">
                                        <input
                                            type="range"
                                            className="form-range flex-grow-1"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={overlayOpacity}
                                            disabled={!showOverlay}
                                            onChange={(e) => setOverlayOpacity(parseInt(e.target.value) || 0)}
                                        />
                                        <input
                                            type="number"
                                            className="form-control form-control-sm text-center"
                                            style={{ width: "65px" }}
                                            min="0"
                                            max="100"
                                            value={overlayOpacity}
                                            disabled={!showOverlay}
                                            onChange={(e) => {
                                                const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                                                setOverlayOpacity(val);
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>

                            <label className="form-label fw-semibold text-muted small mb-2">
                                Opciones de visualización
                            </label>
                            <div className="form-check form-switch mb-2">
                                <input
                                    ref={hideTitleRef}
                                    className="form-check-input"
                                    type="checkbox"
                                    id="hideTitleSwitch"
                                />
                                <label className="form-check-label small" htmlFor="hideTitleSwitch">
                                    Ocultar título en el componente
                                </label>
                            </div>
                            <div className="form-check form-switch mb-0">
                                <input
                                    ref={hideButtonRef}
                                    className="form-check-input"
                                    type="checkbox"
                                    id="hideButtonSwitch"
                                />
                                <label className="form-check-label small" htmlFor="hideButtonSwitch">
                                    Ocultar botón en el componente
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </>
    );
};

CreateReactScript((el, properties) => {
    createRoot(el).render(
        <BaseAdminto {...properties} title="Colección">
            <Collections {...properties} />
        </BaseAdminto>
    );
});
