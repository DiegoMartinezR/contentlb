import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import SlidersRest from "../Actions/Admin/SlidersRest";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";
import getYTVideoId from "../Utils/getYTVideoId";
import Fillable from "../Utils/Fillable";

const slidersRest = new SlidersRest();

const formatDateTimeForInput = (dateValue) => {
    if (!dateValue) return "";
    if (typeof dateValue === "string") {
        if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(dateValue) && !dateValue.endsWith("Z") && !/[+-]\d{2}:\d{2}$/.test(dateValue)) {
            return dateValue.replace(" ", "T").slice(0, 16);
        }
    }
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatDateTimeForDisplay = (dateValue) => {
    if (!dateValue) return "";
    const normalized = typeof dateValue === "string" ? dateValue.replace(" ", "T") : dateValue;
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return String(dateValue);
    return d.toLocaleString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
};

const Sliders = ({ tags = [] }) => {
    const gridRef = useRef();
    const modalRef = useRef();

    // Form elements ref
    const idRef = useRef();
    const nameRef = useRef();
    const subtitleRef = useRef();
    const descriptionRef = useRef();
    const imageRef = useRef();
    const bgImageRef = useRef();
    const bgImageMobileRef = useRef();
    const bgVideoRef = useRef();
    const buttonTextRef = useRef();
    const buttonLinkRef = useRef();
    const secondaryButtonTextRef = useRef();
    const secondaryButtonLinkRef = useRef();
    const titleColorRef = useRef();
    const descriptionColorRef = useRef();
    const durationRef = useRef();
    const tagIdRef = useRef();
    const startDateRef = useRef();
    const endDateRef = useRef();

    const [isEditing, setIsEditing] = useState(false);
    const [activeTab, setActiveTab] = useState("image");
    const [activeFormTab, setActiveFormTab] = useState("content");
    const [iframeSrc, setIframeSrc] = useState("");
    const [showOverlay, setShowOverlay] = useState(true);
    const [overlayOpacity, setOverlayOpacity] = useState(50);
    const [overlayDirection, setOverlayDirection] = useState("to-b");
    const [overlayColor, setOverlayColor] = useState("#000000");
    const [overlayType, setOverlayType] = useState("gradient");
    const [buttonNewTab, setButtonNewTab] = useState(false);
    const [buttonSecondaryNewTab, setButtonSecondaryNewTab] = useState(false);
    const [showContent, setShowContent] = useState(true);
    const [isSeo, setIsSeo] = useState(false);
    const [seoH1, setSeoH1] = useState("");
    const [contentAlign, setContentAlign] = useState("center");
    const [verticalAlign, setVerticalAlign] = useState("middle");
    const [contentWidth, setContentWidth] = useState("max-w-4xl");
    const [selectedTagId, setSelectedTagId] = useState("");
    const [hasSchedule, setHasSchedule] = useState(false);
    const [unlinkingCampaign, setUnlinkingCampaign] = useState(false);

    const handleUnlinkCampaign = async () => {
        const sliderId = idRef.current?.value;

        if (!sliderId) {
            if (tagIdRef.current) tagIdRef.current.value = "";
            if (startDateRef.current) startDateRef.current.value = "";
            if (endDateRef.current) endDateRef.current.value = "";
            setSelectedTagId("");
            setHasSchedule(false);
            return;
        }

        const { isConfirmed } = await Swal.fire({
            title: "¿Desvincular de campaña?",
            text: "Se quitará la campaña y las fechas programadas para que este slider se muestre de forma permanente.",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#171717",
            cancelButtonColor: "#6c757d",
            confirmButtonText: "Sí, mostrar permanentemente",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
        });

        if (!isConfirmed) return;

        setUnlinkingCampaign(true);
        try {
            const formData = new FormData();
            formData.append("id", sliderId);
            formData.append("tag_id", "");
            formData.append("start_date", "");
            formData.append("end_date", "");

            const result = await slidersRest.save(formData);
            if (!result) return;

            if (tagIdRef.current) tagIdRef.current.value = "";
            if (startDateRef.current) startDateRef.current.value = "";
            if (endDateRef.current) endDateRef.current.value = "";
            setSelectedTagId("");
            setHasSchedule(false);

            $(gridRef.current).dxDataGrid("instance").refresh();

            Swal.fire({
                toast: true,
                position: "bottom-end",
                icon: "success",
                title: "Campaña desvinculada. El slider ahora es permanente.",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });
        } finally {
            setUnlinkingCampaign(false);
        }
    };

    const onModalOpen = (data) => {
        if (data?.id) setIsEditing(true);
        else setIsEditing(false);

        idRef.current.value = data?.id ?? "";

        // Content fields
        if (nameRef.current) nameRef.current.value = data?.name ?? "";
        if (subtitleRef.current)
            subtitleRef.current.value = data?.subtitle ?? "";
        if (descriptionRef.current)
            descriptionRef.current.value = data?.description ?? "";
        setContentAlign(data?.content_align ?? "center");
        setVerticalAlign(data?.vertical_align ?? "middle");
        setContentWidth(data?.content_width ?? "max-w-4xl");

        setActiveTab(data?.bg_type ?? "image");
        setActiveFormTab("content");
        setIframeSrc(data?.bg_video ?? "");

        // Image fields
        if (imageRef.current) {
            imageRef.current.value = null;
            if (imageRef.image)
                imageRef.image.src = data?.image
                    ? `/storage/images/slider/${data.image}`
                    : "";
        }
        if (bgImageRef.current) {
            bgImageRef.current.value = null;
            if (bgImageRef.image)
                bgImageRef.image.src = data?.bg_image
                    ? `/storage/images/slider/${data.bg_image}`
                    : "";
        }
        if (bgImageMobileRef.current) {
            bgImageMobileRef.current.value = null;
            if (bgImageMobileRef.image)
                bgImageMobileRef.image.src = data?.bg_image_mobile
                    ? `/storage/images/slider/${data.bg_image_mobile}`
                    : "";
        }
        if (bgVideoRef.current)
            bgVideoRef.current.value = data?.bg_video
                ? `https://youtu.be/${data.bg_video}`
                : "";

        // Button fields
        if (buttonTextRef.current)
            buttonTextRef.current.value = data?.button_text ?? "";
        if (buttonLinkRef.current)
            buttonLinkRef.current.value = data?.button_link ?? "";
        if (secondaryButtonTextRef.current)
            secondaryButtonTextRef.current.value =
                data?.secondary_button_text ?? "";
        if (secondaryButtonLinkRef.current)
            secondaryButtonLinkRef.current.value =
                data?.secondary_button_link ?? "";

        // Color fields
        if (titleColorRef.current)
            titleColorRef.current.value = data?.title_color ?? "#000000";
        if (descriptionColorRef.current)
            descriptionColorRef.current.value =
                data?.description_color ?? "#000000";

        // Config fields
        if (durationRef.current)
            durationRef.current.value = data?.duration
                ? data.duration / 1000
                : "";

        // Overlay settings
        setShowOverlay(
            data?.show_overlay !== false && data?.show_overlay !== 0,
        );
        setOverlayColor(data?.overlay_color ?? "#000000");
        setOverlayOpacity(data?.overlay_opacity ?? 50);
        setOverlayDirection(data?.overlay_direction ?? "to-b");
        setOverlayType(data?.overlay_type ?? "gradient");

        // Button settings
        setButtonNewTab(
            data?.button_new_tab === true || data?.button_new_tab === 1,
        );
        setButtonSecondaryNewTab(
            data?.secondary_button_new_tab === true || data?.secondary_button_new_tab === 1,
        );
        setShowContent(data?.show_content !== false && data?.show_content !== 0);
        setIsSeo(data?.is_seo === true || data?.is_seo === 1);
        setSeoH1(data?.seo_h1 ?? "");

        // Programación y vinculación a Campaña / Tag (siempre sincronizado con las fechas vivas del Tag si tiene campaña)
        const linkedTag =
            data?.tag ||
            (data?.tag_id
                ? tags.find((t) => String(t.id) === String(data.tag_id))
                : null);
        const effectiveStart = linkedTag ? linkedTag.start_date : data?.start_date;
        const effectiveEnd = linkedTag ? linkedTag.end_date : data?.end_date;

        const nextTagId = data?.tag_id ? String(data.tag_id) : "";
        setSelectedTagId(nextTagId);
        setHasSchedule(Boolean(effectiveStart || effectiveEnd));

        if (tagIdRef.current) {
            tagIdRef.current.value = nextTagId;
        }
        if (startDateRef.current) {
            startDateRef.current.value = formatDateTimeForInput(effectiveStart);
        }
        if (endDateRef.current) {
            endDateRef.current.value = formatDateTimeForInput(effectiveEnd);
        }

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        const request = {
            id: idRef.current.value || undefined,
        };

        // Content fields
        if (nameRef.current) request.name = nameRef.current.value;
        if (subtitleRef.current) request.subtitle = subtitleRef.current.value;
        if (descriptionRef.current)
            request.description = descriptionRef.current.value;
        if (Fillable.has("sliders", "content_align"))
            request.content_align = contentAlign;
        if (Fillable.has("sliders", "vertical_align"))
            request.vertical_align = verticalAlign;
        if (Fillable.has("sliders", "content_width"))
            request.content_width = contentWidth;

        // Button fields
        if (buttonTextRef.current)
            request.button_text = buttonTextRef.current.value;
        if (buttonLinkRef.current)
            request.button_link = buttonLinkRef.current.value;
        if (Fillable.has("sliders", "button_new_tab"))
            request.button_new_tab = buttonNewTab ? 1 : 0;
        if (secondaryButtonTextRef.current)
            request.secondary_button_text =
                secondaryButtonTextRef.current.value;
        if (secondaryButtonLinkRef.current)
            request.secondary_button_link =
                secondaryButtonLinkRef.current.value;
        if (Fillable.has("sliders", "secondary_button_new_tab"))
            request.secondary_button_new_tab = buttonSecondaryNewTab ? 1 : 0;

        // Color fields
        if (titleColorRef.current)
            request.title_color = titleColorRef.current.value;
        if (descriptionColorRef.current)
            request.description_color = descriptionColorRef.current.value;

        // Overlay fields
        if (Fillable.has("sliders", "show_overlay")) {
            request.show_overlay = showOverlay ? 1 : 0;
            request.overlay_color = overlayColor;
            request.overlay_opacity = overlayOpacity;
            request.overlay_direction = overlayDirection;
            request.overlay_type = overlayType;
        }

        // Config fields
        if (durationRef.current)
            request.duration = durationRef.current.value
                ? durationRef.current.value * 1000
                : null;
        request.show_content = showContent ? 1 : 0;
        if (Fillable.has("sliders", "is_seo")) {
            request.is_seo = isSeo ? 1 : 0;
        }
        if (Fillable.has("sliders", "seo_h1")) {
            request.seo_h1 = isSeo ? seoH1 : "";
        }

        // Campaña / Programación
        if (tagIdRef.current) {
            request.tag_id = tagIdRef.current.value || "";
        }
        if (startDateRef.current) {
            request.start_date = startDateRef.current.value || "";
        }
        if (endDateRef.current) {
            request.end_date = endDateRef.current.value || "";
        }

        // Media fields
        request.bg_type = activeTab;
        if (activeTab == "video" && Fillable.has("sliders", "bg_video")) {
            request.bg_video = iframeSrc;
        }

        const formData = new FormData();
        for (const key in request) {
            if (request[key] !== undefined) {
                formData.append(key, request[key]);
            }
        }

        if (activeTab == "image") {
            if (bgImageRef.current) {
                const file = bgImageRef.current.files?.[0];
                if (file) {
                    formData.append("bg_image", file);
                }
            }

            if (bgImageMobileRef.current) {
                const mobileFile = bgImageMobileRef.current.files?.[0];
                if (mobileFile) {
                    formData.append("bg_image_mobile", mobileFile);
                }
            }

            if (imageRef.current) {
                const image = imageRef.current.files?.[0];
                if (image) {
                    formData.append("image", image);
                }
            }
        } else {
            formData.append("bg_image", null);
            formData.append("bg_image_mobile", null);
        }

        // Check for image deletion flags
        if (bgImageRef.getDeleteFlag && bgImageRef.getDeleteFlag()) {
            formData.append("bg_image_delete", "DELETE");
        }
        if (
            bgImageMobileRef.getDeleteFlag &&
            bgImageMobileRef.getDeleteFlag()
        ) {
            formData.append("bg_image_mobile_delete", "DELETE");
        }
        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append("image_delete", "DELETE");
        }

        const result = await slidersRest.save(formData);
        if (!result) return;

        if (bgImageRef.resetDeleteFlag) bgImageRef.resetDeleteFlag();
        if (bgImageMobileRef.resetDeleteFlag)
            bgImageMobileRef.resetDeleteFlag();
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
    };

    const onStatusChange = async ({ id, status }) => {
        const result = await slidersRest.status({ id, status });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await slidersRest.boolean({
            id,
            field: "visible",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onIsSeoChange = async ({ id, value }) => {
        const result = await slidersRest.boolean({
            id,
            field: "is_seo",
            value,
        });
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar slider",
            text: "¿Estas seguro de eliminar este slider?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Si, eliminar",
            cancelButtonText: "Cancelar",
        });
        if (!isConfirmed) return;
        const result = await slidersRest.delete(id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    // Función para manejar el reordering remoto
    const onReorder = async (e) => {
        // e.toIndex es la nueva posición donde se quiere insertar el elemento
        const newOrderIndex = e.toIndex;

        try {
            const result = await slidersRest.reorder(
                e.itemData.id,
                newOrderIndex,
            );
            if (result) {
                await e.component.refresh();
            }
        } catch (error) {
            console.error("Error reordering slider:", error);
        }
    };

    return (
        <>
            <Table
                gridRef={gridRef}
                title="Sliders"
                rest={slidersRest}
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
                            text: "Nuevo slider",
                            hint: "Nuevo slider",
                            onClick: () => onModalOpen(),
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
                    Fillable.has("sliders", "name") && {
                        dataField: "name",
                        caption: "Titulo",
                        width: "75%",
                    },
                    Fillable.has("sliders", "bg_image") && {
                        dataField: "bg_image",
                        caption: "Imagen",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={
                                        data.bg_type == "image"
                                            ? `/storage/images/slider/${data.bg_image}`
                                            : `//img.youtube.com/vi/${data.bg_video}/mqdefault.jpg`
                                    }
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
                    Fillable.has("sliders", "bg_image_mobile") && {
                        dataField: "bg_image_mobile",
                        caption: "Imagen Mobile",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={
                                        data.bg_type == "image"
                                            ? `/storage/images/slider/${data.bg_image_mobile}`
                                            : `//img.youtube.com/vi/${data.bg_video}/mqdefault.jpg`
                                    }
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
                    Fillable.has("sliders", "image") && {
                        dataField: "image",
                        caption: "Imagen",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={
                                        data.bg_type == "image"
                                            ? `/storage/images/slider/${data.image}`
                                            : `//img.youtube.com/vi/${data.bg_video}/mqdefault.jpg`
                                    }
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
                    Fillable.has("sliders", "is_seo") && {
                        dataField: "is_seo",
                        caption: "H1 SEO",
                        dataType: "boolean",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.is_seo == 1}
                                    onChange={() =>
                                        onIsSeoChange({
                                            id: data.id,
                                            value: !data.is_seo,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    {
                        caption: "Campaña / Programación",
                        width: "195px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            const linkedTag = data?.tag || (data?.tag_id ? tags.find((t) => String(t.id) === String(data.tag_id)) : null);
                            const effectiveStart = linkedTag ? linkedTag.start_date : data?.start_date;
                            const effectiveEnd = linkedTag ? linkedTag.end_date : data?.end_date;
                            const hasDates = Boolean(effectiveStart || effectiveEnd);

                            const content = (
                                <div style={{ fontSize: "11px", lineHeight: "1.35" }}>
                                    {linkedTag ? (
                                        <div className="badge bg-primary text-wrap mb-1 d-inline-flex align-items-center gap-1">
                                            <i className="fa fa-tag"></i> {linkedTag.name}
                                        </div>
                                    ) : (
                                        <span className="text-muted d-block">Sin campaña</span>
                                    )}
                                    {hasDates ? (
                                        <div className="text-muted small">
                                            {effectiveStart && <div>📅 {formatDateTimeForDisplay(effectiveStart)}</div>}
                                            {effectiveEnd && <div>🏁 {formatDateTimeForDisplay(effectiveEnd)}</div>}
                                        </div>
                                    ) : (
                                        <span className="badge bg-light text-dark border">Permanente</span>
                                    )}
                                </div>
                            );
                            ReactAppend(container, content);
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
                    // {
                    //   dataField: 'status',
                    //   caption: 'Estado',
                    //   dataType: 'boolean',
                    //   cellTemplate: (container, { data }) => {
                    //     switch (data.status) {
                    //       case 1:
                    //         ReactAppend(container, <span className='badge bg-success rounded-pill'>Activo</span>)
                    //         break
                    //       case 0:
                    //         ReactAppend(container, <span className='badge bg-danger rounded-pill'>Inactivo</span>)
                    //         break
                    //       default:
                    //         ReactAppend(container, <span className='badge bg-dark rounded-pill'>Eliminado</span>)
                    //         break
                    //     }
                    //   }
                    // },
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
                                    className: "btn btn-xs btn-soft-danger",
                                    title: "Eliminar",
                                    icon: "fa fa-trash",
                                    onClick: () => onDeleteClicked(data.id),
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
                title={isEditing ? "Editar slider" : "Agregar slider"}
                onSubmit={onModalSubmit}
                size="lg"
            >
                <div className="row" id="sliders-container">
                    <input ref={idRef} type="hidden" />

                    {/* Form Tabs Navigation */}
                    <div className="col-12 mb-3">
                        <ul className="nav nav-pills nav-fill">
                            {(Fillable.has("sliders", "name") ||
                                Fillable.has("sliders", "subtitle") ||
                                Fillable.has("sliders", "description")) && (
                                <li className="nav-item">
                                    <a
                                        href="#form-tab-content"
                                        className={`nav-link ${activeFormTab === "content" ? "active" : ""}`}
                                        onClick={() =>
                                            setActiveFormTab("content")
                                        }
                                    >
                                        Contenido
                                    </a>
                                </li>
                            )}
                            {(Fillable.has("sliders", "bg_image") ||
                                Fillable.has("sliders", "bg_image_mobile") ||
                                Fillable.has("sliders", "image") ||
                                Fillable.has("sliders", "bg_video")) && (
                                <li className="nav-item">
                                    <a
                                        href="#form-tab-media"
                                        className={`nav-link ${activeFormTab === "media" ? "active" : ""}`}
                                        onClick={() =>
                                            setActiveFormTab("media")
                                        }
                                    >
                                        Multimedia
                                    </a>
                                </li>
                            )}
                            {(Fillable.has("sliders", "button_text") ||
                                Fillable.has("sliders", "button_link") ||
                                Fillable.has(
                                    "sliders",
                                    "secondary_button_text",
                                ) ||
                                Fillable.has(
                                    "sliders",
                                    "secondary_button_link",
                                )) && (
                                <li className="nav-item">
                                    <a
                                        href="#form-tab-buttons"
                                        className={`nav-link ${activeFormTab === "buttons" ? "active" : ""}`}
                                        onClick={() =>
                                            setActiveFormTab("buttons")
                                        }
                                    >
                                        Botones
                                    </a>
                                </li>
                            )}
                            {(Fillable.has("sliders", "title_color") ||
                                Fillable.has("sliders", "description_color") ||
                                Fillable.has("sliders", "show_overlay")) && (
                                <li className="nav-item">
                                    <a
                                        href="#form-tab-colors"
                                        className={`nav-link ${activeFormTab === "colors" ? "active" : ""}`}
                                        onClick={() =>
                                            setActiveFormTab("colors")
                                        }
                                    >
                                        Colores
                                    </a>
                                </li>
                            )}
                            <li className="nav-item">
                                <a
                                    href="#form-tab-config"
                                    className={`nav-link ${activeFormTab === "config" ? "active" : ""}`}
                                    onClick={() => setActiveFormTab("config")}
                                >
                                    Configuración
                                </a>
                            </li>
                            <li className="nav-item">
                                <a
                                    href="#form-tab-campaign"
                                    className={`nav-link ${activeFormTab === "campaign" ? "active" : ""}`}
                                    onClick={() => setActiveFormTab("campaign")}
                                >
                                    <i className="fa fa-tag me-1"></i> Campaña
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Content Tab */}
                    {(Fillable.has("sliders", "name") ||
                        Fillable.has("sliders", "subtitle") ||
                        Fillable.has("sliders", "description") ||
                        Fillable.has("sliders", "content_align") ||
                        Fillable.has("sliders", "vertical_align") ||
                        Fillable.has("sliders", "content_width")) && (
                        <div
                            className={`col-12 ${activeFormTab !== "content" ? "d-none" : ""}`}
                        >
                            <div className="row">
                                {Fillable.has("sliders", "name") && (
                                    <TextareaFormGroup
                                        eRef={nameRef}
                                        label="Título principal (use Enter o '|' para salto de línea, y *texto* para cursiva/font-medium)"
                                        col="col-12"
                                        rows={3}
                                        required
                                    />
                                )}
                                {/* Subtítulo ocultado por requerimiento */}
                                <input ref={subtitleRef} type="hidden" />

                                {Fillable.has("sliders", "description") && (
                                    <TextareaFormGroup
                                        eRef={descriptionRef}
                                        label="Descripción"
                                        rows={3}
                                        col="col-12"
                                    />
                                )}

                                {(Fillable.has("sliders", "content_align") ||
                                    Fillable.has("sliders", "vertical_align") ||
                                    Fillable.has("sliders", "content_width")) && (
                                    <>
                                        <div className="col-12 mt-3 mb-2">
                                            <h6 className="text-muted border-bottom pb-1">
                                                Posición y dimensiones del contenido
                                            </h6>
                                        </div>
                                        {Fillable.has("sliders", "content_align") && (
                                            <div className="col-sm-4 mb-2">
                                                <label className="form-label">
                                                    Alineación Horizontal
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={contentAlign}
                                                    onChange={(e) =>
                                                        setContentAlign(
                                                            e.target.value,
                                                        )
                                                    }
                                                >
                                                    <option value="left">
                                                        Izquierda
                                                    </option>
                                                    <option value="center">
                                                        Centro
                                                    </option>
                                                    <option value="right">
                                                        Derecha
                                                    </option>
                                                </select>
                                            </div>
                                        )}
                                        {Fillable.has("sliders", "vertical_align") && (
                                            <div className="col-sm-4 mb-2">
                                                <label className="form-label">
                                                    Alineación Vertical
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={verticalAlign}
                                                    onChange={(e) =>
                                                        setVerticalAlign(
                                                            e.target.value,
                                                        )
                                                    }
                                                >
                                                    <option value="top">
                                                        Arriba
                                                    </option>
                                                    <option value="middle">
                                                        Medio / Centro
                                                    </option>
                                                    <option value="bottom">
                                                        Abajo
                                                    </option>
                                                </select>
                                            </div>
                                        )}
                                        {Fillable.has("sliders", "content_width") && (
                                            <div className="col-sm-4 mb-2">
                                                <label className="form-label">
                                                    Ancho del Contenido
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={contentWidth}
                                                    onChange={(e) =>
                                                        setContentWidth(
                                                            e.target.value,
                                                        )
                                                    }
                                                >
                                                    <option value="max-w-[380px]">
                                                        Extra Estrecho (380px)
                                                    </option>
                                                    <option value="max-w-[430px]">
                                                        Muy Estrecho (430px)
                                                    </option>
                                                    <option value="max-w-[540px]">
                                                        Estrecho (540px)
                                                    </option>
                                                    <option value="max-w-2xl">
                                                        Compacto (~670px)
                                                    </option>
                                                    <option value="max-w-3xl">
                                                        Moderado (~770px)
                                                    </option>
                                                    <option value="max-w-4xl">
                                                        Estándar (~900px)
                                                    </option>
                                                    <option value="max-w-5xl">
                                                        Amplio (~1020px)
                                                    </option>
                                                    <option value="max-w-6xl">
                                                        Muy Amplio (~1150px)
                                                    </option>
                                                    <option value="max-w-7xl">
                                                        Extendido (~1280px)
                                                    </option>
                                                    <option value="max-w-full">
                                                        Ancho Completo (100%)
                                                    </option>
                                                </select>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Media Tab */}
                    {(Fillable.has("sliders", "bg_image") ||
                        Fillable.has("sliders", "bg_image_mobile") ||
                        Fillable.has("sliders", "image") ||
                        Fillable.has("sliders", "bg_video")) && (
                        <div
                            className={`col-12 ${activeFormTab !== "media" ? "d-none" : ""}`}
                        >
                            {Fillable.has("sliders", "bg_video") && (
                                <ul className="nav nav-pills navtab-bg nav-justified">
                                    <li className="nav-item">
                                        <a
                                            href="#tab-image"
                                            data-bs-toggle="tab"
                                            aria-expanded="false"
                                            className={`nav-link ${activeTab == "image" && "active"}`}
                                            onClick={() =>
                                                setActiveTab("image")
                                            }
                                        >
                                            Imagen
                                        </a>
                                    </li>
                                    <li className="nav-item">
                                        <a
                                            href="#tab-video"
                                            data-bs-toggle="tab"
                                            aria-expanded="true"
                                            className={`nav-link ${activeTab == "video" && "active"}`}
                                            onClick={() =>
                                                setActiveTab("video")
                                            }
                                        >
                                            Video
                                        </a>
                                    </li>
                                </ul>
                            )}
                            <div className="tab-content">
                                <div
                                    className={`tab-pane ${activeTab == "image" && "show active"}`}
                                    id="tab-image"
                                >
                                    <div className="row">
                                        <ImageFormGroup
                                            hidden={
                                                !Fillable.has(
                                                    "sliders",
                                                    "bg_image",
                                                )
                                            }
                                            eRef={bgImageRef}
                                            name="bg_image"
                                            aspect={
                                                Fillable.has(
                                                    "sliders",
                                                    "bg_image_mobile",
                                                )
                                                    ? "4/3"
                                                    : "16/9"
                                            }
                                            label="Imagen de fondo (Desktop)"
                                            col={
                                                Fillable.has(
                                                    "sliders",
                                                    "bg_image_mobile",
                                                )
                                                    ? "col-md-8"
                                                    : "col-12"
                                            }
                                        />
                                        <ImageFormGroup
                                            hidden={
                                                !Fillable.has(
                                                    "sliders",
                                                    "bg_image_mobile",
                                                )
                                            }
                                            eRef={bgImageMobileRef}
                                            name="bg_image_mobile"
                                            aspect="9/14"
                                            label="Imagen (Mobile)"
                                            col="col-md-4"
                                        />
                                    </div>
                                    <ImageFormGroup
                                        hidden={
                                            !Fillable.has("sliders", "image")
                                        }
                                        eRef={imageRef}
                                        name="image"
                                        label="Imagen"
                                    />
                                </div>
                                {Fillable.has("sliders", "bg_video") && (
                                    <div
                                        className={`tab-pane ${activeTab == "video" && "show active"}`}
                                        id="tab-video"
                                    >
                                        <InputFormGroup
                                            eRef={bgVideoRef}
                                            label="URL (Youtube)"
                                            type="link"
                                            onChange={(e) =>
                                                setIframeSrc(
                                                    getYTVideoId(
                                                        e.target.value,
                                                    ),
                                                )
                                            }
                                        />
                                        <iframe
                                            src={`https://www.youtube.com/embed/${iframeSrc}`}
                                            className="w-100 rounded border mb-2"
                                            style={{
                                                aspectRatio: 21 / 9,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Buttons Tab */}
                    {(Fillable.has("sliders", "button_text") ||
                        Fillable.has("sliders", "button_link") ||
                        Fillable.has("sliders", "secondary_button_text") ||
                        Fillable.has("sliders", "secondary_button_link")) && (
                        <div
                            className={`col-12 ${activeFormTab !== "buttons" ? "d-none" : ""}`}
                        >
                            <div className="row">
                                {(Fillable.has("sliders", "button_text") ||
                                    Fillable.has("sliders", "button_link")) && (
                                    <>
                                        <div className="col-12 mb-3">
                                            <h6 className="text-muted">
                                                Botón Principal
                                            </h6>
                                        </div>
                                        {Fillable.has(
                                            "sliders",
                                            "button_text",
                                        ) && (
                                            <InputFormGroup
                                                eRef={buttonTextRef}
                                                label="Texto del botón"
                                                col="col-sm-6"
                                                required
                                            />
                                        )}
                                        {Fillable.has(
                                            "sliders",
                                            "button_link",
                                        ) && (
                                            <InputFormGroup
                                                eRef={buttonLinkRef}
                                                label="URL del botón"
                                                col="col-sm-6"
                                                required
                                            />
                                        )}
                                        {Fillable.has(
                                            "sliders",
                                            "button_new_tab",
                                        ) && (
                                            <div className="col-sm-6 mt-2">
                                                <label className="form-label">
                                                    Abrir en nueva pestaña
                                                </label>
                                                <div className="form-check form-switch">
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        checked={buttonNewTab}
                                                        onChange={(e) =>
                                                            setButtonNewTab(
                                                                e.target
                                                                    .checked,
                                                            )
                                                        }
                                                        style={{
                                                            width: "50px",
                                                            height: "25px",
                                                        }}
                                                    />
                                                    <label className="form-check-label ms-2">
                                                        {buttonNewTab
                                                            ? "Sí"
                                                            : "No"}
                                                    </label>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}

                                {(Fillable.has(
                                    "sliders",
                                    "secondary_button_text",
                                ) ||
                                    Fillable.has(
                                        "sliders",
                                        "secondary_button_link",
                                    )) && (
                                    <>
                                        <div className="col-12 mt-3 mb-3">
                                            <h6 className="text-muted">
                                                Botón Secundario
                                            </h6>
                                        </div>
                                        {Fillable.has(
                                            "sliders",
                                            "secondary_button_text",
                                        ) && (
                                            <InputFormGroup
                                                eRef={secondaryButtonTextRef}
                                                label="Texto del botón secundario"
                                                col="col-sm-6"
                                            />
                                        )}
                                        {Fillable.has(
                                            "sliders",
                                            "secondary_button_link",
                                        ) && (
                                            <InputFormGroup
                                                eRef={secondaryButtonLinkRef}
                                                label="URL del botón secundario"
                                                col="col-sm-6"
                                            />
                                        )}
                                        {Fillable.has(
                                            "sliders",
                                            "secondary_button_new_tab",
                                        ) && (
                                            <div className="col-sm-6 mt-2">
                                                <label className="form-label">
                                                    Abrir en nueva pestaña
                                                </label>
                                                <div className="form-check form-switch">
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        checked={buttonSecondaryNewTab}
                                                        onChange={(e) =>
                                                            setButtonSecondaryNewTab(
                                                                e.target.checked,
                                                            )
                                                        }
                                                        style={{
                                                            width: "50px",
                                                            height: "25px",
                                                        }}
                                                    />
                                                    <label className="form-check-label ms-2">
                                                        {buttonSecondaryNewTab
                                                            ? "Sí"
                                                            : "No"}
                                                    </label>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Colors Tab */}
                    {(Fillable.has("sliders", "title_color") ||
                        Fillable.has("sliders", "description_color") ||
                        Fillable.has("sliders", "show_overlay")) && (
                        <div
                            className={`col-12 ${activeFormTab !== "colors" ? "d-none" : ""}`}
                        >
                            <div className="row">
                                {Fillable.has("sliders", "title_color") && (
                                    <div className="col-sm-6">
                                        <label className="form-label">
                                            Color del título
                                        </label>
                                        <input
                                            ref={titleColorRef}
                                            type="color"
                                            className="form-control form-control-color"
                                            defaultValue="#000000"
                                            title="Seleccionar color del título"
                                        />
                                    </div>
                                )}
                                {Fillable.has(
                                    "sliders",
                                    "description_color",
                                ) && (
                                    <div className="col-sm-6">
                                        <label className="form-label">
                                            Color de la descripción
                                        </label>
                                        <input
                                            ref={descriptionColorRef}
                                            type="color"
                                            className="form-control form-control-color"
                                            defaultValue="#000000"
                                            title="Seleccionar color de la descripción"
                                        />
                                    </div>
                                )}

                                {/* Overlay Settings */}
                                {Fillable.has("sliders", "show_overlay") && (
                                    <>
                                        <div className="col-12 mt-4 mb-3">
                                            <h6 className="text-muted border-bottom pb-2">
                                                Configuración del Overlay
                                            </h6>
                                        </div>
                                        <div className="col-sm-3">
                                            <label className="form-label">
                                                Mostrar Overlay
                                            </label>
                                            <div className="form-check form-switch">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    checked={showOverlay}
                                                    onChange={(e) =>
                                                        setShowOverlay(
                                                            e.target.checked,
                                                        )
                                                    }
                                                    style={{
                                                        width: "50px",
                                                        height: "25px",
                                                    }}
                                                />
                                                <label className="form-check-label ms-2">
                                                    {showOverlay ? "Sí" : "No"}
                                                </label>
                                            </div>
                                        </div>
                                        <div className="col-sm-3">
                                            <label className="form-label">
                                                Tipo de Overlay
                                            </label>
                                            <select
                                                className="form-select"
                                                value={overlayType}
                                                onChange={(e) =>
                                                    setOverlayType(
                                                        e.target.value,
                                                    )
                                                }
                                                disabled={!showOverlay}
                                            >
                                                <option value="gradient">
                                                    Gradiente
                                                </option>
                                                <option value="solid">
                                                    Color Sólido
                                                </option>
                                            </select>
                                        </div>
                                        <div className="col-sm-3">
                                            <label className="form-label">
                                                Color del Overlay
                                            </label>
                                            <input
                                                type="color"
                                                className="form-control form-control-color w-100"
                                                value={overlayColor}
                                                onChange={(e) =>
                                                    setOverlayColor(
                                                        e.target.value,
                                                    )
                                                }
                                                title="Seleccionar color del overlay"
                                                disabled={!showOverlay}
                                            />
                                        </div>
                                        {overlayType === "gradient" && (
                                            <div className="col-sm-3">
                                                <label className="form-label">
                                                    Dirección
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={overlayDirection}
                                                    onChange={(e) =>
                                                        setOverlayDirection(
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={!showOverlay}
                                                >
                                                    <option value="to-r">
                                                        → Izquierda a Derecha
                                                    </option>
                                                    <option value="to-l">
                                                        ← Derecha a Izquierda
                                                    </option>
                                                    <option value="to-b">
                                                        ↓ Arriba a Abajo
                                                    </option>
                                                    <option value="to-t">
                                                        ↑ Abajo a Arriba
                                                    </option>
                                                    <option value="to-tr">
                                                        ↗ Diagonal
                                                        Arriba-Derecha
                                                    </option>
                                                    <option value="to-tl">
                                                        ↖ Diagonal
                                                        Arriba-Izquierda
                                                    </option>
                                                    <option value="to-br">
                                                        ↘ Diagonal Abajo-Derecha
                                                    </option>
                                                    <option value="to-bl">
                                                        ↙ Diagonal
                                                        Abajo-Izquierda
                                                    </option>
                                                </select>
                                            </div>
                                        )}
                                        <div
                                            className={
                                                overlayType === "gradient"
                                                    ? "col-sm-12 mt-2"
                                                    : "col-sm-3"
                                            }
                                        >
                                            <label className="form-label">
                                                Opacidad: {overlayOpacity}%
                                            </label>
                                            <input
                                                type="range"
                                                className="form-range"
                                                min="0"
                                                max="100"
                                                value={overlayOpacity}
                                                onChange={(e) =>
                                                    setOverlayOpacity(
                                                        parseInt(
                                                            e.target.value,
                                                        ),
                                                    )
                                                }
                                                disabled={!showOverlay}
                                            />
                                        </div>

                                        {/* Preview del overlay */}
                                        {showOverlay && (
                                            <div className="col-12 mt-3">
                                                <label className="form-label">
                                                    Vista previa del overlay
                                                </label>
                                                <div
                                                    className="rounded border position-relative overflow-hidden"
                                                    style={{
                                                        height: "80px",
                                                        background:
                                                            overlayType ===
                                                            "solid"
                                                                ? `${overlayColor}${Math.round(
                                                                      overlayOpacity *
                                                                          2.55,
                                                                  )
                                                                      .toString(
                                                                          16,
                                                                      )
                                                                      .padStart(
                                                                          2,
                                                                          "0",
                                                                      )}`
                                                                : `linear-gradient(${
                                                                      overlayDirection ===
                                                                      "to-r"
                                                                          ? "to right"
                                                                          : overlayDirection ===
                                                                              "to-l"
                                                                            ? "to left"
                                                                            : overlayDirection ===
                                                                                "to-t"
                                                                              ? "to top"
                                                                              : overlayDirection ===
                                                                                  "to-b"
                                                                                ? "to bottom"
                                                                                : overlayDirection ===
                                                                                    "to-tr"
                                                                                  ? "to top right"
                                                                                  : overlayDirection ===
                                                                                      "to-tl"
                                                                                    ? "to top left"
                                                                                    : overlayDirection ===
                                                                                        "to-br"
                                                                                      ? "to bottom right"
                                                                                      : "to bottom left"
                                                                  }, ${overlayColor}${Math.round(
                                                                      overlayOpacity *
                                                                          2.55,
                                                                  )
                                                                      .toString(
                                                                          16,
                                                                      )
                                                                      .padStart(
                                                                          2,
                                                                          "0",
                                                                      )}, transparent)`,
                                                    }}
                                                >
                                                    <div
                                                        className="position-absolute w-100 h-100"
                                                        style={{
                                                            backgroundImage:
                                                                "url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='10' height='10' fill='%23ccc'/%3E%3Crect x='10' y='10' width='10' height='10' fill='%23ccc'/%3E%3C/svg%3E\")",
                                                            backgroundSize:
                                                                "20px 20px",
                                                            zIndex: -1,
                                                        }}
                                                    ></div>
                                                </div>
                                                <small className="text-muted">
                                                    {overlayType === "solid"
                                                        ? "Color sólido con la opacidad seleccionada"
                                                        : "El gradiente irá desde el color seleccionado hasta transparente"}
                                                </small>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Config Tab */}
                    <div
                        className={`col-12 ${activeFormTab !== "config" ? "d-none" : ""}`}
                    >
                        <div className="row">
                            {Fillable.has("sliders", "duration") && (
                                <InputFormGroup
                                    eRef={durationRef}
                                    label="Duración en segundos (ej: 5 para 5 segundos). Dejar vacío para usar el valor por defecto."
                                    col="col-sm-6"
                                    type="number"
                                />
                            )}
                            <div className="col-sm-6 mb-3">
                                <label className="form-label">
                                    Mostrar Contenido (Título, descripción y botones)
                                </label>
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        checked={showContent}
                                        onChange={(e) =>
                                            setShowContent(e.target.checked)
                                        }
                                        style={{
                                            width: "50px",
                                            height: "25px",
                                        }}
                                    />
                                    <label className="form-check-label ms-2">
                                        {showContent ? "Sí" : "No"}
                                    </label>
                                </div>
                            </div>
                            {Fillable.has("sliders", "is_seo") && (
                                <div className="col-sm-6 mb-3">
                                    <label className="form-label">
                                        Establecer como H1 SEO
                                    </label>
                                    <div className="form-check form-switch">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            checked={isSeo}
                                            onChange={(e) => {
                                                setIsSeo(e.target.checked);
                                                if (!e.target.checked) setSeoH1("");
                                            }}
                                            style={{
                                                width: "50px",
                                                height: "25px",
                                            }}
                                        />
                                        <label className="form-check-label ms-2">
                                            {isSeo ? "Sí" : "No"}
                                        </label>
                                    </div>
                                </div>
                            )}
                            {isSeo && Fillable.has("sliders", "seo_h1") && (
                                <InputFormGroup
                                    label="Texto para H1 SEO (Visualmente oculto con sr-only)"
                                    value={seoH1}
                                    onChange={(e) => setSeoH1(e.target.value)}
                                    col="col-12"
                                    required
                                />
                            )}
                        </div>
                    </div>

                    {/* Campaign Tab */}
                    <div
                        className={`col-12 ${activeFormTab !== "campaign" ? "d-none" : ""}`}
                    >
                        <div className="card border border-light shadow-none bg-light-subtle rounded-3 p-3 mb-3">
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                                <div className="d-flex align-items-center gap-2">
                                    <i className="fa fa-info-circle text-primary fs-5"></i>
                                    <h6 className="mb-0 text-primary fw-bold">
                                        Sincronización con Campañas y Horarios
                                    </h6>
                                </div>
                                {selectedTagId ? (
                                    <span className="badge bg-primary">
                                        <i className="fa fa-sync-alt me-1"></i>
                                        Sincronizado con campaña
                                    </span>
                                ) : !hasSchedule ? (
                                    <span className="badge bg-success">
                                        <i className="fa fa-infinity me-1"></i>
                                        Visible permanentemente
                                    </span>
                                ) : null}
                            </div>
                            <p className="text-muted small mb-0">
                                Vincule este slide a una <strong>Campaña / Etiqueta (Tag)</strong> para sincronizar su visibilidad y fechas automáticamente en tiempo real, o defina fechas y horas específicas de inicio y fin. Si no se especifican fechas ni campaña, el slide se mostrará de forma permanente.
                            </p>
                        </div>

                        {(selectedTagId || hasSchedule) && (
                            <div className="alert alert-warning d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-2 px-3 mb-3">
                                <div className="small">
                                    <i className="fa fa-unlink me-1"></i>
                                    ¿Deseas quitar la programación y mostrar este slider siempre?
                                </div>
                                <button
                                    type="button"
                                    onClick={handleUnlinkCampaign}
                                    disabled={unlinkingCampaign}
                                    className="btn btn-sm btn-danger fw-semibold text-nowrap"
                                >
                                    {unlinkingCampaign ? (
                                        <>
                                            <i className="fa fa-spinner fa-spin me-1"></i>
                                            Desvinculando...
                                        </>
                                    ) : (
                                        <>
                                            <i className="fa fa-unlink me-1"></i>
                                            Desvincular de campaña y mostrar permanentemente
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        <div className="form-group mb-3">
                            <label className="form-label fw-bold">
                                <i className="fa fa-tag me-1 text-primary"></i>
                                Vincular a Campaña / Etiqueta (Tag)
                            </label>
                            <select
                                ref={tagIdRef}
                                className="form-select"
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedTagId(val);
                                    const selectedTag = tags.find((t) => String(t.id) === String(val));
                                    if (selectedTag) {
                                        const startVal = formatDateTimeForInput(selectedTag.start_date);
                                        const endVal = formatDateTimeForInput(selectedTag.end_date);
                                        if (startDateRef.current) startDateRef.current.value = startVal;
                                        if (endDateRef.current) endDateRef.current.value = endVal;
                                        setHasSchedule(Boolean(startVal || endVal));
                                    } else {
                                        if (startDateRef.current) startDateRef.current.value = "";
                                        if (endDateRef.current) endDateRef.current.value = "";
                                        setHasSchedule(false);
                                    }
                                }}
                            >
                                <option value="">-- Ninguna (Slider General / Sin campaña) --</option>
                                {tags.map((tag) => (
                                    <option key={tag.id} value={tag.id}>
                                        {tag.name} {tag.start_date || tag.end_date ? `(${tag.start_date ? formatDateTimeForDisplay(tag.start_date) : 'Inicio'} - ${tag.end_date ? formatDateTimeForDisplay(tag.end_date) : 'Sin fin'})` : '(Permanente)'}
                                    </option>
                                ))}
                            </select>
                            <small className="text-muted d-block mt-1">
                                {selectedTagId
                                    ? "Las fechas y horas se sincronizan automáticamente con esta campaña. Si actualizas el horario en /admin/tags, este slider se actualizará al instante."
                                    : "Al seleccionar una campaña, el slide solo se mostrará en la tienda mientras dicha campaña esté activa en fecha y hora."}
                            </small>
                        </div>

                        <div className="row">
                            <div className="col-md-6">
                                <div className="form-group mb-3">
                                    <label className="form-label fw-bold">
                                        <i className="fa fa-play-circle me-1 text-success"></i>
                                        Fecha y Hora de Inicio
                                    </label>
                                    <input
                                        ref={startDateRef}
                                        type="datetime-local"
                                        readOnly={Boolean(selectedTagId)}
                                        onChange={() =>
                                            setHasSchedule(
                                                Boolean(
                                                    startDateRef.current?.value ||
                                                        endDateRef.current?.value
                                                )
                                            )
                                        }
                                        className={`form-control ${selectedTagId ? "bg-light text-muted" : ""}`}
                                        placeholder="Opcional: Fecha y hora de inicio"
                                    />
                                    <small className="text-muted">
                                        {selectedTagId
                                            ? "Controlado automáticamente por la campaña vinculada"
                                            : "Dejar vacío si no requiere fecha de inicio fija"}
                                    </small>
                                </div>
                            </div>

                            <div className="col-md-6">
                                <div className="form-group mb-3">
                                    <label className="form-label fw-bold">
                                        <i className="fa fa-stop-circle me-1 text-danger"></i>
                                        Fecha y Hora de Fin
                                    </label>
                                    <input
                                        ref={endDateRef}
                                        type="datetime-local"
                                        readOnly={Boolean(selectedTagId)}
                                        onChange={() =>
                                            setHasSchedule(
                                                Boolean(
                                                    startDateRef.current?.value ||
                                                        endDateRef.current?.value
                                                )
                                            )
                                        }
                                        className={`form-control ${selectedTagId ? "bg-light text-muted" : ""}`}
                                        placeholder="Opcional: Fecha y hora de fin"
                                    />
                                    <small className="text-muted">
                                        {selectedTagId
                                            ? "Controlado automáticamente por la campaña vinculada"
                                            : "Dejar vacío si no requiere fecha de expiración fija"}
                                    </small>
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
        <BaseAdminto {...properties} title="Sliders">
            <Sliders {...properties} />
        </BaseAdminto>,
    );
});
