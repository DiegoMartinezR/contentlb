import React, { useEffect, useRef, useState } from 'react';
import $ from 'jquery';

let ckeditorLoadingPromise = null;

const loadCKEditor4 = () => {
  if (typeof window !== 'undefined' && window.CKEDITOR) {
    return Promise.resolve(window.CKEDITOR);
  }

  if (ckeditorLoadingPromise) {
    return ckeditorLoadingPromise;
  }

  ckeditorLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('ckeditor4-cdn-script');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.CKEDITOR));
      existing.addEventListener('error', reject);
      return;
    }

    const script = document.createElement('script');
    script.id = 'ckeditor4-cdn-script';
    script.src = 'https://cdn.ckeditor.com/4.22.1/full-all/ckeditor.js';
    script.async = true;

    script.onload = () => {
      if (window.CKEDITOR) {
        window.CKEDITOR.disableAutoInline = true;
        if (window.CKEDITOR.config) {
          window.CKEDITOR.config.versionCheck = false;
          window.CKEDITOR.config.clipboard_handleImages = false;
          window.CKEDITOR.config.removePlugins = 'image,exportpdf';
        }

        // Silenciar avisos informativos que no afectan el funcionamiento
        if (typeof window.CKEDITOR.warn === 'function') {
          const origWarn = window.CKEDITOR.warn;
          window.CKEDITOR.warn = function (errorCode) {
            if (errorCode === 'clipboard-image-handling-disabled' || errorCode === 'exportpdf-no-token-url') {
              return;
            }
            return origWarn.apply(this, arguments);
          };
        }

        resolve(window.CKEDITOR);
      } else {
        reject(new Error('CKEDITOR not found on window'));
      }
    };

    script.onerror = (err) => {
      ckeditorLoadingPromise = null;
      reject(err);
    };

    document.head.appendChild(script);
  });

  return ckeditorLoadingPromise;
};

// Evitar que el modal de Bootstrap impida escribir en los inputs de los diálogos de CKEditor
if (typeof window !== 'undefined' && typeof $ !== 'undefined') {
  $(document).on('focusin.modal-ckeditor', function (e) {
    if ($(e.target).closest('.cke_dialog, .cke').length) {
      e.stopImmediatePropagation();
    }
  });
}

const CKEditor4FormGroup = ({
  col = 'col-12',
  label = 'Contenido',
  eRef,
  value = '',
  required = false,
  height = 550,
  onChange = () => {}
}) => {
  const containerId = useRef('ckeditor_' + Math.random().toString(36).substring(2, 10)).current;
  const textareaRef = useRef(null);
  const hiddenInputRef = useRef(null);
  const editorRef = useRef(null);
  const pendingDataRef = useRef(value || '');
  const [isReady, setIsReady] = useState(false);

  // Exponer interfaz compatible con Posts.jsx
  useEffect(() => {
    if (!eRef) return;

    eRef.current = hiddenInputRef.current;

    const editorProxy = {
      get root() {
        return {
          get innerHTML() {
            if (editorRef.current && editorRef.current.status === 'ready') {
              return editorRef.current.getData();
            }
            return hiddenInputRef.current?.value || pendingDataRef.current || '';
          },
          set innerHTML(val) {
            const content = val ?? '';
            pendingDataRef.current = content;
            if (hiddenInputRef.current) {
              hiddenInputRef.current.value = content;
            }
            if (editorRef.current && editorRef.current.status === 'ready') {
              editorRef.current.setData(content);
            }
          }
        };
      },
      setData: (val) => {
        const content = val ?? '';
        pendingDataRef.current = content;
        if (hiddenInputRef.current) {
          hiddenInputRef.current.value = content;
        }
        if (editorRef.current && editorRef.current.status === 'ready') {
          editorRef.current.setData(content);
        }
      },
      getData: () => {
        if (editorRef.current && editorRef.current.status === 'ready') {
          return editorRef.current.getData();
        }
        return hiddenInputRef.current?.value || pendingDataRef.current || '';
      }
    };

    eRef.editor = editorProxy;
    eRef.set = (val) => editorProxy.setData(val);
  }, [eRef]);

  // Inicializar CKEditor 4 con image2 y uploadimage sin alignClasses (para usar estilos inline directos)
  useEffect(() => {
    let isMounted = true;

    loadCKEditor4().then((CKEDITOR) => {
      if (!isMounted || !textareaRef.current) return;

      if (CKEDITOR.instances[containerId]) {
        try {
          CKEDITOR.instances[containerId].destroy(true);
        } catch (e) {
          console.warn('Error destroying existing instance', e);
        }
      }

      const parsedHeight = typeof height === 'number' ? height : parseInt(height, 10) || 550;

      const editor = CKEDITOR.replace(containerId, {
        versionCheck: false,
        height: parsedHeight,
        language: 'es',
        // image2 + uploadimage permite subir, pegar y arrastrar imágenes, y editarlas con doble clic o arrastrando esquinas
        extraPlugins: 'image2,uploadimage,uploadfile,justify,colorbutton,font,tableresize,autolink',
        removePlugins: 'image,exportpdf',
        uploadUrl: '/api/upload-image',
        filebrowserUploadUrl: '/api/upload-image',
        filebrowserImageUploadUrl: '/api/upload-image',
        allowedContent: true, // Permitir todo el HTML y estilos inline (float, width, height, etc.)
        autoParagraph: false,
        clipboard_handleImages: false, // Resuelve el conflicto entre el clipboard nativo y uploadimage
        image2_disableResizer: false,
        extraCss: `
          img { max-width: 100%; }
          .cke_image_resizer { display: block !important; }
        `,
        toolbar: [
          { name: 'document', items: ['Source'] },
          { name: 'clipboard', items: ['Undo', 'Redo'] },
          { name: 'styles', items: ['Format', 'Font', 'FontSize'] },
          { name: 'colors', items: ['TextColor', 'BGColor'] },
          { name: 'basicstyles', items: ['Bold', 'Italic', 'Underline', 'Strike', 'Subscript', 'Superscript', 'RemoveFormat'] },
          { name: 'paragraph', items: ['NumberedList', 'BulletedList', '-', 'Outdent', 'Indent', '-', 'Blockquote', '-', 'JustifyLeft', 'JustifyCenter', 'JustifyRight', 'JustifyBlock'] },
          { name: 'links', items: ['Link', 'Unlink'] },
          { name: 'insert', items: ['Image', 'Table', 'HorizontalRule', 'SpecialChar'] },
          { name: 'tools', items: ['Maximize', 'ShowBlocks'] }
        ]
      });

      editorRef.current = editor;

      // Adjuntar token CSRF y nombres de campos 'upload' y 'file'
      editor.on('fileUploadRequest', (evt) => {
        const fileLoader = evt.data.fileLoader;
        const formData = new FormData();
        const xhr = fileLoader.xhr;

        xhr.open('POST', fileLoader.uploadUrl, true);

        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        if (csrfToken) {
          xhr.setRequestHeader('X-CSRF-TOKEN', csrfToken);
        }

        formData.append('upload', fileLoader.file, fileLoader.fileName);
        formData.append('file', fileLoader.file, fileLoader.fileName);

        xhr.send(formData);
        evt.stop();
      });

      // Leer la respuesta de subida del servidor
      editor.on('fileUploadResponse', (evt) => {
        evt.stop();
        const data = evt.data;
        const xhr = data.fileLoader.xhr;
        let response;
        try {
          response = JSON.parse(xhr.responseText);
        } catch (e) {
          data.message = 'Respuesta no válida del servidor';
          evt.cancel();
          return;
        }

        if (response.error && response.error.message) {
          data.message = response.error.message;
          evt.cancel();
        } else if (response.url || response.location) {
          data.url = response.url || response.location;
        } else {
          data.message = 'No se pudo obtener la URL de la imagen';
          evt.cancel();
        }
      });

      editor.on('instanceReady', () => {
        if (!isMounted) return;
        setIsReady(true);

        if (pendingDataRef.current) {
          editor.setData(pendingDataRef.current);
          if (hiddenInputRef.current) {
            hiddenInputRef.current.value = pendingDataRef.current;
          }
        }
      });

      const updateData = () => {
        try {
          const data = editor.getData();
          if (hiddenInputRef.current) {
            hiddenInputRef.current.value = data;
          }
          pendingDataRef.current = data;
          onChange(data);
        } catch (err) {
          // ignore
        }
      };

      editor.on('change', updateData);
      editor.on('blur', updateData);
      editor.on('key', updateData);
    }).catch((err) => {
      console.error('Error al inicializar CKEditor 4:', err);
    });

    const handleTabShown = () => {
      if (editorRef.current && editorRef.current.status === 'ready') {
        try {
          editorRef.current.resize();
        } catch (err) {
          // ignore
        }
      }
    };
    $(document).on('shown.bs.tab', handleTabShown);

    return () => {
      isMounted = false;
      $(document).off('shown.bs.tab', handleTabShown);
      if (editorRef.current) {
        try {
          editorRef.current.destroy(false);
        } catch (e) {
          // ignore
        }
        editorRef.current = null;
      }
    };
  }, [containerId, height]);

  return (
    <div className={`form-group ${col} mb-3`} style={{ height: 'max-content' }}>
      <label className="form-label mb-1">
        {label} {required && <b className="text-danger">*</b>}
      </label>
      <div style={{ minHeight: height }}>
        <textarea
          id={containerId}
          ref={textareaRef}
          defaultValue={pendingDataRef.current}
          style={{ visibility: 'hidden', height: 0, width: 0 }}
        />
      </div>
      <input
        ref={hiddenInputRef}
        type="hidden"
        name="description"
        required={required}
        defaultValue={pendingDataRef.current}
      />
    </div>
  );
};

export default CKEditor4FormGroup;
