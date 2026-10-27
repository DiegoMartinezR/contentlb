import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import BlogCategoriesRest from "../Actions/Admin/BlogCategoriesRest";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";
import Fillable from "../Utils/Fillable";
const categoriesRest = new BlogCategoriesRest();

// Helper para convertir hex a rgba con opacidad
const hexToRgba = (hex, opacity = 1) => {
    if (!hex) return `rgba(164, 125, 68, ${opacity})`;
    let c = String(hex).replace("#", "").trim();
    if (c.length === 3) {
        c = c.split("").map((x) => x + x).join("");
    }
    const num = parseInt(c, 16);
    if (isNaN(num)) return `rgba(164, 125, 68, ${opacity})`;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

const BlogCategories = () => {
    const gridRef = useRef();
    const modalRef = useRef();

    // Form elements ref
    const idRef = useRef();
    const nameRef = useRef();
    const descriptionRef = useRef();
    const bannerRef = useRef();
    const imageRef = useRef();
    const backgroundColorRef = useRef();
    const textColorRef = useRef();

    const [isEditing, setIsEditing] = useState(false);
    const [previewBg, setPreviewBg] = useState("#F8F3E8");
    const [previewColor, setPreviewColor] = useState("#A47D44");
    const [previewName, setPreviewName] = useState("");

    const onModalOpen = (data) => {
        if (data?.id) setIsEditing(true);
        else setIsEditing(false);

        // Reset delete flags when opening modal
        if (bannerRef.resetDeleteFlag) bannerRef.resetDeleteFlag();
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        const bg = data?.background_color || "#F8F3E8";
        const text = data?.text_color || "#A47D44";
        const name = data?.name ?? "";

        idRef.current.value = data?.id ?? "";
        nameRef.current.value = name;
        descriptionRef.current.value = data?.description ?? "";
        if (backgroundColorRef.current) backgroundColorRef.current.value = bg;
        if (textColorRef.current) textColorRef.current.value = text;
        setPreviewBg(bg);
        setPreviewColor(text);
        setPreviewName(name);

        bannerRef.image.src = data?.banner ? `/storage/images/category/${data.banner}` : '';
        bannerRef.current.value = null;
        imageRef.image.src = data?.image ? `/storage/images/category/${data.image}` : '';
        imageRef.current.value = null;

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        const request = {
            id: idRef.current.value || undefined,
            name: nameRef.current.value,
            description: descriptionRef.current.value,
            background_color: backgroundColorRef.current.value,
            text_color: textColorRef.current.value,
        };

        const formData = new FormData();
        for (const key in request) {
            formData.append(key, request[key]);
        }
        const file = imageRef.current.files[0];
        if (file) {
            formData.append("image", file);
        }
        const file2 = bannerRef.current.files[0];
        if (file2) {
            formData.append("banner", file2);
        }

        // Check for image deletion flags
        if (bannerRef.getDeleteFlag && bannerRef.getDeleteFlag()) {
            formData.append('banner_delete', 'DELETE');
        }
        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append('image_delete', 'DELETE');
        }

        const result = await categoriesRest.save(formData);
        if (!result) return;

        // Reset delete flags after successful save
        if (bannerRef.resetDeleteFlag) bannerRef.resetDeleteFlag();
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
    };

    const onFeaturedChange = async ({ id, value }) => {
        const result = await categoriesRest.boolean({
            id,
            field: "featured",
            value,
        });
        if (!result) return;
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
        const result = await categoriesRest.delete(id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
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
                }}
                columns={[
                    {
                        dataField: "id",
                        caption: "ID",
                        visible: false,
                    },
                    {
                        dataField: "name",
                        caption: "Categoría",
                        width: "30%",
                    },
                    {
                        dataField: "description",
                        caption: "Descripción",
                        width: "35%",
                    },
                    {
                        caption: "Diseño Card",
                        width: "160px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            const bg = data.background_color || "#F8F3E8";
                            const text = data.text_color || "#A47D44";
                            const c1 = hexToRgba(text, 0.22);
                            const c2 = hexToRgba(text, 0.08);
                            ReactAppend(
                                container,
                                <div
                                    className="d-flex align-items-center justify-content-center p-1.5 rounded border"
                                    style={{ backgroundColor: bg }}
                                >
                                    <span
                                        className="badge rounded-pill d-inline-flex align-items-center gap-1"
                                        style={{
                                            backgroundColor: hexToRgba(text, 0.16),
                                            color: text,
                                            fontSize: "11px",
                                            padding: "4px 9px",
                                        }}
                                    >
                                        <span
                                            className="rounded-circle d-inline-block"
                                            style={{ width: "7px", height: "7px", backgroundColor: text }}
                                        />
                                        <span>{data.name || "Categoría"}</span>
                                    </span>
                                </div>
                            );
                        },
                    },
                      Fillable.has('blog_categories', 'image') && {
                        dataField: "image",
                        caption: "Imagen",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={`/storage/images/blog_category/${data.image}`}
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
                     Fillable.has('blog_categories', 'banner') && {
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
                                            value: !data.featured,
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
                                            value: !data.visible,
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
                title={isEditing ? "Editar categoría" : "Agregar categoría"}
                onSubmit={onModalSubmit}
            >
                <input ref={idRef} type="hidden" />
                <div className="row" id="categories-container">
                    <div className="col-md-6" hidden={!Fillable.has('blog_categories', 'banner') && !Fillable.has('blog_categories', 'image')}>
                        <ImageFormGroup
                            eRef={bannerRef}
                            name="banner"
                            label="Banner"
                            col="col-12"
                            aspect={3 / 1}
                            hidden={!Fillable.has('blog_categories', 'banner')}
                        />
                        <ImageFormGroup
                            eRef={imageRef}
                            name="image"
                            label="Imagen"
                            col="col-12"
                            aspect={16 / 9}
                            hidden={!Fillable.has('blog_categories', 'image')}
                        />

                    </div>
                    <div className={!Fillable.has('blog_categories', 'banner') && !Fillable.has('blog_categories', 'image') ? 'col-md-12' : 'col-md-6'}>
                        <InputFormGroup
                            eRef={nameRef}
                            label="Categoría"
                            rows={2}
                            required
                            onChange={(e) => setPreviewName(e.target.value)}
                        />
                        <TextareaFormGroup
                            eRef={descriptionRef}
                            label="Descripción"
                            rows={3}
                        />

                        {/* Configuración de colores para tarjetas de blog */}
                        <div className="mt-3 pt-3 border-top">
                            <label className="form-label fw-bold d-block text-muted small text-uppercase mb-2">
                                Personalización de Card de Post (Blog)
                            </label>
                            <div className="row g-3">
                                {/* Color de fondo del card */}
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold">Color de Fondo del Card</label>
                                    <div className="input-group">
                                        <input
                                            ref={backgroundColorRef}
                                            type="color"
                                            className="form-control form-control-color"
                                            defaultValue="#F8F3E8"
                                            onChange={(e) => setPreviewBg(e.target.value)}
                                            style={{ width: "48px", cursor: "pointer", height: "38px" }}
                                        />
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={previewBg}
                                            placeholder="#F8F3E8"
                                            onChange={(e) => {
                                                setPreviewBg(e.target.value);
                                                if (backgroundColorRef.current) backgroundColorRef.current.value = e.target.value;
                                            }}
                                        />
                                    </div>
                                    <small className="text-muted d-block mt-1">Color de fondo para los cards de post de esta categoría.</small>
                                </div>

                                {/* Color de punto y nombre de categoría */}
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold">Color de Punto y Nombre</label>
                                    <div className="input-group">
                                        <input
                                            ref={textColorRef}
                                            type="color"
                                            className="form-control form-control-color"
                                            defaultValue="#A47D44"
                                            onChange={(e) => setPreviewColor(e.target.value)}
                                            style={{ width: "48px", cursor: "pointer", height: "38px" }}
                                        />
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={previewColor}
                                            placeholder="#A47D44"
                                            onChange={(e) => {
                                                setPreviewColor(e.target.value);
                                                if (textColorRef.current) textColorRef.current.value = e.target.value;
                                            }}
                                        />
                                    </div>
                                    <small className="text-muted d-block mt-1">Color del punto, del texto y fondo suave del botón.</small>
                                </div>

                                {/* Vista previa en vivo */}
                                <div className="col-12 mt-2">
                                    <div className="p-3 rounded border text-center shadow-xs" style={{ backgroundColor: previewBg, transition: 'all 0.3s ease' }}>
                                        <span className="small text-muted d-block mb-2" style={{ fontSize: '11px' }}>
                                            Vista previa del card y botón de categoría:
                                        </span>
                                        <div
                                            className="d-inline-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill"
                                            style={{
                                                backgroundColor: hexToRgba(previewColor, 0.16),
                                                color: previewColor,
                                            }}
                                        >
                                            <span
                                                className="rounded-circle d-inline-block"
                                                style={{
                                                    width: "8px",
                                                    height: "8px",
                                                    backgroundColor: previewColor,
                                                }}
                                            />
                                            <span className="fw-semibold small">
                                                {previewName || "Categoría"}
                                            </span>
                                        </div>
                                        <div className="mt-2 fw-bold" style={{ color: '#222222', fontSize: '15px' }}>
                                            Título del artículo de blog
                                        </div>
                                        <div className="small mt-1" style={{ color: '#222222', opacity: 0.85, fontSize: '12px' }}>
                                            Descripción corta del artículo de blog...
                                        </div>
                                    </div>
                                </div>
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
        <BaseAdminto {...properties} title="Categorías">
            <BlogCategories {...properties} />
        </BaseAdminto>
    );
});
