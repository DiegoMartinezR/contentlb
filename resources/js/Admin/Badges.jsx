import BaseAdminto from '@Adminto/Base';
import SwitchFormGroup from '@Adminto/form/SwitchFormGroup';
import React, { useRef, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import Swal from 'sweetalert2';
import BadgesRest from '../Actions/Admin/BadgesRest';
import InputFormGroup from '../Components/Adminto/form/InputFormGroup';
import Modal from '../Components/Adminto/Modal';
import Table from '../Components/Adminto/Table';
import CreateReactScript from '../Utils/CreateReactScript';
import ReactAppend from '../Utils/ReactAppend';

const badgesRest = new BadgesRest();

const Badges = () => {
  const gridRef = useRef();
  const modalRef = useRef();

  const idRef = useRef();
  const nameRef = useRef();
  const backgroundColorRef = useRef();
  const textColorRef = useRef();

  const [isEditing, setIsEditing] = useState(false);
  const [previewText, setPreviewText] = useState('Nuevo badge');
  const [previewBg, setPreviewBg] = useState('#FCE7F3');
  const [previewColor, setPreviewColor] = useState('#E11D48');

  const PRESET_COLORS = [
    { label: 'Rosa pastel (Últimas unidades)', bg: '#FCE7F3', text: '#E11D48' },
    { label: 'Azul pastel (Nuevo producto)', bg: '#DBEAFE', text: '#2563EB' },
    { label: 'Verde pastel (Oferta)', bg: '#DCFCE7', text: '#16A34A' },
    { label: 'Amarillo suave (Destacado)', bg: '#FEF9C3', text: '#CA8A04' },
    { label: 'Púrpura (Exclusivo)', bg: '#F3E8FF', text: '#9333EA' },
    { label: 'Negro elegante', bg: '#18181B', text: '#FFFFFF' },
  ];

  const onModalOpen = (data = null) => {
    setIsEditing(!!data?.id);

    const id = data?.id ?? '';
    const name = data?.name ?? '';
    const bg = data?.background_color ?? '#FCE7F3';
    const color = data?.text_color ?? '#E11D48';

    idRef.current.value = id;
    nameRef.current.value = name;
    backgroundColorRef.current.value = bg;
    textColorRef.current.value = color;

    setPreviewText(name || 'Nuevo badge');
    setPreviewBg(bg);
    setPreviewColor(color);

    $(modalRef.current).modal('show');
  };

  const applyPreset = (preset) => {
    backgroundColorRef.current.value = preset.bg;
    textColorRef.current.value = preset.text;
    setPreviewBg(preset.bg);
    setPreviewColor(preset.text);
  };

  const onModalSubmit = async (e) => {
    e.preventDefault();

    const name = nameRef.current.value.trim();
    if (!name) {
      Swal.fire({
        title: 'Error',
        text: 'El texto del badge es obligatorio',
        icon: 'warning'
      });
      return;
    }

    const payload = {
      id: idRef.current.value || undefined,
      name: name,
      background_color: backgroundColorRef.current.value,
      text_color: textColorRef.current.value,
    };

    const result = await badgesRest.save(payload);
    if (!result) return;

    $(gridRef.current).dxDataGrid('instance').refresh();
    $(modalRef.current).modal('hide');
  };

  const onVisibleChange = async ({ id, value }) => {
    const result = await badgesRest.boolean({ id, field: 'visible', value });
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
  };

  const onDeleteClicked = async (id) => {
    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar badge',
      text: '¿Estás seguro de eliminar este badge? Los productos asociados perderán esta etiqueta.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!isConfirmed) return;
    const result = await badgesRest.delete(id);
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
  };

  const onReorder = async (e) => {
    try {
      const result = await badgesRest.reorder(e.itemData.id, e.toIndex);
      if (result) {
        await e.component.refresh();
      }
    } catch (error) {
      console.error('Error reordering badge:', error);
    }
  };

  return (
    <>
      <Table
        gridRef={gridRef}
        title="Gestión de Badges / Insignias de Productos"
        rest={badgesRest}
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
              text: 'Nuevo Badge',
              hint: 'Crear nuevo badge',
              onClick: () => onModalOpen()
            }
          });
        }}
        rowDragging={{
          allowReordering: true,
          onReorder: onReorder,
          dropFeedbackMode: 'push'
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
            dataField: 'preview',
            caption: 'Vista Previa',
            width: 220,
            allowSorting: false,
            allowFiltering: false,
            cellTemplate: (container, { data }) => {
              $(container).empty();
              const badgeNode = (
                <div className="d-flex align-items-center">
                  <span
                    style={{
                      backgroundColor: data.background_color || '#FCE7F3',
                      color: data.text_color || '#E11D48',
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '-0.01em',
                      display: 'inline-block',
                      fontFamily: "'Epilogue', sans-serif"
                    }}
                  >
                    {data.name}
                  </span>
                </div>
              );
              ReactAppend(container, badgeNode);
            }
          },
          {
            dataField: 'name',
            caption: 'Texto de la Insignia',
            width: '30%',
          },
          {
            dataField: 'background_color',
            caption: 'Color de Fondo',
            width: 150,
            cellTemplate: (container, { data }) => {
              $(container).empty();
              const colorNode = (
                <div className="d-flex align-items-center gap-2">
                  <span
                    style={{
                      display: 'inline-block',
                      width: '18px',
                      height: '18px',
                      borderRadius: '4px',
                      border: '1px solid rgba(0,0,0,0.15)',
                      backgroundColor: data.background_color || '#ffffff'
                    }}
                  />
                  <code style={{ fontSize: '11px' }}>{data.background_color}</code>
                </div>
              );
              ReactAppend(container, colorNode);
            }
          },
          {
            dataField: 'text_color',
            caption: 'Color de Texto',
            width: 150,
            cellTemplate: (container, { data }) => {
              $(container).empty();
              const colorNode = (
                <div className="d-flex align-items-center gap-2">
                  <span
                    style={{
                      display: 'inline-block',
                      width: '18px',
                      height: '18px',
                      borderRadius: '4px',
                      border: '1px solid rgba(0,0,0,0.15)',
                      backgroundColor: data.text_color || '#000000'
                    }}
                  />
                  <code style={{ fontSize: '11px' }}>{data.text_color}</code>
                </div>
              );
              ReactAppend(container, colorNode);
            }
          },
          {
            dataField: 'visible',
            caption: 'Visible',
            dataType: 'boolean',
            width: 100,
            cellTemplate: (container, { data }) => {
              $(container).empty();
              ReactAppend(
                container,
                <SwitchFormGroup
                  checked={data.visible}
                  onChange={() => onVisibleChange({ id: data.id, value: !data.visible })}
                />
              );
            }
          },
          {
            caption: 'Acciones',
            width: 120,
            cellTemplate: (container, { data }) => {
              $(container).empty();
              ReactAppend(
                container,
                <div className="d-flex gap-1">
                  <button
                    type="button"
                    className="btn btn-xs btn-primary"
                    title="Editar"
                    onClick={() => onModalOpen(data)}
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-danger"
                    title="Eliminar"
                    onClick={() => onDeleteClicked(data.id)}
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              );
            }
          }
        ]}
      />

      <Modal
        modalRef={modalRef}
        title={isEditing ? 'Editar Badge / Insignia' : 'Crear Nuevo Badge'}
        onSubmit={onModalSubmit}
        size="md"
      >
        <div className="row g-3">
          <input ref={idRef} type="hidden" />

          {/* Live Preview Box */}
          <div className="col-12">
            <div className="p-3 rounded border bg-light text-center">
              <label className="form-label text-muted d-block small mb-2">
                Vista previa en vivo (como se verá en la tarjeta del producto)
              </label>
              <div className="d-flex justify-content-center py-2">
                <span
                  style={{
                    backgroundColor: previewBg,
                    color: previewColor,
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    fontFamily: "'Epilogue', sans-serif"
                  }}
                >
                  {previewText || 'Texto del Badge'}
                </span>
              </div>
            </div>
          </div>

          <div className="col-12">
            <label className="form-label fw-bold">Texto del Badge <span className="text-danger">*</span></label>
            <input
              ref={nameRef}
              type="text"
              className="form-control"
              placeholder="Ej: Últimas unidades, Nuevo producto, Oferta especial"
              required
              onChange={(e) => setPreviewText(e.target.value)}
            />
          </div>

          {/* Presets */}
          <div className="col-12">
            <label className="form-label small text-muted">Estilos predefinidos recomendados:</label>
            <div className="d-flex flex-wrap gap-2">
              {PRESET_COLORS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1.5"
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                  onClick={() => applyPreset(preset)}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: preset.bg,
                      border: `1px solid ${preset.text}`
                    }}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="col-md-6">
            <label className="form-label fw-semibold">Color de Fondo</label>
            <div className="input-group">
              <input
                ref={backgroundColorRef}
                type="color"
                className="form-control form-control-color"
                defaultValue="#FCE7F3"
                onChange={(e) => setPreviewBg(e.target.value)}
                style={{ width: '50px', cursor: 'pointer' }}
              />
              <input
                type="text"
                className="form-control"
                value={previewBg}
                onChange={(e) => {
                  setPreviewBg(e.target.value);
                  backgroundColorRef.current.value = e.target.value;
                }}
              />
            </div>
          </div>

          <div className="col-md-6">
            <label className="form-label fw-semibold">Color de Texto</label>
            <div className="input-group">
              <input
                ref={textColorRef}
                type="color"
                className="form-control form-control-color"
                defaultValue="#E11D48"
                onChange={(e) => setPreviewColor(e.target.value)}
                style={{ width: '50px', cursor: 'pointer' }}
              />
              <input
                type="text"
                className="form-control"
                value={previewColor}
                onChange={(e) => {
                  setPreviewColor(e.target.value);
                  textColorRef.current.value = e.target.value;
                }}
              />
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};

CreateReactScript((el, properties) => {
  createRoot(el).render(
    <BaseAdminto {...properties} title="Badges / Insignias de Productos">
      <Badges {...properties} />
    </BaseAdminto>
  );
});

export default Badges;
