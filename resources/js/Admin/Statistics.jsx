import BaseAdminto from '@Adminto/Base';
import SwitchFormGroup from '@Adminto/form/SwitchFormGroup';
import TextareaFormGroup from '@Adminto/form/TextareaFormGroup';
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Swal from 'sweetalert2';
import StatisticsRest from '../Actions/Admin/StatisticsRest';
import Modal from '../Components/Adminto/Modal';
import DxButton from '../Components/dx/DxButton';
import InputFormGroup from '../Components/Adminto/form/InputFormGroup';
import Table from '../Components/Adminto/Table';
import CreateReactScript from '../Utils/CreateReactScript';
import ReactAppend from '../Utils/ReactAppend';
import ImageFormGroup from '../Components/Adminto/form/ImageFormGroup';
import Fillable from '../Utils/Fillable';

const statisticsRest = new StatisticsRest();

const Statistics = () => {
  const gridRef = useRef();
  const modalRef = useRef();

  // Form elements ref
  const idRef = useRef();
  const valueRef = useRef();
  const nameRef = useRef();
  const descriptionRef = useRef();
  const typeRef = useRef();
  const symbolRef = useRef();

  const [isEditing, setIsEditing] = useState(false);

  const onModalOpen = (data) => {
    setIsEditing(!!data?.id);

    if (symbolRef.current && symbolRef.resetDeleteFlag) {
      symbolRef.resetDeleteFlag();
    }

    if (idRef.current) idRef.current.value = data?.id ?? '';
    if (valueRef.current) valueRef.current.value = data?.value ?? '';
    if (nameRef.current) nameRef.current.value = data?.name ?? '';
    if (descriptionRef.current) descriptionRef.current.value = data?.description ?? '';
    if (typeRef.current) typeRef.current.value = data?.type ?? 'counter';

    if (symbolRef.current && symbolRef.image) {
      symbolRef.current.value = null;
      symbolRef.image.src = data?.symbol ? `/storage/images/statistic/${data.symbol}` : '';
    }

    $(modalRef.current).modal('show');
  };

  const onModalSubmit = async (e) => {
    e.preventDefault();

    const request = {
      id: idRef.current?.value || undefined,
      value: valueRef.current?.value || '',
      name: nameRef.current?.value || '',
      description: descriptionRef.current?.value || '',
      type: typeRef.current?.value || 'counter',
    };

    const formData = new FormData();
    for (const key in request) {
      if (request[key] !== undefined) {
        formData.append(key, request[key]);
      }
    }

    if (symbolRef.current && symbolRef.current.files && symbolRef.current.files[0]) {
      formData.append('symbol', symbolRef.current.files[0]);
    }
    if (symbolRef.getDeleteFlag && symbolRef.getDeleteFlag()) {
      formData.append('symbol_delete', 'DELETE');
    }

    const result = await statisticsRest.save(formData);
    if (!result) return;

    if (symbolRef.current && symbolRef.resetDeleteFlag) {
      symbolRef.resetDeleteFlag();
    }

    $(gridRef.current).dxDataGrid('instance').refresh();
    $(modalRef.current).modal('hide');
  };

  const onStatusChange = async ({ id, status }) => {
    const result = await statisticsRest.status({ id, status });
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
  };

  const onVisibleChange = async ({ id, value }) => {
    const result = await statisticsRest.boolean({ id, field: 'visible', value });
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
  };

  const onDeleteClicked = async (id) => {
    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar estadística',
      text: '¿Estás seguro de eliminar este registro?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!isConfirmed) return;
    const result = await statisticsRest.delete(id);
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
  };

  const onReorder = async (e) => {
    const newOrderIndex = e.toIndex;
    try {
      const result = await statisticsRest.reorder(e.itemData.id, newOrderIndex);
      if (result) {
        await e.component.refresh();
      }
    } catch (error) {
      console.error('Error reordering statistic:', error);
    }
  };

  return (
    <>
      <Table
        gridRef={gridRef}
        title="Estadísticas y Cifras"
        rest={statisticsRest}
        toolBar={(container) => {
          container.unshift({
            widget: 'dxButton',
            location: 'after',
            options: {
              icon: 'refresh',
              hint: 'Refrescar tabla',
              onClick: () => $(gridRef.current).dxDataGrid('instance').refresh()
            }
          });
          container.unshift({
            widget: 'dxButton',
            location: 'after',
            options: {
              icon: 'plus',
              text: 'Nueva Estadística',
              hint: 'Agregar nueva estadística',
              onClick: () => onModalOpen()
            }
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
            dataField: 'id',
            caption: 'ID',
            visible: false
          },
          {
            dataField: 'order_index',
            caption: 'Orden',
            visible: false,
            sortOrder: 'asc',
            sortIndex: 0
          },
          {
            dataField: 'value',
            caption: 'Cifra / Número',
            width: 140,
            cellTemplate: (container, { data }) => {
              ReactAppend(
                container,
                <span className="badge bg-soft-primary text-primary fs-14 fw-bold px-2 py-1">
                  {data.value || '-'}
                </span>
              );
            }
          },
          {
            dataField: 'name',
            caption: 'Título / Etiqueta',
            width: 220
          },
          {
            dataField: 'description',
            caption: 'Descripción / Subtexto'
          },
          {
            dataField: 'type',
            caption: 'Tipo / Ubicación',
            width: 130,
            cellTemplate: (container, { data }) => {
              const types = {
                counter: { label: 'Cifra Inferior', badge: 'bg-soft-info text-info' },
                card_gold: { label: 'Tarjeta Dorada', badge: 'bg-soft-warning text-warning' },
                card_dark: { label: 'Tarjeta Oscura', badge: 'bg-soft-dark text-dark' }
              };
              const current = types[data.type] || { label: data.type || 'General', badge: 'bg-soft-secondary text-secondary' };
              ReactAppend(
                container,
                <span className={`badge ${current.badge}`}>
                  {current.label}
                </span>
              );
            }
          },
          {
            dataField: 'visible',
            caption: 'Visible',
            width: 90,
            dataType: 'boolean',
            cellTemplate: (container, { data }) => {
              $(container).empty();
              ReactAppend(
                container,
                <SwitchFormGroup
                  checked={data.visible == 1}
                  onChange={() =>
                    onVisibleChange({
                      id: data.id,
                      value: !data.visible
                    })
                  }
                />
              );
            }
          },
          {
            dataField: 'status',
            caption: 'Estado',
            width: 90,
            dataType: 'boolean',
            cellTemplate: (container, { data }) => {
              $(container).empty();
              ReactAppend(
                container,
                <SwitchFormGroup
                  checked={data.status == 1}
                  onChange={() =>
                    onStatusChange({
                      id: data.id,
                      status: !data.status
                    })
                  }
                />
              );
            }
          },
          {
            caption: 'Acciones',
            width: 120,
            cellTemplate: (container, { data }) => {
              container.append(
                DxButton({
                  className: 'btn btn-xs btn-soft-primary me-1',
                  title: 'Editar',
                  icon: 'fa fa-pen',
                  onClick: () => onModalOpen(data)
                })
              );
              container.append(
                DxButton({
                  className: 'btn btn-xs btn-soft-danger',
                  title: 'Eliminar',
                  icon: 'fa fa-trash',
                  onClick: () => onDeleteClicked(data.id)
                })
              );
            },
            allowFiltering: false,
            allowExporting: false
          }
        ]}
      />

      <Modal
        modalRef={modalRef}
        title={isEditing ? 'Editar Estadística' : 'Agregar Estadística'}
        onSubmit={onModalSubmit}
        size="lg"
      >
        <input ref={idRef} type="hidden" />

        <div className="row">
          <div className="col-md-6">
            <InputFormGroup
              eRef={valueRef}
              label="Cifra / Valor Estadístico"
              placeholder="Ej: 8, +5, +120, 50m, 25+, 10"
              required
            />
          </div>

          <div className="col-md-6">
            <div className="form-group mb-3">
              <label className="form-label">Tipo / Ubicación</label>
              <select ref={typeRef} className="form-select" defaultValue="counter">
                <option value="counter">Cifra Inferior (Fila de 4 números)</option>
                <option value="card_gold">Tarjeta Bento Superior (Dorada / Gradiente)</option>
                <option value="card_dark">Tarjeta Bento Inferior (Fondo Oscuro)</option>
                <option value="general">General / Otro</option>
              </select>
            </div>
          </div>

          <div className="col-md-12">
            <InputFormGroup
              eRef={nameRef}
              label="Título / Etiqueta"
              placeholder="Ej: Lorem ipsum dolor sit, Clientes satisfechos, Años de experiencia"
            />
          </div>

          <div className="col-md-12">
            <TextareaFormGroup
              eRef={descriptionRef}
              label="Descripción o Subtexto"
              placeholder="Detalle o texto explicativo de la cifra..."
              rows={3}
            />
          </div>

          <div className="col-md-12">
            <ImageFormGroup
              eRef={symbolRef}
              label="Icono / Imagen Opcional"
            />
          </div>
        </div>
      </Modal>
    </>
  );
};

CreateReactScript((el, properties) => {
  createRoot(el).render(
    <BaseAdminto {...properties} title="Estadísticas">
      <Statistics {...properties} />
    </BaseAdminto>
  );
});

export default Statistics;

