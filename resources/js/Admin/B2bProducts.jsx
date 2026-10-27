import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import ReactAppend from "../Utils/ReactAppend";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Swal from "sweetalert2";
import B2bProductsRest from "../Actions/Admin/B2bProductsRest";

const b2bProductsRest = new B2bProductsRest();

const B2bProducts = () => {
    const gridRef = useRef();
    const modalRef = useRef();

    // Form element refs
    const idRef = useRef();
    const nameRef = useRef();
    const productDescriptionRef = useRef();
    const imageRef = useRef();
    const titleRef = useRef();
    const descriptionRef = useRef();
    const buttonTextRef = useRef();
    const buttonUrlRef = useRef();
    const whatsappPhoneRef = useRef();
    const whatsappMessageRef = useRef();

    const [isEditing, setIsEditing] = useState(false);
    const [hasHeader, setHasHeader] = useState(false);
    const [isWhatsapp, setIsWhatsapp] = useState(false);

    const onModalOpen = (data) => {
        setIsEditing(!!data?.id);

        if (idRef.current) idRef.current.value = data?.id ?? "";
        if (nameRef.current) nameRef.current.value = data?.name ?? "";
        if (productDescriptionRef.current)
            productDescriptionRef.current.value = data?.product_description ?? "";
        if (titleRef.current) titleRef.current.value = data?.title ?? "";
        if (descriptionRef.current)
            descriptionRef.current.value = data?.description ?? "";
        if (buttonTextRef.current)
            buttonTextRef.current.value = data?.button_text ?? "Cotiza ahora";
        if (buttonUrlRef.current)
            buttonUrlRef.current.value = data?.button_url ?? "";
        if (whatsappPhoneRef.current)
            whatsappPhoneRef.current.value = data?.whatsapp_phone ?? "";
        if (whatsappMessageRef.current)
            whatsappMessageRef.current.value = data?.whatsapp_message ?? "";

        const headerActive = Boolean(data?.has_header);
        setHasHeader(headerActive);

        const waActive = Boolean(data?.is_whatsapp);
        setIsWhatsapp(waActive);

        if (imageRef.image) {
            imageRef.image.src = data?.image
                ? `/storage/images/b2b_product/${data.image}`
                : "";
        }
        if (imageRef.current) imageRef.current.value = null;

        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        const nameValue = nameRef.current?.value?.trim() || "";
        if (!nameValue) {
            Swal.fire({
                icon: "warning",
                title: "Campo requerido",
                text: "El campo Nombre de producto B2B es obligatorio.",
                confirmButtonColor: "#A47D44",
            });
            return;
        }

        const formData = new FormData();
        if (idRef.current?.value) {
            formData.append("id", idRef.current.value);
        }

        formData.append("name", nameValue);
        formData.append(
            "product_description",
            productDescriptionRef.current?.value || ""
        );
        formData.append("title", titleRef.current?.value || "");
        formData.append("description", descriptionRef.current?.value || "");
        formData.append("has_header", hasHeader ? "1" : "0");
        formData.append("button_text", buttonTextRef.current?.value || "");
        formData.append("button_url", buttonUrlRef.current?.value || "");
        formData.append("is_whatsapp", isWhatsapp ? "1" : "0");
        formData.append(
            "whatsapp_phone",
            whatsappPhoneRef.current?.value || ""
        );
        formData.append(
            "whatsapp_message",
            whatsappMessageRef.current?.value || ""
        );

        const file = imageRef.current?.files?.[0];
        if (file) {
            formData.append("image", file);
        }

        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append("image_delete", "DELETE");
        }

        const result = await b2bProductsRest.save(formData);
        if (!result) return;

        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await b2bProductsRest.boolean({
            id,
            field: "visible",
            value,
        });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (row) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar producto B2B",
            text: `¿Estás seguro de que deseas eliminar "${row.name}"?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#d33",
            cancelButtonColor: "#6c757d",
        });

        if (!isConfirmed) return;

        const result = await b2bProductsRest.delete(row.id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    return (
        <>
            <Table
                gridRef={gridRef}
                title="Productos B2B"
                rest={b2bProductsRest}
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
                            text: "Nuevo producto B2B",
                            hint: "Nuevo producto B2B",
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
                        dataField: "image",
                        caption: "Imagen",
                        width: "100px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={
                                        data.image
                                            ? `/storage/images/b2b_product/${data.image}`
                                            : "/api/cover/thumbnail/null"
                                    }
                                    style={{
                                        width: "70px",
                                        height: "50px",
                                        objectFit: "cover",
                                        objectPosition: "center",
                                        borderRadius: "6px",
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
                        dataField: "name",
                        caption: "Producto B2B",
                        width: "35%",
                    },
                    {
                        dataField: "title",
                        caption: "Título Principal",
                        width: "25%",
                        cellTemplate: (container, { data }) => {
                            container.text(data.title || "-");
                        },
                    },
                    {
                        dataField: "is_whatsapp",
                        caption: "Destino",
                        width: "130px",
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <span
                                    className={`badge ${
                                        data.is_whatsapp
                                            ? "bg-success text-white"
                                            : "bg-secondary text-white"
                                    }`}
                                >
                                    {data.is_whatsapp ? "WhatsApp" : "Enlace"}
                                </span>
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
                        width: "110px",
                        cellTemplate: (container, { data }) => {
                            container.css("text-overflow", "unset");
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
                        allowFiltering: false,
                        allowExporting: false,
                    },
                ]}
            />

            <Modal
                modalRef={modalRef}
                title={
                    isEditing
                        ? "Editar producto B2B"
                        : "Agregar nuevo producto B2B"
                }
                onSubmit={onModalSubmit}
                size="lg"
            >
                <input ref={idRef} type="hidden" />

                {/* Sección de Encabezado Superior */}
                <div className="card mb-3 border">
                    <div className="card-header bg-light py-2">
                        <div className="d-flex align-items-center justify-content-between">
                            <span className="fw-bold text-dark">
                                Encabezado Superior (Opcional)
                            </span>
                            <div className="form-check form-switch mb-0">
                                <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="hasHeaderSwitch"
                                    checked={hasHeader}
                                    onChange={(e) =>
                                        setHasHeader(e.target.checked)
                                    }
                                />
                                <label
                                    className="form-check-label ms-1"
                                    htmlFor="hasHeaderSwitch"
                                >
                                    Mostrar título y descripción principal
                                </label>
                            </div>
                        </div>
                    </div>
                    <div className={`card-body ${!hasHeader ? "d-none" : ""}`}>
                        <InputFormGroup
                            eRef={titleRef}
                            label="Título principal (ej: +25 Empresas)"
                            placeholder="Ej: +25 Empresas"
                        />
                        <TextareaFormGroup
                            eRef={descriptionRef}
                            label="Descripción principal"
                            placeholder="Breve texto descriptivo centrado bajo el título principal..."
                            rows={2}
                        />
                    </div>
                </div>

                {/* Sección del Producto B2B */}
                <div className="card mb-3 border">
                    <div className="card-header bg-light py-2">
                        <span className="fw-bold text-dark">
                            Datos del Producto B2B
                        </span>
                    </div>
                    <div className="card-body">
                        <div className="row">
                            <div className="col-md-5">
                                <ImageFormGroup
                                    eRef={imageRef}
                                    name="image"
                                    label="Imagen del producto"
                                    col="col-12"
                                    aspect={4 / 3}
                                />
                            </div>

                            <div className="col-md-7">
                                <InputFormGroup
                                    eRef={nameRef}
                                    label="Nombre de producto B2B (*)"
                                    placeholder="Ej: Purificador de aire Winix T500 Wifi"
                                    required
                                />
                                <TextareaFormGroup
                                    eRef={productDescriptionRef}
                                    label="Descripción de producto B2B"
                                    placeholder="Detalles, especificaciones o beneficios para empresas..."
                                    rows={5}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sección de Botón y Redirección */}
                <div className="card mb-2 border">
                    <div className="card-header bg-light py-2">
                        <span className="fw-bold text-dark">
                            Acción y Redirección del Botón
                        </span>
                    </div>
                    <div className="card-body">
                        <div className="row">
                            <div className="col-md-6">
                                <InputFormGroup
                                    eRef={buttonTextRef}
                                    label="Texto del botón"
                                    placeholder="Ej: Cotiza ahora"
                                />
                            </div>
                            <div className="col-md-6 d-flex align-items-center mt-3 mt-md-0">
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="isWhatsappSwitch"
                                        checked={isWhatsapp}
                                        onChange={(e) =>
                                            setIsWhatsapp(e.target.checked)
                                        }
                                    />
                                    <label
                                        className="form-check-label ms-1 fw-semibold"
                                        htmlFor="isWhatsappSwitch"
                                    >
                                        Redirigir a WhatsApp
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Opciones de WhatsApp */}
                        <div className={`row mt-2 ${!isWhatsapp ? "d-none" : ""}`}>
                            <div className="col-md-5">
                                <InputFormGroup
                                    eRef={whatsappPhoneRef}
                                    label="Número de WhatsApp (Opcional)"
                                    placeholder="Ej: 51987654321 (Dejar vacío para usar el general)"
                                />
                            </div>
                            <div className="col-md-7">
                                <InputFormGroup
                                    eRef={whatsappMessageRef}
                                    label="Mensaje predeterminado de WhatsApp (Opcional)"
                                    placeholder="Ej: Hola, deseo cotizar el producto B2B: {nombre}"
                                />
                                <small className="text-muted d-block mt-1">
                                    Si se deja vacío, se generará:{" "}
                                    <em>
                                        "Hola, deseo cotizar el producto B2B:
                                        [Nombre del producto]"
                                    </em>
                                </small>
                            </div>
                        </div>

                        {/* Opciones de Enlace URL */}
                        <div className={`row mt-2 ${isWhatsapp ? "d-none" : ""}`}>
                            <div className="col-12">
                                <InputFormGroup
                                    eRef={buttonUrlRef}
                                    label="URL de redirección"
                                    placeholder="Ej: https://tudominio.com/contacto o /contacto"
                                />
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
        <BaseAdminto {...properties}>
            <B2bProducts {...properties} />
        </BaseAdminto>
    );
});

export default B2bProducts;
