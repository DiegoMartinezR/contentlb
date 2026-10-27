import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import BaseAdminto from "@Adminto/Base";
import CreateReactScript from "@Utils/CreateReactScript";
import Table from "../Components/Adminto/Table";
import DxButton from "../Components/dx/DxButton";
import ReactAppend from "@Utils/ReactAppend";
import CommentsRest from "../Actions/Admin/CommentsRest";
import Modal from "@Adminto/Modal";
import Swal from "sweetalert2";

const commentsRest = new CommentsRest();

const Comments = ({ products = [] }) => {
    const gridRef = useRef();
    const modalRef = useRef();

    const [selectedProduct, setSelectedProduct] = useState("all");
    const [selectedTab, setSelectedTab] = useState("active"); // 'active' | 'archived'
    const [selectedStatus, setSelectedStatus] = useState("all"); // 'all' | 'approved' | 'rejected'
    const [dataLoaded, setDataLoaded] = useState(null);

    const refreshGrid = () => {
        if (gridRef.current) {
            try {
                const instance = $(gridRef.current).dxDataGrid("instance");
                if (instance) instance.refresh();
            } catch (err) {
                // grid might still be initializing
            }
        }
    };

    useEffect(() => {
        commentsRest.setExtraParams({
            item_id: selectedProduct,
            archived: selectedTab === "archived",
            status_filter: selectedStatus,
        });
        refreshGrid();
    }, [selectedProduct, selectedTab, selectedStatus]);

    // Alternar Aprobado / Denegado
    const onToggleStatus = async (comment) => {
        const actionText = comment.status ? "denegar y ocultar" : "aprobar y publicar";
        const { isConfirmed } = await Swal.fire({
            title: comment.status ? "¿Denegar comentario?" : "¿Aprobar comentario?",
            text: `¿Estás seguro de ${actionText} este comentario en el detalle de producto?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: comment.status ? "Sí, denegar" : "Sí, aprobar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: comment.status ? "#DC2626" : "#16A34A",
        });

        if (!isConfirmed) return;

        try {
            await commentsRest.toggleStatus(comment.id, !comment.status);
            Swal.fire({
                icon: "success",
                title: comment.status ? "Comentario denegado" : "Comentario aprobado",
                text: comment.status
                    ? "El comentario ya no se mostrará en la tienda."
                    : "El comentario ahora es visible en el detalle del producto.",
                timer: 2000,
                showConfirmButton: false,
            });
            refreshGrid();
            if (dataLoaded?.id === comment.id) {
                setDataLoaded((prev) => ({ ...prev, status: !prev.status }));
            }
        } catch (error) {
            Swal.fire("Error", error.message || "No se pudo cambiar el estado", "error");
        }
    };

    // Archivar comentario
    const onArchiveClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Archivar comentario",
            text: "¿Deseas mover este comentario a la bandeja de archivados?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, archivar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#F59E0B",
        });

        if (!isConfirmed) return;

        try {
            await commentsRest.archive(id);
            Swal.fire({
                icon: "success",
                title: "Comentario archivado",
                text: "El comentario se ha movido a la sección de archivados.",
                timer: 2000,
                showConfirmButton: false,
            });
            refreshGrid();
            $(modalRef.current).modal("hide");
        } catch (error) {
            Swal.fire("Error", error.message || "No se pudo archivar", "error");
        }
    };

    // Restaurar comentario archivado
    const onRestoreClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Restaurar comentario",
            text: "¿Deseas restaurar este comentario a la lista activa?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Sí, restaurar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#2563EB",
        });

        if (!isConfirmed) return;

        try {
            await commentsRest.restoreComment(id);
            Swal.fire({
                icon: "success",
                title: "Comentario restaurado",
                text: "El comentario ha vuelto a la lista activa.",
                timer: 2000,
                showConfirmButton: false,
            });
            refreshGrid();
            $(modalRef.current).modal("hide");
        } catch (error) {
            Swal.fire("Error", error.message || "No se pudo restaurar", "error");
        }
    };

    // Eliminar definitivamente
    const onDeleteClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar comentario",
            text: "Esta acción eliminará permanentemente el comentario. ¿Continuar?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#DC2626",
        });

        if (!isConfirmed) return;

        try {
            await commentsRest.delete(id);
            Swal.fire({
                icon: "success",
                title: "Eliminado",
                text: "Comentario eliminado correctamente.",
                timer: 1500,
                showConfirmButton: false,
            });
            refreshGrid();
            $(modalRef.current).modal("hide");
        } catch (error) {
            Swal.fire("Error", error.message || "No se pudo eliminar", "error");
        }
    };

    const onModalOpen = (data) => {
        setDataLoaded(data);
        $(modalRef.current).modal("show");
    };

    return (
        <>
            {/* Filtros Superiores Dinámicos */}
            <div className="card mb-3 shadow-xs border-0">
                <div className="card-body p-3">
                    <div className="row g-3 align-items-center">
                        {/* Selector de Producto */}
                        <div className="col-12 col-md-5 col-lg-4">
                            <label className="form-label text-muted small fw-bold mb-1">
                                <i className="mdi mdi-filter-variant me-1"></i> Filtrar por Producto:
                            </label>
                            <select
                                className="form-select form-select-sm"
                                value={selectedProduct}
                                onChange={(e) => {
                                    setSelectedProduct(e.target.value);
                                    setTimeout(refreshGrid, 50);
                                }}
                            >
                                <option value="all">🔍 Todos los productos ({products.length})</option>
                                {products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} {p.sku ? `(SKU: ${p.sku})` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Pestañas Activos vs Archivados */}
                        <div className="col-12 col-md-4 col-lg-4">
                            <label className="form-label text-muted small fw-bold mb-1">
                                <i className="mdi mdi-archive-outline me-1"></i> Vista de Bandeja:
                            </label>
                            <div className="btn-group btn-group-sm w-100" role="group">
                                <button
                                    type="button"
                                    className={`btn ${selectedTab === "active" ? "btn-primary" : "btn-outline-secondary"}`}
                                    onClick={() => {
                                        setSelectedTab("active");
                                        setTimeout(refreshGrid, 50);
                                    }}
                                >
                                    <i className="mdi mdi-check-circle-outline me-1"></i>
                                    Activos
                                </button>
                                <button
                                    type="button"
                                    className={`btn ${selectedTab === "archived" ? "btn-warning text-dark" : "btn-outline-secondary"}`}
                                    onClick={() => {
                                        setSelectedTab("archived");
                                        setTimeout(refreshGrid, 50);
                                    }}
                                >
                                    <i className="mdi mdi-archive me-1"></i>
                                    Archivados
                                </button>
                            </div>
                        </div>

                        {/* Filtro de Estado Aprobación */}
                        <div className="col-12 col-md-3 col-lg-3">
                            <label className="form-label text-muted small fw-bold mb-1">
                                <i className="mdi mdi-shield-check-outline me-1"></i> Publicación:
                            </label>
                            <select
                                className="form-select form-select-sm"
                                value={selectedStatus}
                                onChange={(e) => {
                                    setSelectedStatus(e.target.value);
                                    setTimeout(refreshGrid, 50);
                                }}
                            >
                                <option value="all">Todos los estados</option>
                                <option value="approved">Solo Aprobados (Visibles)</option>
                                <option value="rejected">Solo Denegados (Ocultos)</option>
                            </select>
                        </div>

                        <div className="col-12 col-md-1 col-lg-1 d-flex align-items-end justify-content-end">
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary w-100"
                                onClick={refreshGrid}
                                title="Recargar tabla"
                            >
                                <i className="mdi mdi-refresh"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabla de Comentarios */}
            <Table
                gridRef={gridRef}
                title={selectedTab === "archived" ? "Comentarios Archivados" : "Listado de Comentarios"}
                rest={commentsRest}
                customizeFilter={(filter) => {
                    // Pasar parámetros de filtrado personalizados al paginate
                    return filter;
                }}
                onRowPrepared={(e) => {
                    // Inject custom request parameters to dxDataGrid datasource
                    if (e.rowType === "data" && !e.data.status) {
                        e.rowElement.css("background-color", "rgba(254, 242, 242, 0.4)");
                    }
                }}
                toolBar={(container) => {
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "refresh",
                            hint: "Refrescar tabla",
                            onClick: refreshGrid,
                        },
                    });
                }}
                onLoadParams={{
                    item_id: selectedProduct,
                    archived: selectedTab === "archived",
                    status_filter: selectedStatus,
                }}
                columns={[
                    {
                        dataField: "id",
                        caption: "ID",
                        width: 70,
                        alignment: "center",
                    },
                    {
                        caption: "Producto",
                        minWidth: 200,
                        cellTemplate: (container, { data }) => {
                            const item = data.item;
                            if (!item) {
                                container.html('<span class="text-muted fst-italic">Producto eliminado</span>');
                                return;
                            }
                            const imgSrc = item.image
                                ? (item.image.startsWith("http") || item.image.startsWith("/")
                                    ? item.image
                                    : `/storage/images/item/${item.image}`)
                                : "/api/cover/thumbnail/null";

                            ReactAppend(
                                container,
                                <div className="d-flex align-items-center gap-2">
                                    <img
                                        src={imgSrc}
                                        alt={item.name}
                                        className="rounded border"
                                        style={{ width: "36px", height: "36px", objectFit: "contain", backgroundColor: "#f8f9fa" }}
                                        onError={(e) => {
                                            e.target.src = "/api/cover/thumbnail/null";
                                        }}
                                    />
                                    <div>
                                        <a
                                            href={`/product/${item.slug || item.id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="fw-semibold text-dark text-decoration-none small text-truncate d-block"
                                            style={{ maxWidth: "220px" }}
                                            title={item.name}
                                        >
                                            {item.name}
                                        </a>
                                        {item.sku && (
                                            <span className="text-muted" style={{ fontSize: "11px" }}>
                                                SKU: {item.sku}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        },
                    },
                    {
                        dataField: "rating",
                        caption: "Calificación",
                        width: 130,
                        alignment: "center",
                        cellTemplate: (container, { data }) => {
                            const rating = Number(data.rating) || 5;
                            const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
                            ReactAppend(
                                container,
                                <div className="text-center">
                                    <span style={{ color: "#F59E0B", fontSize: "15px", letterSpacing: "1px" }}>
                                        {stars}
                                    </span>
                                    <div className="small text-muted" style={{ fontSize: "11px" }}>
                                        {rating} de 5
                                    </div>
                                </div>
                            );
                        },
                    },
                    {
                        caption: "Autor / Cliente",
                        minWidth: 160,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <div>
                                    <span className="fw-semibold text-dark d-block small">
                                        {data.name || "Anónimo"}
                                    </span>
                                    <span className="text-muted small d-block text-truncate" style={{ maxWidth: "160px" }}>
                                        {data.email}
                                    </span>
                                    {data.user_id && (
                                        <span className="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-1.5 py-0 mt-1" style={{ fontSize: "9px" }}>
                                            <i className="fa fa-user-check me-0.5"></i> Registrado
                                        </span>
                                    )}
                                </div>
                            );
                        },
                    },
                    {
                        caption: "Comentario / Reseña",
                        minWidth: 260,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <div
                                    style={{ cursor: "pointer" }}
                                    onClick={() => onModalOpen(data)}
                                    title="Click para ver comentario completo"
                                >
                                    {data.title && (
                                        <p className="mb-0 fw-semibold text-dark small text-truncate" style={{ maxWidth: "300px" }}>
                                            "{data.title}"
                                        </p>
                                    )}
                                    <p className="mb-0 text-muted small text-truncate" style={{ maxWidth: "300px" }}>
                                        {data.comment}
                                    </p>
                                </div>
                            );
                        },
                    },
                    {
                        dataField: "recommends",
                        caption: "¿Recomienda?",
                        width: 110,
                        alignment: "center",
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                data.recommends ? (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                                        <i className="fa fa-thumbs-up me-1"></i> Sí
                                    </span>
                                ) : (
                                    <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1">
                                        <i className="fa fa-thumbs-down me-1"></i> No
                                    </span>
                                )
                            );
                        },
                    },
                    {
                        dataField: "status",
                        caption: "Publicación",
                        width: 140,
                        alignment: "center",
                        cellTemplate: (container, { data }) => {
                            const isApproved = Boolean(data.status);
                            ReactAppend(
                                container,
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(data)}
                                    className={`btn btn-xs rounded-pill px-2.5 py-1 font-semibold d-inline-flex align-items-center gap-1 cursor-pointer transition-all ${
                                        isApproved
                                            ? "btn-soft-success hover:btn-success"
                                            : "btn-soft-danger hover:btn-danger"
                                    }`}
                                    title={isApproved ? "Click para denegar (ocultar)" : "Click para aprobar (publicar)"}
                                >
                                    <i className={`fa ${isApproved ? "fa-check-circle" : "fa-times-circle"}`}></i>
                                    <span>{isApproved ? "Aprobado" : "Denegado"}</span>
                                </button>
                            );
                        },
                    },
                    {
                        dataField: "created_at",
                        caption: "Fecha",
                        width: 110,
                        alignment: "center",
                        cellTemplate: (container, { data }) => {
                            const dateStr = data.created_at
                                ? new Date(data.created_at).toLocaleDateString("es-PE")
                                : "-";
                            container.html(`<span class="small text-muted">${dateStr}</span>`);
                        },
                    },
                    {
                        caption: "Acciones",
                        width: 130,
                        alignment: "center",
                        allowFiltering: false,
                        allowExporting: false,
                        cellTemplate: (container, { data }) => {
                            container.empty();

                            // Ver detalle
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-info me-1",
                                    title: "Ver Detalle",
                                    icon: "fa fa-eye",
                                    onClick: () => onModalOpen(data),
                                })
                            );

                            // Archivar o Restaurar
                            if (data.archived) {
                                container.append(
                                    DxButton({
                                        className: "btn btn-xs btn-soft-warning me-1",
                                        title: "Restaurar Comentario",
                                        icon: "fa fa-undo",
                                        onClick: () => onRestoreClicked(data.id),
                                    })
                                );
                            } else {
                                container.append(
                                    DxButton({
                                        className: "btn btn-xs btn-soft-secondary me-1",
                                        title: "Archivar Comentario",
                                        icon: "fa fa-archive",
                                        onClick: () => onArchiveClicked(data.id),
                                    })
                                );
                            }

                            // Eliminar
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-danger",
                                    title: "Eliminar definitivamente",
                                    icon: "fa fa-trash",
                                    onClick: () => onDeleteClicked(data.id),
                                })
                            );
                        },
                    },
                ]}
            />

            {/* Modal de Detalle de Comentario */}
            <Modal
                modalRef={modalRef}
                title="Detalle del Comentario"
                size="lg"
                hideFooter={true}
            >
                {dataLoaded && (
                    <div className="p-2">
                        {/* Cabecera del Producto */}
                        <div className="p-3 bg-light rounded-3 d-flex align-items-center gap-3 mb-4">
                            {dataLoaded.item?.image && (
                                <img
                                    src={
                                        dataLoaded.item.image.startsWith("http") || dataLoaded.item.image.startsWith("/")
                                            ? dataLoaded.item.image
                                            : `/storage/images/item/${dataLoaded.item.image}`
                                    }
                                    alt={dataLoaded.item.name}
                                    className="rounded border bg-white"
                                    style={{ width: "64px", height: "64px", objectFit: "contain" }}
                                />
                            )}
                            <div className="flex-grow-1">
                                <span className="badge bg-secondary mb-1">Producto</span>
                                <h5 className="mb-0 fw-bold text-dark">{dataLoaded.item?.name}</h5>
                                {dataLoaded.item?.sku && (
                                    <small className="text-muted">SKU: {dataLoaded.item.sku}</small>
                                )}
                            </div>
                            <div>
                                <a
                                    href={`/product/${dataLoaded.item?.slug || dataLoaded.item?.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-sm btn-outline-dark"
                                >
                                    Ver en tienda <i className="fa fa-external-link-alt ms-1"></i>
                                </a>
                            </div>
                        </div>

                        {/* Información del Cliente */}
                        <div className="row g-3 mb-4">
                            <div className="col-md-6">
                                <div className="card h-100 border-0 bg-light p-3">
                                    <small className="text-muted fw-bold text-uppercase">Datos del Autor</small>
                                    <h6 className="mt-2 mb-1 fw-bold text-dark">
                                        <i className="fa fa-user me-1 text-primary"></i>
                                        {dataLoaded.name || "Anónimo"}
                                    </h6>
                                    <p className="mb-0 text-muted small">
                                        <i className="fa fa-envelope me-1"></i>
                                        {dataLoaded.email}
                                    </p>
                                    {dataLoaded.user_id && (
                                        <span className="badge bg-success-subtle text-success mt-2 align-self-start">
                                            <i className="fa fa-check-circle me-1"></i> Usuario Registrado
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="col-md-6">
                                <div className="card h-100 border-0 bg-light p-3">
                                    <small className="text-muted fw-bold text-uppercase">Calificación y Estado</small>
                                    <div className="d-flex align-items-center gap-2 mt-2">
                                        <span style={{ color: "#F59E0B", fontSize: "18px" }}>
                                            {"★".repeat(dataLoaded.rating || 5)}{" "}
                                            {"☆".repeat(5 - (dataLoaded.rating || 5))}
                                        </span>
                                        <span className="fw-bold fs-6">({dataLoaded.rating} de 5)</span>
                                    </div>
                                    <div className="mt-2 d-flex gap-2 align-items-center">
                                        {dataLoaded.status ? (
                                            <span className="badge bg-success text-white px-2 py-1">
                                                <i className="fa fa-check me-1"></i> Aprobado (Visible en tienda)
                                            </span>
                                        ) : (
                                            <span className="badge bg-danger text-white px-2 py-1">
                                                <i className="fa fa-times me-1"></i> Denegado (No visible)
                                            </span>
                                        )}

                                        {dataLoaded.archived && (
                                            <span className="badge bg-warning text-dark px-2 py-1">
                                                <i className="fa fa-archive me-1"></i> Archivado
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Contenido de la Reseña */}
                        <div className="card border p-3 mb-4">
                            <small className="text-muted fw-bold text-uppercase mb-2">Opinión del Cliente</small>
                            {dataLoaded.title && (
                                <h5 className="fw-bold text-dark mb-2">"{dataLoaded.title}"</h5>
                            )}
                            <p className="text-secondary leading-relaxed mb-3" style={{ fontSize: "15px", whiteSpace: "pre-line" }}>
                                {dataLoaded.comment}
                            </p>

                            <div className="d-flex align-items-center justify-content-between pt-2 border-top text-muted small">
                                <div>
                                    <i className="fa fa-thumbs-up me-1"></i>
                                    {dataLoaded.recommends ? (
                                        <span className="text-success fw-semibold">Recomienda este producto</span>
                                    ) : (
                                        <span className="text-secondary">No recomienda este producto</span>
                                    )}
                                </div>
                                <div>
                                    <i className="fa fa-clock me-1"></i>
                                    {dataLoaded.created_at
                                        ? new Date(dataLoaded.created_at).toLocaleString("es-PE")
                                        : ""}
                                </div>
                            </div>
                        </div>

                        {/* Botones de Acción dentro del Modal */}
                        <div className="d-flex items-center justify-content-between gap-2 pt-2 border-top">
                            <div className="d-flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(dataLoaded)}
                                    className={`btn btn-sm ${
                                        dataLoaded.status ? "btn-outline-danger" : "btn-success"
                                    }`}
                                >
                                    <i className={`fa ${dataLoaded.status ? "fa-eye-slash" : "fa-check"} me-1`}></i>
                                    {dataLoaded.status ? "Denegar (Ocultar)" : "Aprobar y Publicar"}
                                </button>

                                {dataLoaded.archived ? (
                                    <button
                                        type="button"
                                        onClick={() => onRestoreClicked(dataLoaded.id)}
                                        className="btn btn-sm btn-outline-warning"
                                    >
                                        <i className="fa fa-undo me-1"></i> Restaurar
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onArchiveClicked(dataLoaded.id)}
                                        className="btn btn-sm btn-outline-secondary"
                                    >
                                        <i className="fa fa-archive me-1"></i> Archivar
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => $(modalRef.current).modal("hide")}
                                className="btn btn-sm btn-secondary"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
};

CreateReactScript((el, properties) => {
    createRoot(el).render(
        <BaseAdminto {...properties} title="Comentarios">
            <Comments {...properties} />
        </BaseAdminto>
    );
});

export default Comments;
