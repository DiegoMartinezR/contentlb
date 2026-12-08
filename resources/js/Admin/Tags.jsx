import BaseAdminto from '@Adminto/Base';
import SwitchFormGroup from '@Adminto/form/SwitchFormGroup';
import TextareaFormGroup from '@Adminto/form/TextareaFormGroup';
import ImageFormGroup from '@Adminto/form/ImageFormGroup';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Swal from 'sweetalert2';
import TagsRest from '../Actions/Admin/TagsRets';
import InputFormGroup from '../Components/Adminto/form/InputFormGroup';
import Modal from '../Components/Adminto/Modal';
import Table from '../Components/Adminto/Table';
import DxButton from '../Components/dx/DxButton';
import CreateReactScript from '../Utils/CreateReactScript';
import ReactAppend from '../Utils/ReactAppend';
import Global from '../Utils/Global';
import Fillable from '../Utils/Fillable';

const tagsRest = new TagsRest()

const formatDateTimeForInput = (dateValue) => {
  if (!dateValue) return '';
  if (typeof dateValue === 'string') {
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(dateValue) && !dateValue.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(dateValue)) {
      return dateValue.replace(' ', 'T').slice(0, 16);
    }
  }
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatDateTimeDisplay = (dateValue) => {
  if (!dateValue) return '';
  const val = typeof dateValue === 'string' && dateValue.includes(' ') && !dateValue.includes('T') ? dateValue.replace(' ', 'T') : dateValue;
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(dateValue);
  return d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
};

const Tags = () => {

  const gridRef = useRef()
  const modalRef = useRef()

  // Form elements ref
  const idRef = useRef()
  const nameRef = useRef()
  const descriptionRef = useRef()
  const backgroundColorRef = useRef()
  const textColorRef = useRef()
  const iconRef = useRef()
  const imageRef = useRef()
  const startDateRef = useRef()
  const endDateRef = useRef()
  const menuRef = useRef()

  const [isEditing, setIsEditing] = useState(false)
  const [editingTagId, setEditingTagId] = useState('')
  const [currentEndDate, setCurrentEndDate] = useState('')
  const [selectedProducts, setSelectedProducts] = useState([])
  const [totalLinkedCount, setTotalLinkedCount] = useState(0)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [detachingProducts, setDetachingProducts] = useState(false)

  // Buscador de productos dentro del modal
  const [productSearch, setProductSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchingProducts, setSearchingProducts] = useState(false)
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)
  const searchBoxRef = useRef(null)
  const searchTimerRef = useRef(null)

  // Cerrar dropdown de búsqueda al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowSearchDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchProductsSearch = async (term = '') => {
    setSearchingProducts(true)
    try {
      const response = await fetch('/api/admin/tags/search-items', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        },
        body: JSON.stringify({ q: term })
      })
      const json = await response.json()
      setSearchResults(Array.isArray(json?.data) ? json.data : [])
    } catch (error) {
      console.error('Error buscando productos:', error)
      setSearchResults([])
    } finally {
      setSearchingProducts(false)
    }
  }

  const handleProductSearchChange = (value) => {
    setProductSearch(value)
    setShowSearchDropdown(true)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      fetchProductsSearch(value)
    }, 250)
  }

  const fetchTagLinkedProducts = async (tagId) => {
    if (!tagId) {
      setSelectedProducts([])
      setTotalLinkedCount(0)
      return
    }
    setLoadingProducts(true)
    try {
      const response = await fetch(`/api/admin/tags/${encodeURIComponent(tagId)}/items`, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' }
      })
      const json = await response.json()
      setSelectedProducts(Array.isArray(json?.data) ? json.data : [])
      setTotalLinkedCount(Number(json?.total_linked_count || 0))
    } catch (error) {
      console.error('Error cargando productos del tag:', error)
      setSelectedProducts([])
      setTotalLinkedCount(0)
    } finally {
      setLoadingProducts(false)
    }
  }

  const handleAddProduct = (prod) => {
    if (!prod?.id) return
    setSelectedProducts((prev) => {
      // Evitar duplicados exactos
      if (prev.some((p) => String(p.id) === String(prod.id))) {
        return prev
      }
      // Si se agrega un master, reemplazar variaciones individuales del mismo agrupador (ya quedarán incluidas bajo el master)
      if (prod.is_master && prod.agrupador) {
        const filtered = prev.filter(
          (p) => !(!p.is_master && p.agrupador && p.agrupador === prod.agrupador)
        )
        return [prod, ...filtered]
      }
      // Si es variación pero su master ya está seleccionado, no duplicar
      if (!prod.is_master && prod.agrupador && prev.some((p) => p.is_master && p.agrupador === prod.agrupador)) {
        return prev
      }
      return [prod, ...prev]
    })
  }

  const handleRemoveProduct = (prodId) => {
    setSelectedProducts((prev) => prev.filter((p) => String(p.id) !== String(prodId)))
  }

  const handleDetachCampaignProducts = async (targetTagId = null, targetTagName = null) => {
    const tagId = targetTagId || editingTagId || idRef.current?.value
    if (!tagId) {
      setSelectedProducts([])
      setTotalLinkedCount(0)
      return
    }

    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar productos asociados a campaña',
      text: `¿Deseas quitar esta etiqueta${targetTagName ? ` ("${targetTagName}")` : ''} de todos los productos y variaciones asociados? Esta acción desvinculará la etiqueta de los productos.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar productos asociados',
      cancelButtonText: 'Cancelar',
      reverseButtons: true
    })
    if (!isConfirmed) return

    setDetachingProducts(true)
    try {
      const response = await fetch(`/api/admin/tags/${encodeURIComponent(tagId)}/items`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: {
          'Accept': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      })
      const json = await response.json()
      if (!response.ok || !json?.success) {
        throw new Error(json?.message || 'No se pudieron desasociar los productos')
      }

      if (!targetTagId || String(targetTagId) === String(editingTagId)) {
        setSelectedProducts([])
        setTotalLinkedCount(0)
      }

      $(gridRef.current).dxDataGrid('instance').refresh()

      await Swal.fire({
        title: '¡Productos desasociados!',
        text: json.message || 'Se quitaron las etiquetas de todos los productos de la campaña.',
        icon: 'success',
        confirmButtonText: 'Aceptar'
      })
    } catch (error) {
      Swal.fire({
        title: 'Error',
        text: error.message || 'Ocurrió un error al desasociar los productos',
        icon: 'error'
      })
    } finally {
      setDetachingProducts(false)
    }
  }

  const onModalOpen = (data) => {
    if (data?.id) {
      setIsEditing(true)
      setEditingTagId(String(data.id))
    } else {
      setIsEditing(false)
      setEditingTagId('')
    }

    idRef.current.value = data?.id ?? ''
    nameRef.current.value = data?.name ?? ''
    descriptionRef.current.value = data?.description ?? ''
    backgroundColorRef.current.value = data?.background_color ?? Global.APP_COLOR_PRIMARY
    textColorRef.current.value = data?.text_color ?? '#ffffff'

    // Fechas promocionales
    const formattedStart = formatDateTimeForInput(data?.start_date)
    const formattedEnd = formatDateTimeForInput(data?.end_date)
    startDateRef.current.value = formattedStart
    endDateRef.current.value = formattedEnd
    setCurrentEndDate(formattedEnd)

    // Reiniciar buscador y cargar productos asociados
    setProductSearch('')
    setSearchResults([])
    setShowSearchDropdown(false)
    if (data?.id) {
      fetchTagLinkedProducts(data.id)
    } else {
      setSelectedProducts([])
      setTotalLinkedCount(0)
    }

    if (menuRef.current) {
      menuRef.current.checked = data ? (data.menu == 1 || data.menu === true) : false;
      $(menuRef.current).next('.switchery').remove();
      new Switchery(menuRef.current, { size: 'small', color: '#64b0f2' });
    }

    // Para el icono (imagen pequeña que va al lado del texto)
    iconRef.image.src = data?.icon ? `/storage/images/tag/${data.icon}` : '';
    imageRef.image.src = data?.image ? `/storage/images/tag/${data.image}` : '';

    $(modalRef.current).modal('show')
  }

  const onModalSubmit = async (e) => {
    e.preventDefault()

    // Validación de fechas
    const startDate = startDateRef.current.value
    const endDate = endDateRef.current.value

    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      await Swal.fire({
        title: 'Error de Validación',
        text: 'La fecha de inicio debe ser anterior a la fecha de fin',
        icon: 'error'
      })
      return
    }

    const formData = new FormData()
    formData.append('id', idRef.current.value || '')
    formData.append('name', nameRef.current.value)
    formData.append('description', descriptionRef.current.value)
    formData.append('background_color', backgroundColorRef.current.value)
    formData.append('text_color', textColorRef.current.value)
    formData.append('menu', menuRef.current?.checked ? 1 : 0)
    formData.append('tag_type', 'item') // Identificador para tags de items

    // Fechas promocionales
    formData.append('start_date', startDateRef.current.value || '')
    formData.append('end_date', endDateRef.current.value || '')

    // Sincronización de productos asociados (masters expanden automáticamente a sus variaciones en backend)
    formData.append('sync_items', '1')
    formData.append('item_ids', JSON.stringify(selectedProducts.map((p) => p.id)))

    // Agregar icono (imagen pequeña) si se seleccionó una nueva
    if (iconRef.current.files && iconRef.current.files[0]) {
      formData.append('icon', iconRef.current.files[0])
    }

    // Agregar imagen principal si se seleccionó una nueva
    if (imageRef.current.files && imageRef.current.files[0]) {
      formData.append('image', imageRef.current.files[0])
    }


    // Check for image deletion flag
    if (iconRef.getDeleteFlag && iconRef.getDeleteFlag()) {
      formData.append('icon_delete', 'DELETE');
    }

    if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
      formData.append('image_delete', 'DELETE');
    }
    const result = await tagsRest.save(formData)
    if (!result) return

    // Reset delete flag after successful save
    if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();
    if (iconRef.resetDeleteFlag) iconRef.resetDeleteFlag();

    $(gridRef.current).dxDataGrid('instance').refresh()
    $(modalRef.current).modal('hide')
  }

  const onVisibleChange = async ({ id, value }) => {
    const result = await tagsRest.boolean({ id, field: 'visible', value })
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }

  const onMenuChange = async ({ id, value }) => {
    const result = await tagsRest.boolean({ id, field: 'menu', value })
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }


  const onDeleteClicked = async (id) => {
    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar registro',
      text: '¿Estas seguro de eliminar este registro?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar'
    })
    if (!isConfirmed) return
    const result = await tagsRest.delete(id)
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }

  // Función para manejar el reordering remoto
  const onReorder = async (e) => {
    // e.toIndex es la nueva posición donde se quiere insertar el elemento
    const newOrderIndex = e.toIndex;

    try {
      const result = await tagsRest.reorder(e.itemData.id, newOrderIndex);
      if (result) {
        await e.component.refresh();
      }
    } catch (error) {
      console.error('Error reordering tag:', error);
    }
  };

  return (<>
    <Table gridRef={gridRef} title='Tags de Productos' rest={tagsRest}
      toolBar={(container) => {
        container.unshift({
          widget: 'dxButton', location: 'after',
          options: {
            icon: 'refresh',
            hint: 'Refrescar tabla',
            onClick: () => $(gridRef.current).dxDataGrid('instance').refresh()
          }
        });
        container.unshift({
          widget: 'dxButton', location: 'after',
          options: {
            icon: 'clock',
            text: 'Actualizar Estados',
            hint: 'Actualizar estados promocionales',
            onClick: async () => {
              const { isConfirmed } = await Swal.fire({
                title: 'Actualizar Estados Promocionales',
                text: '¿Deseas actualizar el estado de todas las etiquetas promocionales basado en sus fechas?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sí, actualizar',
                cancelButtonText: 'Cancelar'
              })
              if (!isConfirmed) return

              try {
                Swal.fire({
                  title: 'Actualizando...',
                  text: 'Por favor espera mientras se actualizan los estados',
                  allowOutsideClick: false,
                  didOpen: () => Swal.showLoading()
                })

                const response = await fetch('/api/admin/tags/update-promotional-status', {
                  method: 'POST',
                  headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
                  }
                })

                const result = await response.json()

                if (result.success) {
                  await Swal.fire({
                    title: '¡Actualización completada!',
                    html: `
                      <div class="text-start">
                        <p><strong>📊 Estadísticas:</strong></p>
                        <ul class="list-unstyled">
                          <li>🔄 Permanentes: ${result.data.permanent || 0}</li>
                          <li>✅ Activos: ${result.data.active || 0}</li>
                          <li>❌ Expirados: ${result.data.expired || 0}</li>
                          <li>📝 Actualizados: ${result.data.updated || 0}</li>
                        </ul>
                      </div>
                    `,
                    icon: 'success'
                  })
                  $(gridRef.current).dxDataGrid('instance').refresh()
                } else {
                  throw new Error(result.message || 'Error al actualizar estados')
                }
              } catch (error) {
                Swal.fire({
                  title: 'Error',
                  text: error.message || 'No se pudieron actualizar los estados',
                  icon: 'error'
                })
              }
            }
          }
        });
        container.unshift({
          widget: 'dxButton', location: 'after',
          options: {
            icon: 'plus',
            text: 'Nuevo Tag de Producto',
            hint: 'Nuevo Tag de Producto',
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
        Fillable.has('tags', 'name') && {
          dataField: 'name',
          caption: 'Etiqueta',
          width: '25%',
        },
        Fillable.has('tags', 'description') && {
          dataField: 'description',
          caption: 'ToolTip',
          width: '20%',
        },
        Fillable.has('tags', 'promotional_status') && {
          dataField: 'promotional_status',
          caption: 'Estado Promocional',
          width: '15%',
          allowSorting: true,
          allowFiltering: true,
          cellTemplate: (container, { data }) => {
            $(container).empty()

            const now = new Date()
            let status = data.promotional_status

            if (data.start_date || data.end_date) {
              const parseDate = (dStr) => {
                if (!dStr) return null;
                const v = typeof dStr === 'string' && dStr.includes(' ') && !dStr.includes('T') ? dStr.replace(' ', 'T') : dStr;
                return new Date(v);
              };
              const sDate = parseDate(data.start_date);
              const eDate = parseDate(data.end_date);

              if (sDate && now < sDate) {
                status = 'scheduled';
              } else if (eDate && now > eDate) {
                status = 'expired';
              } else {
                status = 'active';
              }
            } else {
              status = 'permanent';
            }

            const statusConfig = {
              'permanent': {
                text: 'Permanente',
                class: 'success',
                icon: 'fas fa-infinity'
              },
              'scheduled': {
                text: 'Programado',
                class: 'warning text-dark',
                icon: 'fas fa-clock'
              },
              'active': {
                text: 'Activo',
                class: 'primary',
                icon: 'fas fa-play-circle'
              },
              'expired': {
                text: 'Expirado',
                class: 'danger',
                icon: 'fas fa-stop-circle'
              }
            }

            const config = statusConfig[status] || {
              text: 'Desconocido',
              class: 'secondary',
              icon: 'fas fa-question-circle'
            }

            const itemsCount = Number(data.items_count || 0)

            const content = (
              <div className="d-flex flex-column gap-1">
                <span className={`badge bg-${config.class} d-inline-flex align-items-center gap-1`} style={{ fontSize: '11px', width: 'fit-content' }}>
                  <i className={config.icon}></i>
                  {config.text}
                </span>
                <span className="text-muted" style={{ fontSize: '11px' }}>
                  <i className="fas fa-box-open me-1"></i>
                  {itemsCount} {itemsCount === 1 ? 'producto' : 'productos'}
                </span>
              </div>
            )
            ReactAppend(container, content)
          }
        },
        Fillable.has('tags', 'menu') &&
        {
          dataField: 'preview',
          caption: 'Vista Previa',
          width: '20%',
          allowSorting: false,
          allowFiltering: false,
          cellTemplate: (container, { data }) => {
            $(container).empty()
            const tagStyle = {
              backgroundColor: data.background_color || '#3b82f6',
              color: data.text_color || '#ffffff',
              padding: '4px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              maxWidth: '150px'
            }

            const content = (
              <div>
                <span style={tagStyle}>
                  {data.icon && <img src={`/storage/images/tag/${data.icon}`} style={{ width: '16px', height: '16px', borderRadius: '2px' }} alt="icon" onError={(e) =>
                  (e.target.src =
                    "/api/cover/thumbnail/null")
                  } />}
                  <span>{data.name}</span>
                </span>
                {/* Mostrar fechas si es promocional */}
                {Fillable.has('tags', 'start_date') && Fillable.has('tags', 'end_date') &&
                  (data.start_date || data.end_date) && (
                    <div style={{ fontSize: '10px', color: '#6c757d', marginTop: '2px' }}>
                      {data.start_date && (
                        <div>📅 Inicio: {formatDateTimeDisplay(data.start_date)}</div>
                      )}
                      {data.end_date && (
                        <div>🏁 Fin: {formatDateTimeDisplay(data.end_date)}</div>
                      )}
                    </div>
                  )}

              </div>
            )
            ReactAppend(container, content)
          }
        },

        Fillable.has('tags', 'image') && {
          dataField: 'image',
          caption: 'Imagen Principal',
          width: '15%',
          allowSorting: false,
          allowFiltering: false,
          cellTemplate: (container, { data }) => {
            $(container).empty()
            if (data.image) {
              const content = (
                <img
                  src={`/storage/images/tag/${data.image}`}
                  style={{
                    width: '40px',
                    height: '24px',
                    objectFit: 'cover',
                    borderRadius: '4px',
                    border: '1px solid #ddd'
                  }}
                  alt="imagen principal"
                />
              )
              ReactAppend(container, content)
            } else {
              container.text('Sin imagen')
            }
          }
        },
        Fillable.has('tags', 'menu') && {
          dataField: 'menu',
          caption: 'Menú',
          dataType: 'boolean',
          cellTemplate: (container, { data }) => {
            $(container).empty()
            ReactAppend(container, <SwitchFormGroup checked={data.menu == 1} onChange={() => onMenuChange({
              id: data.id,
              value: !data.menu
            })} />)
          }
        },
        Fillable.has('tags', 'visible') && {
          dataField: 'visible',
          caption: 'Visible',
          dataType: 'boolean',
          cellTemplate: (container, { data }) => {
            $(container).empty()
            ReactAppend(container, <SwitchFormGroup checked={data.visible == 1} onChange={() => onVisibleChange({
              id: data.id,
              value: !data.visible
            })} />)
          }
        },
        {
          caption: 'Acciones',
          cellTemplate: (container, { data }) => {
            container.css('text-overflow', 'unset')
            container.append(DxButton({
              className: 'btn btn-xs btn-soft-primary me-1',
              title: 'Editar',
              icon: 'fa fa-pen',
              onClick: () => onModalOpen(data)
            }))

            const endStr = data.end_date
              ? (typeof data.end_date === 'string' && data.end_date.includes(' ') && !data.end_date.includes('T')
                ? data.end_date.replace(' ', 'T')
                : data.end_date)
              : null
            const isExpiredRow = endStr ? new Date() > new Date(endStr) : false
            if (isExpiredRow && Number(data.items_count || 0) > 0) {
              container.append(DxButton({
                className: 'btn btn-xs btn-soft-warning me-1',
                title: 'Eliminar productos asociados a campaña',
                icon: 'fa fa-unlink',
                onClick: () => handleDetachCampaignProducts(data.id, data.name)
              }))
            }

            container.append(DxButton({
              className: 'btn btn-xs btn-soft-danger',
              title: 'Eliminar',
              icon: 'fa fa-trash',
              onClick: () => onDeleteClicked(data.id)
            }))
          },
          allowFiltering: false,
          allowExporting: false
        }
      ]} />
    <Modal modalRef={modalRef} title={isEditing ? 'Editar Tag de Producto' : 'Agregar Tag de Producto'} onSubmit={onModalSubmit} size='lg'>
      <div className='row' id='tags-container'>
        <input ref={idRef} type='hidden' />

        <div className='row'>
          <div className='col-md-8'>
            <InputFormGroup eRef={nameRef} label='Nombre del Tag' col='col-12' required hidden={!Fillable.has('tags', 'name')} />

            <InputFormGroup eRef={descriptionRef} label='ToolTip' col='col-12' hidden={!Fillable.has('tags', 'description')} />
          </div>
          <ImageFormGroup eRef={iconRef} name="icon" label='Icono' col='col-md-4' aspect='6/5' hidden={!Fillable.has('tags', 'icon')} />

        </div>
        {/* Sección de Fechas Promocionales */}
        {Fillable.has('tags', 'start_date') && Fillable.has('tags', 'end_date') && (
          <div className="col-12">
            <div className="alert alert-info mb-3">
              <h6 className="alert-heading mb-2">
                <i className="fas fa-calendar-alt me-2"></i>
                Configuración Promocional
              </h6>
              <div className="row small">
                <div className="col-md-6">
                  <p className="mb-1"><strong>🔄 Etiquetas Permanentes:</strong></p>
                  <p className="mb-2">Sin fechas → Siempre visibles</p>
                  <p className="mb-1"><strong>📅 Etiquetas Promocionales:</strong></p>
                  <p className="mb-0">Con fechas → Solo activas en el período especificado</p>
                </div>
                <div className="col-md-6">
                  <p className="mb-1"><strong>Ejemplos de uso:</strong></p>
                  <ul className="mb-0 small">
                    <li>Black Friday: 29/11/2024 - 02/12/2024</li>
                    <li>Cyber Monday: 02/12/2024 - 03/12/2024</li>
                    <li>Descuentos Navideños: 15/12/2024 - 25/12/2024</li>
                    <li>Ofertas de Año Nuevo: 26/12/2024 - 05/01/2025</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>)}

        <div className='col-md-6' hidden={!Fillable.has('tags', 'start_date')}>
          <div className="form-group mb-2">
            <label className="form-label">
              <i className="fas fa-play-circle text-success me-1"></i>
              Fecha y Hora de Inicio
            </label>
            <input
              ref={startDateRef}
              type="datetime-local"
              className="form-control"
              placeholder="Opcional: Fecha de inicio de la promoción"
            />
            <small className="text-muted">Opcional: Deja vacío para etiqueta permanente</small>
          </div>
        </div>

        <div className='col-md-6' hidden={!Fillable.has('tags', 'end_date')}>
          <div className="form-group mb-2">
            <label className="form-label">
              <i className="fas fa-stop-circle text-danger me-1"></i>
              Fecha y Hora de Fin
            </label>
            <input
              ref={endDateRef}
              type="datetime-local"
              onChange={(e) => setCurrentEndDate(e.target.value)}
              className="form-control"
              placeholder="Opcional: Fecha de fin de la promoción"
            />
            <small className="text-muted">Opcional: Deja vacío para etiqueta permanente</small>
          </div>
        </div>

        <div className="col-12 mt-2 mb-3">
          <div className="card border border-light shadow-none bg-light-subtle rounded-3 p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <h6 className="mb-1 text-primary">
                  <i className="fas fa-bars me-2"></i>
                  Mostrar en Menú del Header (Campaña)
                </h6>
                <p className="text-muted small mb-0">
                  Si está activo, aparecerá como un ítem de campaña al final del menú del header durante el rango de fechas programado.
                </p>
              </div>
              <div className="ms-3">
                <SwitchFormGroup eRef={menuRef} label="" />
              </div>
            </div>
          </div>
        </div>

        {/* Sección de Productos Asociados a la Etiqueta / Campaña */}
        {(() => {
          const isCampaignExpired = Boolean(
            currentEndDate &&
            !isNaN(new Date(currentEndDate).getTime()) &&
            new Date() > new Date(currentEndDate)
          )
          const hasAssociatedProducts = selectedProducts.length > 0 || totalLinkedCount > 0
          const selectedMasterAgrupadores = new Set(
            selectedProducts
              .filter((p) => p.is_master && p.agrupador)
              .map((p) => p.agrupador)
          )

          return (
            <div className="col-12 mb-3">
              <div className="card border shadow-none rounded-3 p-3">
                <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-2">
                  <div>
                    <h6 className="mb-1 fw-bold text-dark">
                      <i className="fas fa-box-open me-2 text-primary"></i>
                      Productos Asociados a la Campaña
                      <span className="badge bg-primary ms-2">
                        {selectedProducts.length} {selectedProducts.length === 1 ? 'seleccionado' : 'seleccionados'}
                      </span>
                    </h6>
                    <p className="text-muted small mb-0">
                      Si agregas un producto <strong>Master</strong>, la etiqueta se aplicará automáticamente al master y a todas sus variaciones. También puedes agregar productos individuales o variaciones específicas.
                    </p>
                  </div>
                </div>

                {/* Alerta y botón para desasociar productos cuando la campaña acabó (o si hay productos asociados) */}
                {isEditing && (
                  isCampaignExpired ? (
                    <div className="alert alert-info d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-2 px-3 my-2">
                      <div className="small">
                        <i className="fas fa-history text-info me-1"></i>
                        Esta campaña programada ya finalizó a su fecha y hora de fin. Los productos asociados se eliminan automáticamente de la campaña.
                      </div>
                      {hasAssociatedProducts && (
                        <button
                          type="button"
                          onClick={() => handleDetachCampaignProducts(editingTagId, nameRef.current?.value)}
                          disabled={detachingProducts}
                          className="btn btn-sm btn-danger fw-semibold text-nowrap"
                        >
                          {detachingProducts ? (
                            <>
                              <i className="fas fa-spinner fa-spin me-1"></i>
                              Eliminando...
                            </>
                          ) : (
                            <>
                              <i className="fas fa-unlink me-1"></i>
                              Limpiar productos
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : hasAssociatedProducts ? (
                    <div className="alert alert-warning d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-2 px-3 my-2">
                      <div className="small">
                        <i className="fas fa-boxes me-1"></i>
                        Hay {totalLinkedCount || selectedProducts.length} producto(s) asociados actualmente a esta campaña.
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDetachCampaignProducts(editingTagId, nameRef.current?.value)}
                        disabled={detachingProducts}
                        className="btn btn-sm btn-danger fw-semibold text-nowrap"
                      >
                        {detachingProducts ? (
                          <>
                            <i className="fas fa-spinner fa-spin me-1"></i>
                            Eliminando...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-unlink me-1"></i>
                            Eliminar productos asociados a campaña
                          </>
                        )}
                      </button>
                    </div>
                  ) : null
                )}

                {/* Buscador de productos (Masters y no Masters) */}
                <div className="position-relative mt-2 mb-3" ref={searchBoxRef}>
                  <label className="form-label small fw-semibold mb-1">
                    Buscar y agregar productos (Master o individuales)
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <i className={`fas ${searchingProducts ? 'fa-spinner fa-spin' : 'fa-search'} text-muted`}></i>
                    </span>
                    <input
                      type="text"
                      value={productSearch}
                      onFocus={() => {
                        setShowSearchDropdown(true)
                        if (searchResults.length === 0) {
                          fetchProductsSearch(productSearch)
                        }
                      }}
                      onChange={(e) => handleProductSearchChange(e.target.value)}
                      placeholder="Buscar por nombre, SKU o color..."
                      className="form-control"
                    />
                    {productSearch && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setProductSearch('')
                          fetchProductsSearch('')
                        }}
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                  </div>

                  {showSearchDropdown && (
                    <div
                      className="position-absolute start-0 end-0 bg-white border rounded-2 shadow-lg mt-1"
                      style={{ zIndex: 1060, maxHeight: '260px', overflowY: 'auto' }}
                    >
                      {searchingProducts ? (
                        <div className="p-3 text-center text-muted small">
                          <i className="fas fa-spinner fa-spin me-1"></i> Buscando productos...
                        </div>
                      ) : searchResults.length === 0 ? (
                        <div className="p-3 text-center text-muted small">
                          No se encontraron productos para "{productSearch}"
                        </div>
                      ) : (
                        searchResults.map((prod) => {
                          const isDirectlyAdded = selectedProducts.some(
                            (p) => String(p.id) === String(prod.id)
                          )
                          const isCoveredByMaster =
                            !prod.is_master &&
                            prod.agrupador &&
                            selectedMasterAgrupadores.has(prod.agrupador)
                          const isAlreadyIncluded = isDirectlyAdded || isCoveredByMaster
                          const imgSrc = prod.image
                            ? `/storage/images/item/${prod.image}`
                            : '/api/cover/thumbnail/null'

                          return (
                            <button
                              key={prod.id}
                              type="button"
                              disabled={isAlreadyIncluded}
                              onClick={() => handleAddProduct(prod)}
                              className={`w-100 text-start border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between gap-2 ${
                                isAlreadyIncluded
                                  ? 'bg-light text-muted'
                                  : 'bg-white'
                              }`}
                              style={{ cursor: isAlreadyIncluded ? 'default' : 'pointer' }}
                            >
                              <div className="d-flex align-items-center gap-2 overflow-hidden">
                                <img
                                  src={imgSrc}
                                  alt={prod.name}
                                  className="rounded border flex-shrink-0"
                                  style={{ width: '36px', height: '36px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                  onError={(e) => { e.target.src = '/api/cover/thumbnail/null' }}
                                />
                                <div className="overflow-hidden">
                                  <div className="fw-semibold text-truncate small" style={{ maxWidth: '340px' }}>
                                    {prod.name}
                                  </div>
                                  <div className="d-flex flex-wrap align-items-center gap-1" style={{ fontSize: '11px' }}>
                                    {prod.is_master ? (
                                      <span className="badge bg-primary">
                                        Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                      </span>
                                    ) : (
                                      <span className="badge bg-secondary">
                                        {prod.agrupador ? 'Variación' : 'Producto'}
                                      </span>
                                    )}
                                    {prod.color && <span className="text-muted">· {prod.color}</span>}
                                    {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  </div>
                                </div>
                              </div>
                              <div className="flex-shrink-0">
                                {isAlreadyIncluded ? (
                                  <span className="badge bg-success-subtle text-success border border-success-subtle">
                                    <i className="fas fa-check me-1"></i>
                                    {isCoveredByMaster ? 'Incluido por Master' : 'Agregado'}
                                  </span>
                                ) : (
                                  <span className="btn btn-xs btn-soft-primary">
                                    <i className="fas fa-plus"></i> Agregar
                                  </span>
                                )}
                              </div>
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Lista de productos seleccionados */}
                {loadingProducts ? (
                  <div className="p-3 text-center text-muted small">
                    <i className="fas fa-spinner fa-spin me-1"></i> Cargando productos asociados...
                  </div>
                ) : selectedProducts.length > 0 ? (
                  <div className="row g-2" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                    {selectedProducts.map((prod) => {
                      const imgSrc = prod.image
                        ? `/storage/images/item/${prod.image}`
                        : '/api/cover/thumbnail/null'
                      return (
                        <div key={prod.id} className="col-md-6">
                          <div className="border rounded-2 p-2 d-flex align-items-center justify-content-between gap-2 bg-white">
                            <div className="d-flex align-items-center gap-2 overflow-hidden">
                              <img
                                src={imgSrc}
                                alt={prod.name}
                                className="rounded border flex-shrink-0"
                                style={{ width: '38px', height: '38px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null' }}
                              />
                              <div className="overflow-hidden">
                                <div className="fw-semibold text-truncate small" title={prod.name}>
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge bg-primary">
                                      Master{prod.variants_count > 0 ? ` · +${prod.variants_count} var.` : ''}
                                    </span>
                                  ) : (
                                    <span className="badge bg-secondary">
                                      {prod.agrupador ? 'Variación' : 'Producto'}
                                    </span>
                                  )}
                                  {prod.color && <span className="text-muted">· {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveProduct(prod.id)}
                              className="btn btn-xs btn-soft-danger flex-shrink-0"
                              title="Quitar producto de la selección"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center text-muted small py-2 border rounded-2 bg-light-subtle">
                    No hay productos asociados a esta etiqueta todavía.
                  </div>
                )}
              </div>
            </div>
          )
        })()}

        <div className='row col-md-6'>
          <div className='col-md-6' hidden={!Fillable.has('tags', 'background_color')}>
            <div className="form-group mb-2">
              <label className="form-label">Color de Fondo</label>
              <input ref={backgroundColorRef} type="color" className="form-control form-control-color" defaultValue="#3b82f6" />
            </div>
          </div>

          <div className='col-md-6' hidden={!Fillable.has('tags', 'text_color')}>
            <div className="form-group mb-2">
              <label className="form-label">Color de Texto</label>
              <input ref={textColorRef} type="color" className="form-control form-control-color" defaultValue="#ffffff" />
            </div>
          </div>
        </div>


        <ImageFormGroup eRef={imageRef} name="image" label='Imagen Principal (para otros fines)' col='col-md-6' aspect='16/9' hidden={!Fillable.has('tags', 'image')} />
      </div>
    </Modal>
  </>
  )
}

CreateReactScript((el, properties) => {
  createRoot(el).render(<BaseAdminto {...properties} title='Tags de Productos'>
    <Tags {...properties} />
  </BaseAdminto>);
})