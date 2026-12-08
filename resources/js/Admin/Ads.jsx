import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BaseAdminto from '@Adminto/Base';
import CreateReactScript from '../Utils/CreateReactScript';
import Table from '../Components/Adminto/Table';
import InputFormGroup from '../Components/Adminto/form/InputFormGroup';
import ReactAppend from '../Utils/ReactAppend';
import DxButton from '../Components/dx/DxButton';
import SwitchFormGroup from '@Adminto/form/SwitchFormGroup';
import ImageFormGroup from '../Components/Adminto/form/ImageFormGroup';
import Swal from 'sweetalert2';
import AdsRest from '../Actions/Admin/AdsRest';
import { renderToString } from 'react-dom/server';
import TextareaFormGroup from '../Components/Adminto/form/TextareaFormGroup';
import Modal from '../Components/Adminto/Modal';

const adsRest = new AdsRest();

const Ads = ({ }) => {
  const gridRef = useRef()
  const modalRef = useRef()

  // Form elements ref
  const idRef = useRef()
  const nameRef = useRef()
  const descriptionRef = useRef()
  const imageRef = useRef()
  const dateBeginRef = useRef()
  const dateEndRef = useRef()
  const secondsRef = useRef()
  const maxImpressionsRef = useRef()
  const linkRef = useRef()
  const buttonTextRef = useRef()
  const invasivoRef = useRef()

  const [isEditing, setIsEditing] = useState(false)
  const [onlyImage, setOnlyImage] = useState(false)
  const [isSubscription, setIsSubscription] = useState(false)

  const handleOnlyImageChange = (nextOnlyImage) => {
    setOnlyImage(nextOnlyImage)
    if (nextOnlyImage) {
      setIsSubscription(false)
    }
  }

  const handleIsSubscriptionChange = (nextIsSubscription) => {
    setIsSubscription(nextIsSubscription)
    if (buttonTextRef.current) {
      const currentVal = (buttonTextRef.current.value || '').trim()
      if (nextIsSubscription && (!currentVal || currentVal === 'Ver más' || currentVal === 'Ver más detalles')) {
        buttonTextRef.current.value = 'Suscribirme'
      } else if (!nextIsSubscription && currentVal === 'Suscribirme') {
        buttonTextRef.current.value = 'Ver más'
      }
    }
  }

  const onModalOpen = (data) => {
    if (data?.id) setIsEditing(true)
    else setIsEditing(false)

    // Reset delete flag when opening modal
    if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

    const nextOnlyImage = Boolean(data?.only_image)
    const nextIsSubscription = !nextOnlyImage && Boolean(data?.is_subscription)
    setOnlyImage(nextOnlyImage)
    setIsSubscription(nextIsSubscription)

    idRef.current.value = data?.id ?? ''
    nameRef.current.value = data?.name ?? ''
    descriptionRef.current.value = data?.description ?? ''
    imageRef.image.src = `/api/ads/media/${data?.image}`
    imageRef.current.value = null
    dateBeginRef.current.value = data?.date_begin ?? ''
    dateEndRef.current.value = data?.date_end ?? ''
    secondsRef.current.value = data?.seconds ?? 0
    maxImpressionsRef.current.value = data?.max_impressions ?? ''
    linkRef.current.value = data?.link ?? ''
    buttonTextRef.current.value = data?.button_text ?? (nextIsSubscription ? 'Suscribirme' : 'Ver más')
    if (data?.invasivo) {
      $(invasivoRef.current).prop('checked', false).trigger('click')
    } else {
      $(invasivoRef.current).prop('checked', true).trigger('click')
    }
    $(modalRef.current).modal('show')
  }

  const onModalSubmit = async (e) => {
    e.preventDefault()

    const request = {
      id: idRef.current.value || undefined,
      name: onlyImage ? '' : nameRef.current.value,
      description: onlyImage ? '' : descriptionRef.current.value,
      date_begin: dateBeginRef.current.value,
      date_end: dateEndRef.current.value,
      seconds: secondsRef.current.value || 0,
      max_impressions: maxImpressionsRef.current.value || '',
      link: (!onlyImage && isSubscription) ? '' : linkRef.current.value,
      button_text: onlyImage
        ? ''
        : (buttonTextRef.current.value || (isSubscription ? 'Suscribirme' : 'Ver más')),
      invasivo: invasivoRef.current.checked ? 1 : 0,
      is_subscription: (!onlyImage && isSubscription) ? 1 : 0,
      only_image: onlyImage ? 1 : 0
    }

    const formData = new FormData()
    for (const key in request) {
      formData.append(key, request[key])
    }
    const file = imageRef.current.files[0]
    if (file) {
      formData.append('image', file)
    }

    // Check for image deletion flag
    if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
      formData.append('image_delete', 'DELETE');
    }

    const result = await adsRest.save(formData)
    if (!result) return

    // Reset delete flag after successful save
    if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();

    $(gridRef.current).dxDataGrid('instance').refresh()
    $(modalRef.current).modal('hide')
  }

  const onVisibleChange = async ({ id, value }) => {
    const result = await adsRest.boolean({ id, field: 'visible', value })
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }

  const onDeleteClicked = async (id) => {
    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar anuncio',
      text: '¿Estás seguro de eliminar este anuncio?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    })
    if (!isConfirmed) return
    const result = await adsRest.delete(id)
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }

  return (<>
    <Table gridRef={gridRef} title='Anuncios' rest={adsRest}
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
            icon: 'plus',
            text: 'Nuevo anuncio',
            hint: 'Nuevo anuncio',
            onClick: () => onModalOpen()
          }
        });
      }}
      columns={[
        {
          dataField: 'id',
          caption: 'ID',
          visible: false
        },
        {
          dataField: 'image',
          caption: 'Imagen',
          width: '90px',
          allowFiltering: false,
          cellTemplate: (container, { data }) => {
            ReactAppend(container, 
              <div className="d-flex align-items-center justify-content-center">
                <img 
                  src={`/api/ads/media/${data.image}`} 
                  style={{ 
                    width: '80px', 
                    height: '80px',
                    objectFit: 'cover', 
                    objectPosition: 'center', 
                   
                   
                  }} 
                />
              </div>
            )
          }
        },
        {
          dataField: 'name',
          caption: 'Contenido',
          width: '35%',
          cellTemplate: (container, { data }) => {
            ReactAppend(container,
              <div style={{ width: '100%' }}>
                <div className="mb-1 d-flex flex-wrap gap-1">
                  {data.only_image ? (
                    <span className="badge badge-soft-info px-2 py-1">
                      <i className="fas fa-image mr-1"></i>Solo imagen
                    </span>
                  ) : data.is_subscription ? (
                    <span className="badge badge-soft-success px-2 py-1">
                      <i className="fas fa-envelope mr-1"></i>Suscripción
                    </span>
                  ) : (
                    <span className="badge badge-soft-secondary px-2 py-1">
                      <i className="fas fa-align-left mr-1"></i>Texto y botón
                    </span>
                  )}
                </div>
                {data.only_image ? (
                  <span className='text-muted font-italic small'>Imagen de ancho completo</span>
                ) : (data.name || data.description) ? (
                  <>
                    <p className='mb-1 font-weight-bold' style={{ fontSize: '14px' }}>{data.name}</p>
                    <p className='mb-0 text-muted' style={{
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: 2,
                      fontSize: '12px',
                      lineHeight: '1.4'
                    }}>{data.description}</p>
                  </>
                ) : (
                  <span className='text-muted font-italic'>- Sin contenido -</span>
                )}
              </div>
            )
          }
        },
        {
          dataField: 'date_begin',
          caption: 'Configuración',
          width: '25%',
          cellTemplate: (container, { data }) => {
            ReactAppend(container, 
              <div className="small">
                <div className="d-flex align-items-center mb-1">
                  <i className="fas fa-calendar-alt text-primary mr-2" style={{ width: '14px' }}></i>
                  {(data.date_begin && data.date_end)
                    ? <span>{moment(data.date_begin).format('DD/MM')} - {moment(data.date_end).format('DD/MM/YY')}</span>
                    : <span className="text-success">Siempre visible</span>
                  }
                </div>
                <div className="d-flex align-items-center mb-1">
                  <i className="fas fa-clock text-info mr-2" style={{ width: '14px' }}></i>
                  <span>{data.seconds > 0 ? `${data.seconds}s de delay` : 'Sin delay'}</span>
                </div>
                <div className="d-flex align-items-center mb-1">
                  <i className="fas fa-eye text-secondary mr-2" style={{ width: '14px' }}></i>
                  <span>
                    {data.max_impressions > 0
                      ? `Máx. ${data.max_impressions} ${data.max_impressions === 1 ? 'aparición' : 'apariciones'}`
                      : 'Apariciones ilimitadas'
                    }
                  </span>
                </div>
                <div className="d-flex align-items-center">
                  <i className={`fas fa-${data.invasivo ? 'exclamation-triangle text-warning' : 'check-circle text-success'} mr-2`} style={{ width: '14px' }}></i>
                  <span>{data.invasivo ? 'Invasivo' : 'Normal'}</span>
                </div>
              </div>
            )
          }
        },
        {
          dataField: 'link',
          caption: 'Acción / Enlace',
          cellTemplate: (container, { data }) => {
            if (!data.only_image && data.is_subscription) {
              ReactAppend(container,
                <div>
                  <span className="text-success small font-weight-bold d-block">
                    <i className="fas fa-paper-plane mr-1"></i>Registro de correo
                  </span>
                  <small className="text-muted">
                    <i className="fas fa-mouse-pointer mr-1"></i>
                    "{data.button_text || 'Suscribirme'}"
                  </small>
                </div>
              )
              return
            }

            ReactAppend(container, data.link 
              ? <div>
                  <a href={data.link} target="_blank" rel="noopener noreferrer" className="text-primary d-block text-truncate" style={{ maxWidth: '200px' }}>
                    <i className="fas fa-external-link-alt mr-1"></i>
                    {data.link}
                  </a>
                  {data.only_image ? (
                    <small className="text-muted">
                      <i className="fas fa-hand-pointer mr-1"></i>
                      Clic en toda la imagen
                    </small>
                  ) : data.button_text && (
                    <small className="text-muted">
                      <i className="fas fa-mouse-pointer mr-1"></i>
                      "{data.button_text}"
                    </small>
                  )}
                </div>
              : <span className='text-muted font-italic'>- Sin enlace -</span>
            )
          }
        },
        {
          dataField: 'visible',
          caption: 'Visible',
          dataType: 'boolean',
          width: '90px',
          alignment: 'center',
          cellTemplate: (container, { data }) => {
            ReactAppend(container, <SwitchFormGroup checked={data.visible} onChange={(e) => onVisibleChange({ id: data.id, value: e.target.checked })} />)
          }
        },
        {
          caption: 'Acciones',
          width: '100px',
          alignment: 'center',
          cellTemplate: (container, { data }) => {
            container.css('text-overflow', 'unset')
            container.append(DxButton({
              className: 'btn btn-xs btn-soft-primary mr-1',
              title: 'Editar',
              icon: 'fa fa-pen',
              onClick: () => onModalOpen(data)
            }))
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
    <Modal modalRef={modalRef} title={isEditing ? 'Editar anuncio' : 'Nuevo anuncio'} onSubmit={onModalSubmit} size='lg'>
      <div className='row' id='principal-container'>
        <input ref={idRef} type='hidden' />
        
        {/* Columna izquierda - Imagen */}
        <div className="col-md-5">
          <ImageFormGroup 
            eRef={imageRef} 
            name="image" 
            label='Imagen del anuncio' 
            col='col-12' 
            aspect={onlyImage ? '16/9' : '1/1'} 
            fit='cover' 
            required 
          />
          <div className="alert alert-light border small mt-2">
            <i className="fas fa-info-circle text-info mr-1"></i>
            {onlyImage
              ? 'Modo solo imagen: ocupará todo el ancho del modal (recomendado formato horizontal, ej. 1200x675px).'
              : 'Tamaño recomendado: 800x800px (1:1)'
            }
          </div>
        </div>
        
        {/* Columna derecha - Configuración de formato, contenido y enlace */}
        <div className="col-md-7">
          {/* Tipo / Formato del Pop-up */}
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-header bg-light py-2">
              <h6 className="mb-0"><i className="fas fa-sliders-h mr-2"></i>Formato y Tipo de Anuncio</h6>
            </div>
            <div className="card-body py-3">
              <div className="mb-3">
                <label className="form-label d-block mb-2 font-weight-semibold">Formato del anuncio</label>
                <div className="btn-group w-100" role="group">
                  <button
                    type="button"
                    onClick={() => handleOnlyImageChange(false)}
                    className={`btn btn-sm ${!onlyImage ? 'btn-primary' : 'btn-outline-secondary'}`}
                  >
                    <i className="fas fa-columns mr-1"></i>Con texto y botón
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOnlyImageChange(true)}
                    className={`btn btn-sm ${onlyImage ? 'btn-primary' : 'btn-outline-secondary'}`}
                  >
                    <i className="fas fa-image mr-1"></i>Solo imagen
                  </button>
                </div>
              </div>

              {!onlyImage && (
                <div className="pt-2 border-top">
                  <label className="form-label d-block mb-2 font-weight-semibold">Tipo de acción</label>
                  <div className="btn-group w-100" role="group">
                    <button
                      type="button"
                      onClick={() => handleIsSubscriptionChange(false)}
                      className={`btn btn-sm ${!isSubscription ? 'btn-dark' : 'btn-outline-secondary'}`}
                    >
                      <i className="fas fa-link mr-1"></i>Con enlace (URL)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleIsSubscriptionChange(true)}
                      className={`btn btn-sm ${isSubscription ? 'btn-success' : 'btn-outline-secondary'}`}
                    >
                      <i className="fas fa-envelope mr-1"></i>Tipo suscripción
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contenido del anuncio (oculto cuando es solo imagen) */}
          <div className={`card border-0 shadow-sm mb-3 ${onlyImage ? 'd-none' : ''}`}>
            <div className="card-header bg-light py-2">
              <h6 className="mb-0"><i className="fas fa-align-left mr-2"></i>Contenido</h6>
            </div>
            <div className="card-body py-3">
              <InputFormGroup eRef={nameRef} label='Título' placeholder="Ej: ¡Gran Oferta!" />
              <TextareaFormGroup eRef={descriptionRef} label='Descripción' rows={3} placeholder="Descripción del anuncio..." />
            </div>
          </div>
          
          {/* Enlace y botón */}
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-header bg-light py-2">
              <h6 className="mb-0">
                <i className={`fas ${!onlyImage && isSubscription ? 'fa-paper-plane' : 'fa-link'} mr-2`}></i>
                {onlyImage
                  ? 'Enlace de la imagen'
                  : isSubscription
                    ? 'Botón de suscripción'
                    : 'Enlace y botón'
                }
              </h6>
            </div>
            <div className="card-body py-3">
              <div className="row">
                <div className={onlyImage ? 'col-12' : (!isSubscription ? 'col-md-7' : 'd-none')}>
                  <InputFormGroup
                    eRef={linkRef}
                    label={onlyImage ? 'URL al hacer clic en la imagen' : 'URL de destino'}
                    placeholder="https://ejemplo.com/oferta"
                  />
                  {onlyImage && (
                    <small className="text-muted d-block mt-1">
                      Al hacer clic en cualquier parte de la imagen del anuncio se abrirá esta URL.
                    </small>
                  )}
                </div>
                <div className={onlyImage ? 'd-none' : (isSubscription ? 'col-12' : 'col-md-5')}>
                  <InputFormGroup
                    eRef={buttonTextRef}
                    label='Texto del botón'
                    placeholder={isSubscription ? 'Suscribirme' : 'Ver más'}
                  />
                  {isSubscription && (
                    <small className="text-muted d-block mt-1">
                      Este botón registrará el correo ingresado en Suscriptores (no utiliza URL externa).
                    </small>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Configuración de visualización */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-light py-2">
              <h6 className="mb-0"><i className="fas fa-cog mr-2"></i>Configuración</h6>
            </div>
            <div className="card-body py-3">
              <div className="row">
                <div className="col-md-6">
                  <InputFormGroup eRef={dateBeginRef} label='Mostrar desde' type='date' />
                </div>
                <div className="col-md-6">
                  <InputFormGroup eRef={dateEndRef} label='Mostrar hasta' type='date' />
                </div>
              </div>
              <div className="row">
                <div className="col-md-6">
                  <InputFormGroup eRef={secondsRef} label='Delay de aparición (segundos)' type='number' placeholder="0 = inmediato" />
                </div>
                <div className="col-md-6">
                  <InputFormGroup eRef={maxImpressionsRef} label='Límite de apariciones' type='number' placeholder="Vacío o 0 = ilimitado" />
                </div>
              </div>
              <small className="text-muted d-block mb-2" style={{ marginTop: '-8px' }}>
                El límite cuenta las apariciones por igual en la página principal o en cualquier otra página del sitio.
              </small>
              <div className="mt-2">
                <SwitchFormGroup eRef={invasivoRef} label='Anuncio invasivo' specification='No se puede cerrar haciendo clic fuera del modal' />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  </>
  )
}

CreateReactScript((el, properties) => {
  createRoot(el).render(<BaseAdminto {...properties} title='Pop-ups'>
    <Ads {...properties} />
  </BaseAdminto>);
})