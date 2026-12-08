import BaseAdminto from "@Adminto/Base";
import SwitchFormGroup from "@Adminto/form/SwitchFormGroup";
import TextareaFormGroup from "@Adminto/form/TextareaFormGroup";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import Swal from "sweetalert2";
import ItemsRest from "../Actions/Admin/ItemsRest";
import AmenitiesRest from "../Actions/Admin/AmenitiesRest";
import ApplicationsRest from "../Actions/Admin/ApplicationsRest";
import AttributesRest from "../Actions/Admin/AttributesRest";
import Modal from "../Components/Adminto/Modal";
import Table from "../Components/Adminto/Table";
import ImageFormGroup from "../Components/Adminto/form/ImageFormGroup";
import InputFormGroup from "../Components/Adminto/form/InputFormGroup";
import QuillFormGroup from "../Components/Adminto/form/QuillFormGroup";
import SelectAPIFormGroup from "../Components/Adminto/form/SelectAPIFormGroup";
import SelectFormGroup from "../Components/Adminto/form/SelectFormGroup";
import DxButton from "../Components/dx/DxButton";
import CreateReactScript from "../Utils/CreateReactScript";
import Number2Currency, { CurrencySymbol } from "../Utils/Number2Currency";
import ReactAppend from "../Utils/ReactAppend";
import SetSelectValue from "../Utils/SetSelectValue";
import ItemsGalleryRest from "../Actions/Admin/ItemsGalleryRest";
import DynamicField from "../Components/Adminto/form/DynamicField";
import ModalImportItem from "./Components/ModalImportItem";
import ItemVariantsManager from "./ItemAdminComponents/ItemVariantsManager";
import AttributeMultiValueInput from "./ItemAdminComponents/AttributeMultiValueInput";
import Fillable from "../Utils/Fillable";
import GeneralsRest from "../Actions/Admin/GeneralsRest";
import { LinkIcon, Link as LinkIcon2 } from "lucide-react";

const itemsRest = new ItemsRest();
const amenitiesRest = new AmenitiesRest();
const applicationsRest = new ApplicationsRest();
const attributesRest = new AttributesRest();
const generalsRest = new GeneralsRest();

const Items = ({
    categories,
    subcategories = [],
    brands,
    collections,
    stores,
    generals,
    attributes: initialAttributes,
    badges = [],
}) => {
    //!FALTA EDIT AND DELETEDE GALERIA

    const [itemData, setItemData] = useState([]);

    const gridRef = useRef();
    const modalRef = useRef();

    // Form elements ref

    const idRef = useRef();
    const categoryRef = useRef();
    const secondaryCategoriesRef = useRef();
    const collectionRef = useRef();
    const subcategoryRef = useRef();
    const secondarySubcategoriesRef = useRef();
    const brandRef = useRef();
    const badgeRef = useRef();
    const nameRef = useRef();
    const colorRef = useRef();
    const sizeRef = useRef();
    const summaryRef = useRef();
    const priceRef = useRef();
    const priceUsdRef = useRef();
    const providerPriceRef = useRef();
    const discountRef = useRef();
    const finalPriceUsdRef = useRef();
    const tagsRef = useRef();
    const bannerRef = useRef();
    const imageRef = useRef();
    const textureRef = useRef();
    const descriptionRef = useRef();
    const skuRef = useRef();
    const agrupadorRef = useRef();

    // Nuevos campos
    const stockRef = useRef();
    const storeRef = useRef();

    const featuresRef = useRef([]);
    const mainSpecsRef = useRef([]);
    const techSpecsRef = useRef([]);
    const weightRef = useRef();
    const amenitiesRef = useRef();
    const applicationsRef = useRef();
    const fileCatalogoGeneralRef = useRef();

    // Campos SEO
    const metaTitleRef = useRef();
    const metaDescriptionRef = useRef();
    const metaKeywordsRef = useRef();
    const [productFaqs, setProductFaqs] = useState([]);

    // Swatch de color para cards (1 color, 2 colores o textura)
    const [colorType, setColorType] = useState("single"); // "single", "double", "texture"
    const [colorHex, setColorHex] = useState("#000000");
    const [colorHexSecondary, setColorHexSecondary] = useState("#ffffff");
    const [texturePreview, setTexturePreview] = useState(null);

    const [isEditing, setIsEditing] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedCollection, setSelectedCollection] = useState(null);
    const [selectedStore, setSelectedStore] = useState(null);
    const [selectedSecondaryCategories, setSelectedSecondaryCategories] = useState([]);
    const pendingSecondarySubcategoriesRef = useRef(null);

    const availableSecondarySubcategories = useMemo(() => {
        const catIds = [...(selectedSecondaryCategories || [])];
        if (selectedCategory && !catIds.some((id) => String(id) === String(selectedCategory))) {
            catIds.push(selectedCategory);
        }
        if (catIds.length === 0) {
            return [];
        }
        const catIdSet = new Set(catIds.map((id) => String(id)));
        return subcategories.filter((sub) => {
            if (Array.isArray(sub.categories) && sub.categories.length > 0) {
                return sub.categories.some((c) => c && catIdSet.has(String(c.id)));
            }
            if (sub.category_id && catIdSet.has(String(sub.category_id))) {
                return true;
            }
            return false;
        });
    }, [subcategories, selectedSecondaryCategories, selectedCategory]);

    useEffect(() => {
        if (!secondarySubcategoriesRef.current) return;
        if (pendingSecondarySubcategoriesRef.current !== null) {
            $(secondarySubcategoriesRef.current)
                .val(pendingSecondarySubcategoriesRef.current)
                .trigger("change.select2");
            pendingSecondarySubcategoriesRef.current = null;
            return;
        }
        const currentVal = $(secondarySubcategoriesRef.current).val();
        if (Array.isArray(currentVal) && currentVal.length > 0) {
            const validIds = new Set(availableSecondarySubcategories.map((s) => String(s.id)));
            const filtered = currentVal.filter((id) => validIds.has(String(id)));
            if (filtered.length !== currentVal.length) {
                $(secondarySubcategoriesRef.current).val(filtered).trigger("change.select2");
            }
        }
    }, [availableSecondarySubcategories]);

    /*ADD NEW LINES GALLERY */
    const [gallery, setGallery] = useState([]);
    const galleryRef = useRef();

    /* PDFs y Videos como arrays con ordenamiento */
    const [pdfs, setPdfs] = useState([]);
    const pdfRef = useRef();
    const [videos, setVideos] = useState([]);
    const videoUrlRef = useRef();
    const videoItemRef = useRef();
    const [selectedVideoProduct, setSelectedVideoProduct] = useState(null);
    const [selectedApplications, setSelectedApplications] = useState([]);
    const [applications, setApplications] = useState([]);

    const manualRelatedRef = useRef();
    const [selectedManualRelated, setSelectedManualRelated] = useState([]);

    const handleManualRelatedChange = (event) => {
        const selectedData = $(event.target).select2('data');
        const newProducts = selectedData.map((item) => item.data).filter(Boolean);
        setSelectedManualRelated((prev) => {
            const existingIds = prev.map((p) => p.id);
            const unique = newProducts.filter((p) => !existingIds.includes(p.id));
            return [...prev, ...unique];
        });
    };

    const removeManualRelated = (productId) => {
        const updated = selectedManualRelated.filter((p) => p.id !== productId);
        setSelectedManualRelated(updated);
        if (manualRelatedRef.current) {
            $(manualRelatedRef.current).val(updated.map((p) => p.id.toString())).trigger('change');
        }
    };

    // Estados para atributos dinámicos
    const [availableAttributes, setAvailableAttributes] = useState(
        initialAttributes || [],
    );
    const [itemAttributes, setItemAttributes] = useState([]); // {attribute_id, value, attribute}

    // VARIANTES: Refs y Estados
    // Integrated Variant Manager State
    const [isMaster, setIsMaster] = useState(false);
    const [isStockUnlimited, setIsStockUnlimited] = useState(false);

    // Gestión Avanzada de Variantes (New Component)
    const [masterItemForVariants, setMasterItemForVariants] = useState(null);
    const [showVariantsManager, setShowVariantsManager] = useState(false);

    const handleGalleryChange = (e) => {
        const files = Array.from(e.target.files);
        const newImages = files.map((file) => ({
            file,
            url: URL.createObjectURL(file),
        }));
        setGallery((prev) => [...prev, ...newImages]);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        const newImages = files.map((file) => ({
            file,
            url: URL.createObjectURL(file),
        }));
        setGallery((prev) => [...prev, ...newImages]);
    };

    useEffect(() => {
        getApplications();
        getAttributes();
    }, []);

    const getApplications = async () => {
        const result = await applicationsRest.paginate({
            isLoadingAll: true,
            take: 1000,
            pageSize: 1000,
        });
        if (result?.data) {
            setApplications(result.data);
        }
    };

    const getAttributes = async () => {
        const result = await attributesRest.paginate({
            isLoadingAll: true,
            take: 1000,
            pageSize: 1000,
        });
        if (result?.data) {
            setAvailableAttributes(result.data);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const removeGalleryImage = (e, index) => {
        e.preventDefault();
        const image = gallery[index];
        if (image.id) {
            // Si la imagen tiene ID, significa que está guardada en la base de datos.
            setGallery((prev) =>
                prev.map((img, i) =>
                    i === index ? { ...img, toDelete: true } : img,
                ),
            );
        } else {
            // Si es una imagen nueva, simplemente la eliminamos.
            setGallery((prev) => prev.filter((_, i) => i !== index));
        }
    };

    // Funciones para drag & drop de reordenamiento
    const [draggedIndex, setDraggedIndex] = useState(null);

    const handleDragStart = (e, index) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    const handleDragOverReorder = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleDropReorder = (e, dropIndex) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === dropIndex) return;

        const newGallery = [...gallery];
        const draggedItem = newGallery[draggedIndex];

        // Remover el elemento arrastrado
        newGallery.splice(draggedIndex, 1);
        // Insertar en la nueva posición
        newGallery.splice(dropIndex, 0, draggedItem);

        setGallery(newGallery);
        setDraggedIndex(null);
    };

    /*************************/
    /* Funciones para PDFs */
    /*************************/
    const handlePdfChange = (e) => {
        const files = Array.from(e.target.files);
        const newPdfs = files.map((file) => ({
            file,
            name: file.name,
            url: URL.createObjectURL(file),
        }));
        setPdfs((prev) => [...prev, ...newPdfs]);
    };

    const removePdf = (e, index) => {
        e.preventDefault();
        const pdf = pdfs[index];
        if (pdf.url && !pdf.file) {
            // PDF existente - marcar para eliminar
            setPdfs((prev) =>
                prev.map((p, i) =>
                    i === index ? { ...p, toDelete: true } : p,
                ),
            );
        } else {
            // PDF nuevo - eliminar directamente
            setPdfs((prev) => prev.filter((_, i) => i !== index));
        }
    };

    const [draggedPdfIndex, setDraggedPdfIndex] = useState(null);

    const handlePdfDragStart = (e, index) => {
        setDraggedPdfIndex(index);
        e.dataTransfer.effectAllowed = "move";
    };

    const handlePdfDragEnd = () => {
        setDraggedPdfIndex(null);
    };

    const handlePdfDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handlePdfDropReorder = (e, dropIndex) => {
        e.preventDefault();
        if (draggedPdfIndex === null || draggedPdfIndex === dropIndex) return;

        const newPdfs = [...pdfs];
        const draggedItem = newPdfs[draggedPdfIndex];

        newPdfs.splice(draggedPdfIndex, 1);
        newPdfs.splice(dropIndex, 0, draggedItem);

        setPdfs(newPdfs);
        setDraggedPdfIndex(null);
    };

    /*************************/
    /* Funciones para Videos */
    /*************************/
    const handleVideoProductChange = (event) => {
        const selectedData = $(event.target).select2("data");
        if (selectedData && selectedData.length > 0 && selectedData[0]?.data) {
            setSelectedVideoProduct(selectedData[0].data);
        } else {
            setSelectedVideoProduct(null);
        }
    };

    const addVideo = (e) => {
        e.preventDefault();
        const url = videoUrlRef.current?.value?.trim();
        if (!url) {
            Swal.fire({
                icon: "warning",
                title: "URL requerida",
                text: "Por favor ingresa la URL del video (YouTube, Vimeo o enlace directo).",
            });
            return;
        }

        const newVideo = {
            url,
            order: videos.length + 1,
            item_id: selectedVideoProduct?.id || null,
            item_name: selectedVideoProduct?.name || null,
            item_image: selectedVideoProduct?.image || null,
            item_price: selectedVideoProduct?.price || null,
            item_discount: selectedVideoProduct?.discount || null,
            item_final_price: selectedVideoProduct?.final_price || null,
            item_slug: selectedVideoProduct?.slug || null,
            product: selectedVideoProduct || null,
            new: true,
        };

        setVideos((prev) => [...prev, newVideo]);
        if (videoUrlRef.current) videoUrlRef.current.value = "";
        if (videoItemRef.current) {
            $(videoItemRef.current).val(null).trigger("change");
        }
        setSelectedVideoProduct(null);
    };

    const removeVideo = (e, index) => {
        e.preventDefault();
        const video = videos[index];
        if (video.order && !video.new) {
            // Video existente - marcar para eliminar
            setVideos((prev) =>
                prev.map((v, i) =>
                    i === index ? { ...v, toDelete: true } : v,
                ),
            );
        } else {
            // Video nuevo - eliminar directamente
            setVideos((prev) => prev.filter((_, i) => i !== index));
        }
    };

    const [draggedVideoIndex, setDraggedVideoIndex] = useState(null);

    const handleVideoDragStart = (e, index) => {
        setDraggedVideoIndex(index);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleStatusChange = async (id, status) => {
        const result = await itemsRest.setStatus({ id, status });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const handleVideoDragEnd = () => {
        setDraggedVideoIndex(null);
    };

    const handleVideoDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleVideoDropReorder = (e, dropIndex) => {
        e.preventDefault();
        if (draggedVideoIndex === null || draggedVideoIndex === dropIndex)
            return;

        const newVideos = [...videos];
        const draggedItem = newVideos[draggedVideoIndex];
        newVideos.splice(draggedVideoIndex, 1);
        newVideos.splice(dropIndex, 0, draggedItem);

        setVideos(newVideos);
        setDraggedVideoIndex(null);
    };

    /*************************/
    /* MODAL OPEN LOGIC */
    /*************************/

    // Eliminado useEffect duplicado que causaba la duplicación de imágenes
    // La carga de imágenes se maneja directamente en onModalOpen

    const onModalOpen = (data) => {
        setItemData(data || null); // Guardamos los datos en el estado
        if (data?.id) setIsEditing(true);
        else setIsEditing(false);

        if (idRef.current) idRef.current.value = data?.id || "";
        if (agrupadorRef.current)
            agrupadorRef.current.value = data?.agrupador || "";

        setSelectedCategory(data?.category_id || null);
        $(categoryRef.current)
            .val(data?.category_id || null)
            .trigger("change");

        const secondaryCatIds = Array.isArray(data?.secondary_categories)
            ? data.secondary_categories.map((c) => c.id)
            : Array.isArray(data?.secondaryCategories)
            ? data.secondaryCategories.map((c) => c.id)
            : [];
        setSelectedSecondaryCategories(secondaryCatIds);
        $(secondaryCategoriesRef.current)
            .val(secondaryCatIds)
            .trigger("change");

        setSelectedCollection(data?.collection_id || null);
        $(collectionRef.current)
            .val(data?.collection_id || null)
            .trigger("change");
        SetSelectValue(
            subcategoryRef.current,
            data?.subcategory?.id,
            data?.subcategory?.name,
        );

        const secondarySubIds = Array.isArray(data?.secondary_subcategories)
            ? data.secondary_subcategories.map((s) => s.id)
            : Array.isArray(data?.secondarySubcategories)
            ? data.secondarySubcategories.map((s) => s.id)
            : [];
        pendingSecondarySubcategoriesRef.current = secondarySubIds;
        $(secondarySubcategoriesRef.current)
            .val(secondarySubIds)
            .trigger("change");
        $(brandRef.current)
            .val(data?.brand_id || null)
            .trigger("change");

        const badgeIds = Array.isArray(data?.badges)
            ? data.badges.map(b => b.id)
            : (data?.badge_id ? [data.badge_id] : []);
        $(badgeRef.current)
            .val(badgeIds)
            .trigger("change");

        $(storeRef.current)
            .val(data?.store_id && data.store_id !== "" ? data.store_id : "")
            .trigger("change");

        if (nameRef.current) nameRef.current.value = data?.name || "";
        if (skuRef.current) skuRef.current.value = data?.sku || "";
        if (agrupadorRef.current)
            agrupadorRef.current.value = data?.agrupador || "";
        if (colorRef.current) colorRef.current.value = data?.color || "";
        const initColorType = data?.color_type || (data?.texture && !data?.color_hex ? "texture" : data?.color_hex_secondary ? "double" : "single");
        setColorType(initColorType);
        setColorHex(data?.color_hex || (data?.color?.startsWith("#") ? data.color : "#000000"));
        setColorHexSecondary(data?.color_hex_secondary || "#ffffff");
        setTexturePreview(data?.texture ? `/storage/images/item/${data.texture}` : null);
        if (sizeRef.current) sizeRef.current.value = data?.size || "";
        if (summaryRef.current) summaryRef.current.value = data?.summary || "";
        if (priceRef.current) priceRef.current.value = data?.price || 0;
        if (priceUsdRef.current) priceUsdRef.current.value = data?.price_usd !== null && data?.price_usd !== undefined ? data.price_usd : "";
        if (providerPriceRef.current)
            providerPriceRef.current.value = data?.provider_price || 0;
        if (discountRef.current)
            discountRef.current.value = data?.discount || 0;
        if (finalPriceUsdRef.current)
            finalPriceUsdRef.current.value = data?.final_price_usd !== null && data?.final_price_usd !== undefined ? data.final_price_usd : "";
        if (weightRef.current) weightRef.current.value = data?.weight || 0;

        // SEO
        if (metaTitleRef.current) metaTitleRef.current.value = data?.meta_title || "";
        if (metaDescriptionRef.current) metaDescriptionRef.current.value = data?.meta_description || "";
        if (metaKeywordsRef.current) metaKeywordsRef.current.value = data?.meta_keywords || "";
        // FAQs del producto
        const loadedFaqs = Array.isArray(data?.faqs) ? data.faqs : [];
        setProductFaqs(loadedFaqs);

        // Cargar TODOS los tags asociados (activos, programados o expirados) para poder verlos y desvincularlos
        const rawItemTags =
            Array.isArray(data?.all_tags) && data.all_tags.length > 0
                ? data.all_tags
                : Array.isArray(data?.allTags) && data.allTags.length > 0
                    ? data.allTags
                    : (data?.tags ?? []);

        const nowMs = Date.now();
        const formattedItemTags = rawItemTags.map((t) => {
            let label = t.name;
            if (t.end_date) {
                const endMs = new Date(String(t.end_date).replace(" ", "T")).getTime();
                if (!isNaN(endMs) && endMs < nowMs) {
                    label = `${t.name} (Campaña expirada)`;
                }
            } else if (t.start_date) {
                const startMs = new Date(String(t.start_date).replace(" ", "T")).getTime();
                if (!isNaN(startMs) && startMs > nowMs) {
                    label = `${t.name} (Campaña programada)`;
                }
            }
            return { ...t, display_name: label };
        });

        SetSelectValue(tagsRef.current, formattedItemTags, "id", "display_name");

        if (bannerRef.current) bannerRef.current.value = null;
        if (imageRef.current) imageRef.current.value = null;

        if (bannerRef.image)
            bannerRef.image.src = data?.banner
                ? `/storage/images/item/${data.banner}`
                : "";
        if (imageRef.image)
            imageRef.image.src = data?.image
                ? `/storage/images/item/${data.image}`
                : "";
        if (textureRef.image)
            textureRef.image.src = data?.texture
                ? `/storage/images/item/${data.texture}`
                : "";

        if (descriptionRef.editor)
            descriptionRef.editor.root.innerHTML = data?.description ?? "";

        // Cargar PDFs existentes
        if (data?.pdf && Array.isArray(data.pdf)) {
            const existingPdfs = data.pdf.map((pdf) => ({
                url: pdf.url ? `/storage/images/item/${pdf.url}` : pdf,
                name: pdf.name || "Documento.pdf",
                order: pdf.order || 0,
            }));
            setPdfs(existingPdfs);
        } else {
            setPdfs([]);
        }

        // Cargar videos existentes
        if (data?.linkvideo && Array.isArray(data.linkvideo)) {
            setVideos(
                data.linkvideo.map((video) => ({
                    url: video.url || video,
                    order: video.order || 0,
                    item_id: video.item_id || null,
                    item_name: video.item_name || null,
                    item_image: video.item_image || null,
                    item_price: video.item_price || null,
                    item_discount: video.item_discount || null,
                    item_final_price: video.item_final_price || null,
                    item_slug: video.item_slug || null,
                    product: video.item_id
                        ? {
                              id: video.item_id,
                              name: video.item_name,
                              image: video.item_image,
                              price: video.item_price,
                              discount: video.item_discount,
                              final_price: video.item_final_price,
                              slug: video.item_slug,
                          }
                        : null,
                })),
            );
        } else {
            setVideos([]);
        }
        if (videoUrlRef.current) videoUrlRef.current.value = "";
        if (videoItemRef.current) {
            $(videoItemRef.current).val(null).trigger("change");
        }
        setSelectedVideoProduct(null);

        // Cargar las imágenes de la galería
        if (data?.images) {
            const existingImages = data.images.map((img) => ({
                id: img.id,
                url: `/storage/images/item/${img.url}`,
            }));
            setGallery(existingImages);
        } else {
            setGallery([]);
        }

        if (data?.specifications && Array.isArray(data.specifications)) {
            setMainSpecifications(
                data.specifications
                    .filter((spec) => spec.type?.toLowerCase() === "principal")
                    .map((spec) => ({
                        type: "principal",
                        title: spec.title || "",
                        description: spec.description || "",
                    })),
            );
            setTechnicalSpecifications(
                data.specifications
                    .filter((spec) => spec.type?.toLowerCase() !== "principal")
                    .map((spec) => ({
                        type: spec.type || "tecnica",
                        title: spec.title || "",
                        description: spec.description || "",
                    })),
            );
        } else {
            setMainSpecifications([]);
            setTechnicalSpecifications([]);
        }

        setIsMaster(Boolean(data?.is_master));
        setIsStockUnlimited(Boolean(data?.stock_unlimited));

        if (fileCatalogoGeneralRef.current)
            fileCatalogoGeneralRef.current.checked = Boolean(
                data?.file_catalogo_general,
            );

        // Nuevos campos
        setFeatures(
            data?.features?.map((f) =>
                typeof f === "object" ? f : { feature: f },
            ) || [],
        );
        if (stockRef.current) stockRef.current.value = data?.stock ?? 0;

        // Cargar amenidades seleccionadas
        SetSelectValue(
            amenitiesRef.current,
            data?.amenities ?? [],
            "id",
            "name",
        );

        // Cargar aplicaciones seleccionadas
        if (data?.applications && Array.isArray(data.applications)) {
            const applicationsIds = data.applications.map((a) => a.id || a);
            setSelectedApplications(applicationsIds);
            setTimeout(() => {
                $(applicationsRef.current)
                    .val(applicationsIds)
                    .trigger("change");
            }, 100);
        } else {
            setSelectedApplications([]);
            setTimeout(() => {
                $(applicationsRef.current).val([]).trigger("change");
            }, 100);
        }

        // Cargar atributos del item con sus valores
        if (data?.attributes && Array.isArray(data.attributes)) {
            const attrs = data.attributes.map((attr) => ({
                attribute_id: attr.id,
                value: attr.pivot?.value || "",
                attribute: attr,
            }));
            setItemAttributes(attrs);
        } else {
            setItemAttributes([]);
        }

        if (data?.id) {
            itemsRest.getManualRelated(data.id).then((related) => {
                setSelectedManualRelated(related || []);
                setTimeout(() => {
                    if (manualRelatedRef.current) {
                        $(manualRelatedRef.current).val((related || []).map(r => r.id)).trigger('change');
                    }
                }, 100);
            });
        } else {
            setSelectedManualRelated([]);
            setTimeout(() => {
                if (manualRelatedRef.current) {
                    $(manualRelatedRef.current).val([]).trigger('change');
                }
            }, 100);
        }

        // Reset delete flags using direct references - only when opening modal
        if (bannerRef.deleteRef) bannerRef.deleteRef.value = "";
        if (imageRef.deleteRef) imageRef.deleteRef.value = "";
        if (textureRef.deleteRef) textureRef.deleteRef.value = "";

        // Reset variant generation states (but not isMaster, which is set above based on data)

        $(modalRef.current).modal("show");
    };

    const onModalSubmit = async (e) => {
        e.preventDefault();

        // Limpia características vacías
        const cleanFeatures = features.filter((f) => {
            if (typeof f === "string") return f.trim() !== "";
            if (typeof f === "object") return f.feature?.trim() !== "";
            return false;
        });

        // Limpia y combina especificaciones principales y técnicas
        const cleanMainSpecs = mainSpecifications
            .filter(
                (s) =>
                    (s.title && s.title.trim() !== "") ||
                    (s.description && s.description.trim() !== ""),
            )
            .map((s) => ({ ...s, type: "principal" }));

        const cleanTechSpecs = technicalSpecifications
            .filter(
                (s) =>
                    (s.title && s.title.trim() !== "") ||
                    (s.description && s.description.trim() !== ""),
            )
            .map((s) => ({ ...s, type: "tecnica" }));

        const cleanSpecs = [...cleanMainSpecs, ...cleanTechSpecs];

        const request = {
            id: idRef.current?.value || undefined,
            category_id: categoryRef.current?.value,
            secondary_categories: $(secondaryCategoriesRef.current).val() || [],
            collection_id: collectionRef.current?.value || null,
            subcategory_id: subcategoryRef.current?.value,
            secondary_subcategories: $(secondarySubcategoriesRef.current).val() || [],
            brand_id: brandRef.current?.value,
            badge_id: (Array.isArray($(badgeRef.current).val()) ? $(badgeRef.current).val()[0] : $(badgeRef.current).val()) || null,
            badges: $(badgeRef.current).val() || [],
            name: nameRef.current?.value,
            sku: skuRef.current?.value,
            color: colorRef.current?.value || "",
            color_type: colorType || "single",
            color_hex: colorType === "texture" ? "" : (colorHex || ""),
            color_hex_secondary: colorType === "double" ? (colorHexSecondary || "") : "",
            size: sizeRef.current?.value,
            summary: summaryRef.current?.value,
            price: priceRef.current?.value || 0,
            price_usd: priceUsdRef.current?.value !== "" && priceUsdRef.current?.value !== undefined ? parseFloat(priceUsdRef.current.value) : null,
            provider_price: providerPriceRef.current?.value || 0,
            discount: discountRef.current?.value || 0,
            final_price_usd: finalPriceUsdRef.current?.value !== "" && finalPriceUsdRef.current?.value !== undefined ? parseFloat(finalPriceUsdRef.current.value) : null,
            tags: $(tagsRef.current).val(),
            description:
                descriptionRef.current?.value ||
                descriptionRef.editor?.root?.innerHTML ||
                "",
            stock: isStockUnlimited ? 0 : (stockRef.current?.value || 0),
            stock_unlimited: isStockUnlimited ? 1 : 0,
            agrupador: agrupadorRef.current?.value || "",
            meta_title: metaTitleRef.current?.value || "",
            meta_description: metaDescriptionRef.current?.value || "",
            meta_keywords: metaKeywordsRef.current?.value || "",
            faqs: productFaqs.filter(f => f.question?.trim() && f.answer?.trim()),
            features: cleanFeatures,
            specifications: cleanSpecs,
            weight: weightRef.current?.value || 0,
            store_id:
                storeRef.current?.value && storeRef.current?.value !== ""
                    ? storeRef.current?.value
                    : null,
            amenities: $(amenitiesRef.current).val() || [],
            applications: $(applicationsRef.current).val() || [],
            attributes: itemAttributes
                .filter((a) => a.attribute_id && a.value)
                .map((a) => ({
                    id: a.attribute_id,
                    value: a.value,
                })),

            is_master: isMaster,
            // Campos para clonación de imágenes
            clone_from_id: itemData?.clone_from_id || null,
            clone_image: itemData?.clone_image || null,
            clone_banner: itemData?.clone_banner || null,
            clone_texture: itemData?.clone_texture || null,
            file_catalogo_general:
                fileCatalogoGeneralRef.current?.checked || false,
        };

        const formData = new FormData();

        for (const key in request) {
            if (key === "features" || key === "specifications" || key === "faqs") {
                formData.append(key, JSON.stringify(request[key]));
            } else if (key === "tags") {
                // Asegurar que tags sea un array
                const tagsValue = request[key];
                if (Array.isArray(tagsValue)) {
                    if (tagsValue.length > 0) {
                        tagsValue.forEach((tag, index) => {
                            formData.append(`tags[${index}]`, tag);
                        });
                    } else {
                        formData.append("tags", JSON.stringify([]));
                    }
                } else if (tagsValue) {
                    // Si no es array pero tiene valor, convertir a array
                    formData.append("tags[0]", tagsValue);
                }
            } else if (key === "amenities") {
                // Enviar amenities como array de items individuales (como en Rooms.jsx)
                const amenitiesValue = request[key];
                if (Array.isArray(amenitiesValue)) {
                    if (amenitiesValue.length > 0) {
                        amenitiesValue.forEach((amenityId, index) => {
                            formData.append(`amenities[${index}]`, amenityId);
                        });
                    } else {
                        formData.append("amenities", JSON.stringify([]));
                    }
                }
            } else if (key === "secondary_categories" || key === "secondary_subcategories") {
                const arr = request[key];
                if (Array.isArray(arr)) {
                    if (arr.length > 0) {
                        arr.forEach((val, index) => {
                            formData.append(`${key}[${index}]`, val);
                        });
                    } else {
                        formData.append(key, JSON.stringify([]));
                    }
                }
            } else if (key === "applications") {
                // Enviar applications como array de items individuales
                const applicationsValue = request[key];
                if (Array.isArray(applicationsValue)) {
                    if (applicationsValue.length > 0) {
                        applicationsValue.forEach((applicationId, index) => {
                            formData.append(
                                `applications[${index}]`,
                                applicationId,
                            );
                        });
                    } else {
                        formData.append("applications", JSON.stringify([]));
                    }
                }
            } else if (key === "attributes") {
                // Enviar atributos como JSON con id y valor
                const attributesValue = request[key];
                if (Array.isArray(attributesValue)) {
                    formData.append(
                        "attributes",
                        JSON.stringify(attributesValue),
                    );
                }
            } else if (key === "variants_list") {
                if (request[key]) {
                    formData.append(key, JSON.stringify(request[key]));
                }
            } else if (key === "is_master") {
                formData.append(key, request[key] ? 1 : 0);
            } else if (
                key === "clone_from_id" ||
                key === "clone_image" ||
                key === "clone_banner" ||
                key === "clone_texture"
            ) {
                // Solo enviar campos de clonación si tienen valor real
                if (
                    request[key] &&
                    request[key] !== null &&
                    request[key] !== "null"
                ) {
                    formData.append(key, request[key]);
                }
            } else if (key === "id") {
                // Solo enviar id si tiene valor real (no undefined, null, o string vacío)
                if (
                    request[key] &&
                    request[key] !== "" &&
                    request[key] !== "undefined"
                ) {
                    formData.append(key, request[key]);
                }
            } else {
                const val = request[key];
                if (val === null || val === undefined || val === "null" || val === "undefined") {
                    formData.append(key, "");
                } else {
                    formData.append(key, val);
                }
            }
        }

        const image = imageRef.current.files[0];
        if (image) {
            formData.append("image", image);
        }
        const texture = textureRef.current.files[0];
        if (texture) {
            formData.append("texture", texture);
        }
        const banner = bannerRef.current.files[0];
        if (banner) {
            formData.append("banner", banner);
        }

        // Procesar PDFs (múltiples archivos)
        const pdfFiles = pdfs.filter((pdf) => !pdf.toDelete);
        let pdfIndex = 0;
        pdfFiles.forEach((pdf) => {
            if (pdf.file) {
                // Nuevo archivo PDF
                formData.append(`pdf[${pdfIndex}]`, pdf.file);
                pdfIndex++;
            }
        });

        // Enviar el orden de los PDFs
        const pdfOrder = pdfFiles.map((pdf, index) => ({
            index,
            order: index + 1,
            name: pdf.name || "Documento.pdf",
        }));
        if (pdfOrder.length > 0) {
            formData.append("pdf_order", JSON.stringify(pdfOrder));
        }

        // PDFs marcados para eliminar
        const deletedPdfs = pdfs
            .map((pdf, index) => (pdf.toDelete ? index : null))
            .filter((index) => index !== null);
        if (deletedPdfs.length > 0) {
            formData.append("deleted_pdfs", JSON.stringify(deletedPdfs));
        }

        // Procesar Videos (links con producto anexado)
        const videoLinks = videos.filter((video) => !video.toDelete);
        const videoData = videoLinks.map((video, index) => ({
            url: video.url,
            order: index + 1,
            item_id: video.item_id || video.product?.id || null,
            item_name: video.item_name || video.product?.name || null,
            item_image: video.item_image || video.product?.image || null,
            item_price: video.item_price || video.product?.price || null,
            item_discount: video.item_discount || video.product?.discount || null,
            item_final_price: video.item_final_price || video.product?.final_price || null,
            item_slug: video.item_slug || video.product?.slug || null,
        }));
        formData.append("linkvideo", JSON.stringify(videoData));

        // Videos marcados para eliminar
        const deletedVideos = videos
            .map((video, index) => (video.toDelete ? index : null))
            .filter((index) => index !== null);
        if (deletedVideos.length > 0) {
            formData.append("deleted_videos", JSON.stringify(deletedVideos));
        }

        if (bannerRef.getDeleteFlag && bannerRef.getDeleteFlag()) {
            formData.append("banner_delete", "DELETE");
        }

        if (imageRef.getDeleteFlag && imageRef.getDeleteFlag()) {
            formData.append("image_delete", "DELETE");
        }

        if (textureRef.getDeleteFlag && textureRef.getDeleteFlag()) {
            formData.append("texture_delete", "DELETE");
        }

        //TODO: Preparar los datos de la galería

        // Galería - Separar imágenes nuevas y existentes
        let galleryIndex = 0;
        let galleryIdsIndex = 0;

        // Crear array con el orden de las imágenes (solo las no marcadas para eliminar)
        const galleryOrder = [];

        gallery.forEach((img, index) => {
            if (!img.toDelete) {
                if (img.file) {
                    formData.append(`gallery[${galleryIndex}]`, img.file); // Imágenes nuevas
                    galleryOrder.push({ type: "new", index: galleryIndex });
                    galleryIndex++;
                } else {
                    formData.append(`gallery_ids[${galleryIdsIndex}]`, img.id); // IDs de imágenes existentes
                    galleryOrder.push({
                        type: "existing",
                        id: img.id,
                        index: galleryIdsIndex,
                    });
                    galleryIdsIndex++;
                }
            }
        });

        // Enviar el orden de la galería al backend
        if (galleryOrder.length > 0) {
            formData.append("gallery_order", JSON.stringify(galleryOrder));
        }

        const deletedImages = gallery
            .filter((img) => img.toDelete)
            .map((img) => img.id); // Mantener como UUID strings
        if (deletedImages.length > 0) {
            deletedImages.forEach((id, index) => {
                formData.append(`deleted_images[${index}]`, id); // Enviar cada ID por separado
            });
        }

        // Debug: Log all FormData entries
        for (let [key, value] of formData.entries()) {
            // console.log(`${key}: ${value}`);
        }

        // --- Agregar datos de Variantes ---
        if (isMaster) {
            formData.append("is_master", 1);
            if (isMaster) {
                formData.append("is_master", 1);
            }
        }

        const result = await itemsRest.save(formData);
        if (!result) return;

        // Guardar relaciones individuales
        const relatedIds = $(manualRelatedRef.current).val() || [];
        await itemsRest.syncRelatedItems(result.data?.id || result.id || idRef.current?.value, relatedIds);

        // Reset delete flags after successful save
        if (bannerRef.resetDeleteFlag) bannerRef.resetDeleteFlag();
        if (imageRef.resetDeleteFlag) imageRef.resetDeleteFlag();
        if (textureRef.resetDeleteFlag) textureRef.resetDeleteFlag();

        $(gridRef.current).dxDataGrid("instance").refresh();
        $(modalRef.current).modal("hide");
        setGallery([]);
        setPdfs([]);
        setVideos([]);
        setColorType("single");
        setColorHex("#000000");
        setColorHexSecondary("#ffffff");
        setTexturePreview(null);
    };

    const onVisibleChange = async ({ id, value }) => {
        const result = await itemsRest.boolean({ id, field: "visible", value });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onBooleanChange = async ({ id, field, value }) => {
        const result = await itemsRest.boolean({ id, field, value });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    const onDeleteClicked = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: "Eliminar item",
            text: "¿Estás seguro de eliminar este item?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
        });
        if (!isConfirmed) return;
        const result = await itemsRest.delete(id);
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

    // Función para clonar item - Abre el modal con los datos pero sin ID para crear uno nuevo
    const onCloneClicked = (data) => {
        // Crear una copia de los datos sin el ID pero guardando referencia al original
        const clonedData = {
            ...data,
            id: null, // Sin ID para que se cree como nuevo
            name: data.name + " (Copia)",
            sku: data.sku ? data.sku + "-COPY" : "",
            // Guardar referencia al item original para copiar imágenes
            clone_from_id: data.id,
            clone_image: data.image,
            clone_banner: data.banner,
            clone_texture: data.texture,
        };

        // Abrir el modal con los datos clonados
        onModalOpen(clonedData);
    };

    // Función para manejar el reordering remoto
    const onReorder = async (e) => {
        const newOrderIndex = e.toIndex;
        try {
            const result = await itemsRest.reorder(
                e.itemData.id,
                newOrderIndex,
            );
            if (result) {
                $(gridRef.current).dxDataGrid("instance").refresh();
            }
        } catch (error) {
            console.error("Error reordering item:", error);
        }
    };

    const [features, setFeatures] = useState([]); // Características
    const [mainSpecifications, setMainSpecifications] = useState([]); // Especificaciones Principales
    const [technicalSpecifications, setTechnicalSpecifications] = useState([]); // Especificaciones Técnicas

    const [showImportModal, setShowImportModal] = useState(false);
    const modalImportRef = useRef();
    const onModalImportOpen = () => {
        $(modalImportRef.current).modal("show");
    };

    const onExportItems = async () => {
        try {
            // Mostrar loader
            Swal.fire({
                title: "Exportando items...",
                text: "Por favor espere",
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                },
            });

            // Usar el método exportData de ItemsRest
            await itemsRest.exportData();

            Swal.fire({
                icon: "success",
                title: "Exportación exitosa",
                text: "El archivo se ha descargado correctamente",
                timer: 2000,
            });
        } catch (error) {
            console.error("Error al exportar:", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text:
                    error.message ||
                    "No se pudo exportar los items. Por favor intente nuevamente.",
            });
        }
    };

    const onManageVariants = (item) => {
        setMasterItemForVariants(item);
        setShowVariantsManager(true);
    };

    const onUploadCatalog = async () => {
        const currentCatalogUrl =
            generals.find((g) => g.correlative === "items.file_catalogo_url")
                ?.description || "";

        const hasCatalog = !!currentCatalogUrl;

        const {
            value: result,
            isDismissed,
            isDenied,
        } = await Swal.fire({
            title: "Catálogo General",
            showCancelButton: true,
            confirmButtonText: "Guardar",
            cancelButtonText: "Cancelar",
            showDenyButton: hasCatalog,
            denyButtonText:
                '<i class="fas fa-trash me-1"></i> Eliminar Catálogo',
            denyButtonColor: "#dc3545",
            html: `
                <div class="text-start">
                    <label class="form-label fw-semibold mb-1">URL del Catálogo (Link)</label>
                    <input
                        id="swal-catalog-url"
                        type="text"
                        class="swal2-input mx-0 w-100"
                        placeholder="https://ejemplo.com/catalogo.pdf"
                        value="${currentCatalogUrl.replace(/"/g, "&quot;")}"
                    />
                    <p class="text-sm text-muted mt-2 mb-2">Ingresa un <b>link externo</b> o carga tu catálogo en el repositorio. Deja el campo <b>vacío</b> y guarda para eliminar.</p>
                    <div class="bg-light p-2 rounded border" style="font-size:14px;">
                        <p class="fw-bold text-dark text-uppercase mb-1" style="font-size:16px;">Instrucciones para el repositorio:</p>
                        <ol class="text-muted ps-3 mb-0">
                            <li class="mb-1">Clic en <b>"Abrir Repositorio"</b> abajo.</li>
                            <li class="mb-1">Sube tu archivo PDF o documento.</li>
                            <li class="mb-1">Clic en el icono de enlace <i class="fas fa-link"></i> de tu archivo.</li>
                            <li>Selecciona <b>"Copiar enlace"</b> y pégalo arriba.</li>
                        </ol>
                    </div>
                </div>
            `,
            footer: '<button type="button" class="btn btn-primary w-100" onclick="window.open(\'/admin/repository\', \'_blank\')"><i class="fas fa-plus me-2"></i> Abrir Repositorio</button>',
            preConfirm: () => {
                return document.getElementById("swal-catalog-url")?.value ?? "";
            },
        });

        // Si el usuario canceló (X o botón Cancelar), no hacer nada
        if (isDismissed) return;

        // Si pulsó "Eliminar Catálogo" → pedir confirmación
        if (isDenied) {
            const { isConfirmed: confirmDelete } = await Swal.fire({
                title: "¿Eliminar catálogo?",
                text: "Se eliminará el enlace al catálogo general. El archivo en el repositorio no se borrará.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Sí, eliminar",
                cancelButtonText: "Cancelar",
                confirmButtonColor: "#dc3545",
            });
            if (!confirmDelete) return;
        }

        // isDenied → vaciar URL; isConfirmed → usar el valor del input (puede ser "")
        const urlToSave = isDenied ? "" : (result ?? "");

        try {
            // Mostrar un loader mientras guarda
            Swal.fire({
                title: urlToSave
                    ? "Guardando catálogo..."
                    : "Eliminando catálogo...",
                didOpen: () => Swal.showLoading(),
                allowOutsideClick: false,
            });

            const dataToSend = [
                {
                    correlative: "items.file_catalogo_url",
                    name: "URL del Catálogo General en Productos",
                    description: urlToSave,
                },
            ];

            // Forzar el guardado usando fetch directo para asegurar Content-Type
            const response = await fetch("/api/admin/generals", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Xsrf-Token": decodeURIComponent(
                        document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] || "",
                    ),
                },
                body: JSON.stringify(dataToSend),
            });

            if (response.ok) {
                Swal.fire({
                    icon: "success",
                    title: "Éxito",
                    text: urlToSave
                        ? "Catálogo guardado correctamente"
                        : "Catálogo eliminado correctamente",
                    timer: 1500,
                    showConfirmButton: false,
                }).then(() => {
                    location.reload();
                });
            } else {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || "Error en el servidor");
            }
        } catch (error) {
            console.error("Error saving catalog:", error);
            Swal.fire(
                "Error",
                "No se pudo procesar la solicitud: " + error.message,
                "error",
            );
        }
    };

    const refreshGrid = () => {
        try {
            if (gridRef.current) {
                // Try to find jQuery with DevExtreme plugin
                const jq = window.$ || window.jQuery || $;
                if (
                    jq &&
                    typeof jq(gridRef.current).dxDataGrid === "function"
                ) {
                    jq(gridRef.current).dxDataGrid("instance").refresh();
                }
            }
        } catch (e) {
            console.warn("Grid refresh failed", e);
        }
    };

    return (
        <>
            <Table
                gridRef={gridRef}
                title="Items"
                rest={itemsRest}
                withRelations="images,specifications,tags,allTags,badges,applications,attributes,subcategory"
                toolBar={(container) => {
                    Fillable.has("items", "file_catalogo_general") &&
                        container.unshift({
                            widget: "dxButton",
                            location: "after",
                            options: {
                                icon: "upload",
                                text: "Subir Catálogo",
                                hint: "Subir Catálogo (Link)",
                                onClick: () => onUploadCatalog(),
                            },
                        });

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
                            text: "Agregar",
                            hint: "Agregar",
                            onClick: () => onModalOpen(),
                        },
                    });
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "upload",
                            text: "Importar Datos",
                            hint: "Importar Datos",
                            onClick: () => onModalImportOpen(),
                        },
                    });
                    container.unshift({
                        widget: "dxButton",
                        location: "after",
                        options: {
                            icon: "download",
                            text: "Exportar Items",
                            hint: "Exportar Items (Formato Excel)",
                            onClick: () => onExportItems(),
                        },
                    });
                }}
                exportable={true}
                exportableName="Items"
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
                    Fillable.has("items", "category_id") && {
                        dataField: "category.name",
                        caption: "Categoría",
                        width: "120px",
                        cellTemplate: (container, { data }) => {
                            container.html(
                                renderToString(
                                    <>
                                        <b className="d-block fst-italic text-muted">
                                            {data.collection?.name}
                                        </b>
                                        <b className="d-block">
                                            {data.category?.name}
                                        </b>
                                        <small className="text-muted">
                                            {data.subcategory?.name}
                                        </small>
                                    </>,
                                ),
                            );
                        },
                    },
                    Fillable.has("items", "subcategory_id") && {
                        dataField: "subcategory.name",
                        caption: "Subcategoría",
                        visible: false,
                    },
                    Fillable.has("items", "brand_id") && {
                        dataField: "brand.name",
                        caption: "Marca",
                        width: "120px",
                    },
                    Fillable.has("items", "badge_id") && {
                        dataField: "badges",
                        caption: "Badges",
                        width: "160px",
                        cellTemplate: (container, { data }) => {
                            $(container).empty();
                            const list = (data.badges && data.badges.length > 0)
                                ? data.badges
                                : (data.badge ? [data.badge] : []);
                            if (list.length > 0) {
                                ReactAppend(
                                    container,
                                    <div className="d-flex flex-wrap gap-1">
                                        {list.map((b, idx) => (
                                            <span
                                                key={idx}
                                                style={{
                                                    backgroundColor: b.background_color || '#FCE7F3',
                                                    color: b.text_color || '#E11D48',
                                                    padding: '2px 7px',
                                                    borderRadius: '4px',
                                                    fontSize: '11px',
                                                    fontWeight: 600,
                                                    display: 'inline-block',
                                                    fontFamily: "'Epilogue', sans-serif"
                                                }}
                                            >
                                                {b.name}
                                            </span>
                                        ))}
                                    </div>
                                );
                            } else {
                                ReactAppend(container, <span className="text-muted small">-</span>);
                            }
                        }
                    },
                    {
                        dataField: "name",
                        caption: "Nombre",
                        minWidth: "300px",
                        cellTemplate: (container, { data }) => {
                            const truncateWords = (text, maxWords) => {
                                if (!text) return "";
                                const words = text.split(" ");
                                if (words.length > maxWords) {
                                    return (
                                        words.slice(0, maxWords).join(" ") +
                                        "..."
                                    );
                                }
                                return text;
                            };

                            const truncatedSummary = truncateWords(
                                data.summary,
                                12,
                            );

                            container.html(
                                renderToString(
                                    <>
                                        <b>{data.name}</b>
                                        <br />
                                        <span>{truncatedSummary}</span>
                                    </>,
                                ),
                            );
                        },
                    },
                    Fillable.has("items", "sku") && {
                        dataField: "sku",
                        caption: "SKU",
                        width: "120px",
                    },
                    Fillable.has("items", "final_price") && {
                        dataField: "final_price",
                        caption: "Precio",
                        dataType: "number",
                        width: "75px",
                        cellTemplate: (container, { data }) => {
                            container.html(
                                renderToString(
                                    <>
                                        {data.discount > 0 && (
                                            <small
                                                className="d-block text-muted"
                                                style={{
                                                    textDecoration:
                                                        "line-through",
                                                }}
                                            >
                                                {CurrencySymbol()}{" "}
                                                {Number2Currency(data.price)}
                                            </small>
                                        )}
                                        <span>
                                            {CurrencySymbol()}{" "}
                                            {Number2Currency(
                                                data.discount > 0
                                                    ? data.discount
                                                    : data.price,
                                            )}
                                        </span>
                                    </>,
                                ),
                            );
                        },
                    },
                    Fillable.has("items", "provider_price") && {
                        dataField: "provider_price",
                        caption: "P. Proveedor",
                        dataType: "number",
                        width: "85px",
                        cellTemplate: (container, { data }) => {
                            container.html(
                                renderToString(
                                    <div className="text-start">
                                        <small
                                            className="text-muted d-block"
                                            style={{ fontSize: "10px" }}
                                        >
                                            Costo Prov.
                                        </small>
                                        <span className="text-muted small">
                                            {CurrencySymbol()}{" "}
                                            {Number2Currency(
                                                data.provider_price || 0,
                                            )}
                                        </span>
                                    </div>,
                                ),
                            );
                        },
                    },

                    Fillable.has("items", "weight") && {
                        dataField: "weight",
                        caption: "Peso",
                        dataType: "number",
                        width: "75px",
                    },
                    Fillable.has("items", "stock") && {
                        dataField: "stock",
                        caption: "Stock",
                        dataType: "number",
                        width: "85px",
                        cellTemplate: (container, { data }) => {
                            const isUnlimited =
                                data.stock_unlimited === 1 ||
                                data.stock_unlimited === "1" ||
                                data.stock_unlimited === true;
                            container.html(
                                renderToString(
                                    <span className={isUnlimited ? "badge bg-info-subtle text-info border border-info" : "fw-bold"}>
                                        {isUnlimited ? "Ilimitado" : (data.stock ?? 0)}
                                    </span>,
                                ),
                            );
                        },
                    },
                    Fillable.has("items", "stock_unlimited") && {
                        dataField: "stock_unlimited",
                        caption: "Stock Ilimitado",
                        dataType: "boolean",
                        width: "115px",
                        cellTemplate: (container, { data }) => {
                            const isUnlimited =
                                data.stock_unlimited === 1 ||
                                data.stock_unlimited === "1" ||
                                data.stock_unlimited === true;
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={isUnlimited}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "stock_unlimited",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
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
                                    src={`/storage/images/item/${data.image}`}
                                    style={{
                                        width: "80px",
                                        height: "48px",
                                        objectFit: "contain",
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
                    Fillable.has("items", "banner") && {
                        dataField: "banner",
                        caption: "Imagen Banner",
                        width: "90px",
                        allowFiltering: false,
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <img
                                    src={`/storage/images/item/${data.banner}`}
                                    style={{
                                        width: "80px",
                                        height: "48px",
                                        objectFit: "contain",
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
                    Fillable.has("items", "provider_id") && {
                        dataField: "provider.name",
                        caption: "Proveedor",
                        width: "120px",
                        cellTemplate: (container, { data }) => {
                            container.html(
                                renderToString(
                                    <span
                                        className={
                                            data.provider
                                                ? "text-primary fw-bold"
                                                : "text-muted small"
                                        }
                                    >
                                        {data.provider
                                            ? data.provider.name
                                            : "Sistema"}
                                    </span>,
                                ),
                            );
                        },
                    },
                    Fillable.has("items", "review_status") && {
                        dataField: "review_status",
                        caption: "Revisión",
                        width: "100px",
                        cellTemplate: (container, { data }) => {
                            const status = data.review_status || "approved";
                            const labels = {
                                pending: "Pendiente",
                                approved: "Aprobado",
                                rejected: "Rechazado",
                            };
                            const classNames = {
                                pending: "bg-warning",
                                approved: "bg-success",
                                rejected: "bg-danger",
                            };

                            ReactAppend(
                                container,
                                <select
                                    className={`badge ${classNames[status]} border-0 rounded-pill cursor-pointer text-center px-2`}
                                    value={status}
                                    onChange={(e) =>
                                        handleStatusChange(
                                            data.id,
                                            e.target.value,
                                        )
                                    }
                                    style={{
                                        cursor: "pointer",
                                        appearance: "none",
                                        WebkitAppearance: "none",
                                        minWidth: "90px",
                                    }}
                                >
                                    <option
                                        value="approved"
                                        className="bg-white text-dark"
                                    >
                                        Aprobado
                                    </option>
                                    <option
                                        value="pending"
                                        className="bg-white text-dark"
                                    >
                                        Pendiente
                                    </option>
                                    <option
                                        value="rejected"
                                        className="bg-white text-dark"
                                    >
                                        Rechazado
                                    </option>
                                </select>,
                            );
                        },
                    },
                    Fillable.has("items", "is_new") && {
                        dataField: "is_new",
                        caption: "Nuevo",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const is_newValue =
                                data.is_new === 1 ||
                                data.is_new === "1" ||
                                data.is_new === true;
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={is_newValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_new",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "offering") && {
                        dataField: "offering",
                        caption: "En oferta",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const offeringValue =
                                data.offering === 1 ||
                                data.offering === "1" ||
                                data.offering === true;
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={offeringValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "offering",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "recommended") && {
                        dataField: "recommended",
                        caption: "Recomendado",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const recommendedValue =
                                data.recommended === 1 ||
                                data.recommended === "1" ||
                                data.recommended === true;
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={recommendedValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "recommended",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "featured") && {
                        dataField: "featured",
                        caption: "Destacado",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const featuredValue =
                                data.featured === 1 ||
                                data.featured === "1" ||
                                data.featured === true;

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={featuredValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "featured",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "views") && {
                        dataField: "views",
                        caption: "Vistas",
                        dataType: "number",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const viewCount = data.views || 0;
                            container.html(
                                renderToString(
                                    <div className="text-center">
                                        <i className="fas fa-eye text-primary me-1"></i>
                                        <span className="fw-bold">
                                            {viewCount.toLocaleString()}
                                        </span>
                                    </div>,
                                ),
                            );
                        },
                    },

                    Fillable.has("items", "most_view") && {
                        dataField: "most_view",
                        caption: "Más visto",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            const mostViewValue =
                                data.most_view === 1 ||
                                data.most_view === "1" ||
                                data.most_view === true;

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={mostViewValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "most_view",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "is_detail") && {
                        dataField: "is_detail",
                        caption: "Con Detalle",
                        dataType: "boolean",
                        width: "90px",
                        cellTemplate: (container, { data }) => {
                            const isDetailValue =
                                data.is_detail === 1 ||
                                data.is_detail === "1" ||
                                data.is_detail === true;

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={isDetailValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_detail",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "sold_out") && {
                        dataField: "sold_out",
                        caption: "Agotado",
                        dataType: "boolean",
                        width: "85px",
                        cellTemplate: (container, { data }) => {
                            const soldOutValue =
                                data.sold_out === 1 ||
                                data.sold_out === "1" ||
                                data.sold_out === true;

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={soldOutValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "sold_out",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "visible") && {
                        dataField: "visible",
                        caption: "Visible",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.visible}
                                    onChange={(e) =>
                                        onVisibleChange({
                                            id: data.id,
                                            value: e.target.checked,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "is_taxable") && {
                        dataField: "is_taxable",
                        caption: "¿Incluye IGV?",
                        dataType: "boolean",
                        width: "100px",
                        cellTemplate: (container, { data }) => {
                            const isTaxableValue =
                                data.is_taxable === 1 ||
                                data.is_taxable === "1" ||
                                data.is_taxable === true;

                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={isTaxableValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_taxable",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "is_master") && {
                        dataField: "is_master",
                        caption: "Master",
                        dataType: "boolean",
                        width: "80px",
                        cellTemplate: (container, { data }) => {
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={data.is_master}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "is_master",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />,
                            );
                        },
                    },
                    Fillable.has("items", "agrupador") && {
                        dataField: "agrupador",
                        caption: "Agrupador",
                        width: "150px",
                    },
                    {
                        caption: "Acciones",
                        width: "160px",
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
                            if (
                                data.is_master &&
                                Fillable.has("items", "is_master")
                            ) {
                                container.append(
                                    DxButton({
                                        className:
                                            "btn btn-xs btn-soft-warning",
                                        title: "Gestionar Variantes",
                                        icon: "fa fa-layer-group",
                                        onClick: () => onManageVariants(data),
                                    }),
                                );
                            }
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-info",
                                    title: "Clonar",
                                    icon: "fa fa-clone",
                                    onClick: () => onCloneClicked(data),
                                }),
                            );
                            container.append(
                                DxButton({
                                    className: "btn btn-xs btn-soft-success",
                                    title: "Ver producto",
                                    icon: "fa fa-eye",
                                    onClick: () =>
                                        window.open(
                                            `/product/${data.slug || data.id}`,
                                            "_blank",
                                        ),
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
                title={isEditing ? "Editar item" : "Agregar item"}
                onSubmit={onModalSubmit}
                size="xl"
            >
                <div id="principal-container">
                    <input ref={idRef} type="hidden" />

                    {/* Sistema de Pestañas */}
                    <ul
                        className="nav nav-pills nav-justified mb-4"
                        role="tablist"
                        style={{
                            backgroundColor: "#f8f9fa",
                            borderRadius: "8px",
                            padding: "4px",
                            border: "1px solid #e9ecef",
                        }}
                    >
                        <li className="nav-item" role="presentation">
                            <button
                                className="nav-link active"
                                id="basic-info-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#basic-info"
                                type="button"
                                role="tab"
                                aria-controls="basic-info"
                                aria-selected="true"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-info-circle me-2"></i>
                                Información Básica
                            </button>
                        </li>
                        {
                            /* Condicional para mostrar tab de Precios solo si es necesario */
                            (Fillable.has("items", "price") ||
                                Fillable.has("items", "stock")) && (
                                <li className="nav-item" role="presentation">
                                    <button
                                        className="nav-link"
                                        id="pricing-tab"
                                        data-bs-toggle="pill"
                                        data-bs-target="#pricing"
                                        type="button"
                                        role="tab"
                                        aria-controls="pricing"
                                        aria-selected="false"
                                        style={{
                                            borderRadius: "6px",
                                            fontWeight: "500",
                                            transition: "all 0.3s ease",
                                        }}
                                    >
                                        <i className="fas fa-dollar-sign me-2"></i>
                                        Precios y Stock
                                    </button>
                                </li>
                            )
                        }{" "}
                        <li className="nav-item" role="presentation">
                            <button
                                className="nav-link"
                                id="multimedia-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#multimedia"
                                type="button"
                                role="tab"
                                aria-controls="multimedia"
                                aria-selected="false"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-images me-2"></i>
                                Multimedia
                            </button>
                        </li>
                        <li
                            className="nav-item"
                            role="presentation"
                            hidden={
                                !Fillable.has("items", "is_features") &&
                                !Fillable.has("items", "is_specifications") &&
                                !Fillable.has("items", "is_attributes") &&
                                !Fillable.has("items", "is_applications") &&
                                !Fillable.has("items", "is_amenities")
                            }
                        >
                            <button
                                className="nav-link"
                                id="features-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#features"
                                type="button"
                                role="tab"
                                aria-controls="features"
                                aria-selected="false"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-list-ul me-2"></i>
                                Características
                            </button>
                        </li>
                        <li className="nav-item" role="presentation" hidden={!Fillable.has("items", "is_custom_relations")}>
                            <button
                                className="nav-link"
                                id="related-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#related"
                                type="button"
                                role="tab"
                                aria-controls="related"
                                aria-selected="false"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-link me-2"></i>
                                Relacionados
                            </button>
                        </li>
                        <li className="nav-item" role="presentation">
                            <button
                                className="nav-link text-start"
                                id="seo-tab"
                                data-bs-toggle="pill"
                                data-bs-target="#seo"
                                type="button"
                                role="tab"
                                aria-controls="seo"
                                aria-selected="false"
                                style={{
                                    borderRadius: "6px",
                                    fontWeight: "500",
                                    transition: "all 0.3s ease",
                                }}
                            >
                                <i className="fas fa-search me-2"></i>
                                SEO
                            </button>
                        </li>
                    </ul>

                    {/* Contenido de las Pestañas */}
                    <div className="tab-content">
                        {/* Pestaña: SEO */}
                        <div
                            className="tab-pane fade"
                            id="seo"
                            role="tabpanel"
                            aria-labelledby="seo-tab"
                        >
                            <div className="card border-0 shadow-sm">
                                <div className="card-header">
                                    <h6 className="mb-0">
                                        <i className="fas fa-search me-2"></i>
                                        Optimización para Buscadores (SEO)
                                    </h6>
                                </div>
                                <div className="card-body">
                                    <div className="row g-3">
                                        <div className="col-12">
                                            <div className="form-group mb-3">
                                                <label className="form-label text-muted fw-semibold">
                                                    Título SEO (Meta Title)
                                                </label>
                                                <input
                                                    type="text"
                                                    ref={metaTitleRef}
                                                    className="form-control form-control-sm"
                                                    placeholder="Ej: Zapatillas Deportivas Nike - Comprar Online"
                                                    maxLength={70}
                                                />
                                                <small className="text-muted d-block mt-1">Recomendado: Máx 60-70 caracteres. Si se deja vacío, usará el nombre del producto.</small>
                                            </div>
                                        </div>
                                        <div className="col-12">
                                            <div className="form-group mb-3">
                                                <label className="form-label text-muted fw-semibold">
                                                    Descripción SEO (Meta Description)
                                                </label>
                                                <textarea
                                                    ref={metaDescriptionRef}
                                                    className="form-control form-control-sm"
                                                    rows="3"
                                                    placeholder="Breve resumen del producto que aparecerá en los resultados de Google..."
                                                    maxLength={160}
                                                ></textarea>
                                                <small className="text-muted d-block mt-1">Recomendado: Entre 150-160 caracteres. Atrae a los clientes a hacer clic.</small>
                                            </div>
                                        </div>
                                        <div className="col-12">
                                            <div className="form-group">
                                                <label className="form-label text-muted fw-semibold">
                                                    Palabras Clave (Meta Keywords)
                                                </label>
                                                <input
                                                    type="text"
                                                    ref={metaKeywordsRef}
                                                    className="form-control form-control-sm"
                                                    placeholder="zapatillas, nike, deporte, correr (separadas por comas)"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* FAQs del Producto */}
                            <div className="card border-0 shadow-sm mt-3">
                                <div className="card-header d-flex justify-content-between align-items-center">
                                    <h6 className="mb-0">
                                        <i className="fas fa-question-circle me-2"></i>
                                        Preguntas Frecuentes del Producto (FAQ Schema)
                                    </h6>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => setProductFaqs(prev => [...prev, { question: '', answer: '' }])}
                                    >
                                        <i className="fas fa-plus me-1"></i> Añadir Pregunta
                                    </button>
                                </div>
                                <div className="card-body">
                                    <div className="alert alert-info mb-3 py-2">
                                        <i className="fas fa-info-circle me-2"></i>
                                        Estas preguntas aparecerán en el <strong>Schema FAQPage</strong> de este producto en Google. Si no defines ninguna, se usarán las preguntas globales del módulo FAQs.
                                    </div>
                                    {productFaqs.length === 0 && (
                                        <div className="text-center py-4 text-muted">
                                            <i className="fas fa-question-circle d-block mb-2" style={{ fontSize: '2rem', opacity: 0.3 }}></i>
                                            <small>Sin FAQs específicas. Se usarán los FAQs globales del sitio.</small>
                                        </div>
                                    )}
                                    {productFaqs.map((faq, idx) => (
                                        <div key={idx} className="border rounded p-3 mb-3 position-relative" style={{ background: '#f8f9fa' }}>
                                            <button
                                                type="button"
                                                className="btn btn-xs btn-soft-danger position-absolute"
                                                style={{ top: '8px', right: '8px' }}
                                                onClick={() => setProductFaqs(prev => prev.filter((_, i) => i !== idx))}
                                                title="Eliminar pregunta"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                            <div className="mb-2">
                                                <label className="form-label text-muted fw-semibold small mb-1">
                                                    Pregunta #{idx + 1}
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Ej: ¿Cuál es el material de este producto?"
                                                    value={faq.question}
                                                    onChange={e => {
                                                        const updated = [...productFaqs];
                                                        updated[idx] = { ...updated[idx], question: e.target.value };
                                                        setProductFaqs(updated);
                                                    }}
                                                />
                                            </div>
                                            <div>
                                                <label className="form-label text-muted fw-semibold small mb-1">
                                                    Respuesta
                                                </label>
                                                <textarea
                                                    className="form-control form-control-sm"
                                                    rows="2"
                                                    placeholder="Escribe la respuesta clara y detallada..."
                                                    value={faq.answer}
                                                    onChange={e => {
                                                        const updated = [...productFaqs];
                                                        updated[idx] = { ...updated[idx], answer: e.target.value };
                                                        setProductFaqs(updated);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Pestaña: Información Básica */}
                        <div
                            className="tab-pane fade show active"
                            id="basic-info"
                            role="tabpanel"
                            aria-labelledby="basic-info-tab"
                        >
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="card border-0 shadow-sm h-100">
                                        <div className="card-header">
                                            <h6 className="mb-0">
                                                <i className="fas fa-tag me-2"></i>
                                                Identificación
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            {Fillable.has(
                                                "items",
                                                "is_master",
                                            ) && (
                                                    <div className="mb-3">
                                                        <SwitchFormGroup
                                                            label="Tiene Variantes"
                                                            checked={isMaster}
                                                            onChange={(e) =>
                                                                setIsMaster(
                                                                    e.target
                                                                        .checked,
                                                                )
                                                            }
                                                        />
                                                        <small className="text-muted d-block mt-1">
                                                            Activa esta opción para
                                                            generar múltiples
                                                            variantes (talla, color,
                                                            etc.) de este producto.
                                                        </small>
                                                    </div>
                                                )}
                                            <InputFormGroup
                                                eRef={skuRef}
                                                label="SKU"
                                                required
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "sku",
                                                    )
                                                }
                                            />
                                            <InputFormGroup
                                                eRef={agrupadorRef}
                                                label="Código Agrupador"
                                                placeholder="UUID para agrupar variantes"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "agrupador",
                                                    )
                                                }
                                            />
                                            <InputFormGroup
                                                eRef={nameRef}
                                                label="Nombre del Producto"
                                                required
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "name",
                                                    )
                                                }
                                            />
                                            <div className="row">
                                                <div className="col-md-6">
                                                    <InputFormGroup
                                                        eRef={colorRef}
                                                        label="Nombre del color"
                                                        placeholder="Ej: Azul Marino, Rojo / Negro, Roble"
                                                        hidden={
                                                            !Fillable.has(
                                                                "items",
                                                                "color",
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <InputFormGroup
                                                        eRef={sizeRef}
                                                        label="Talla"
                                                        hidden={
                                                            !Fillable.has(
                                                                "items",
                                                                "size",
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <InputFormGroup
                                                        eRef={weightRef}
                                                        label="Peso"
                                                        hidden={
                                                            !Fillable.has(
                                                                "items",
                                                                "weight",
                                                            )
                                                        }
                                                    />
                                                </div>

                                                {/* Selector y Previsualizador de Muestra de Color / Swatch */}
                                                <div className="col-12 mt-2">
                                                    <div className="card border bg-light shadow-none mb-3">
                                                        <div className="card-body p-3">
                                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                                <label className="form-label fw-bold mb-0 text-dark d-flex align-items-center">
                                                                    <i className="fas fa-palette text-primary me-2"></i>
                                                                    Muestra de Color / Swatch para Cards
                                                                </label>
                                                                <span className="badge bg-secondary text-white font-monospace" style={{ fontSize: "11px" }}>
                                                                    Círculo en Card
                                                                </span>
                                                            </div>
                                                            <p className="text-muted small mb-2">
                                                                Elige cómo se pintará el circulito de selección de este producto/variante en las tarjetas del catálogo:
                                                            </p>

                                                            {/* Selector de modo */}
                                                            <div className="btn-group btn-group-sm mb-3 w-100" role="group">
                                                                <button
                                                                    type="button"
                                                                    className={`btn ${colorType === "single" ? "btn-primary fw-bold" : "btn-outline-secondary"}`}
                                                                    onClick={() => setColorType("single")}
                                                                >
                                                                    <i className="fas fa-circle me-1"></i> 1 Color
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className={`btn ${colorType === "double" ? "btn-primary fw-bold" : "btn-outline-secondary"}`}
                                                                    onClick={() => setColorType("double")}
                                                                >
                                                                    <i className="fas fa-adjust me-1"></i> 2 Colores (Bicolor)
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className={`btn ${colorType === "texture" ? "btn-primary fw-bold" : "btn-outline-secondary"}`}
                                                                    onClick={() => setColorType("texture")}
                                                                >
                                                                    <i className="fas fa-image me-1"></i> Textura (Imagen)
                                                                </button>
                                                            </div>

                                                            <div className="row align-items-center g-3">
                                                                <div className="col-md-8">
                                                                    {colorType === "single" && (
                                                                        <div>
                                                                            <label className="form-label small text-muted mb-1">Color (Hexadecimal):</label>
                                                                            <div className="input-group input-group-sm">
                                                                                <input
                                                                                    type="color"
                                                                                    className="form-control form-control-color"
                                                                                    value={colorHex || "#000000"}
                                                                                    onChange={(e) => setColorHex(e.target.value)}
                                                                                    style={{ width: "46px", height: "34px", cursor: "pointer", padding: "2px" }}
                                                                                    title="Seleccionar color"
                                                                                />
                                                                                <input
                                                                                    type="text"
                                                                                    className="form-control font-monospace"
                                                                                    value={colorHex || ""}
                                                                                    placeholder="#000000"
                                                                                    maxLength={7}
                                                                                    onChange={(e) => setColorHex(e.target.value)}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                    {colorType === "double" && (
                                                                        <div className="row g-2">
                                                                            <div className="col-6">
                                                                                <label className="form-label small text-muted mb-1">Color 1 (Mitad 1):</label>
                                                                                <div className="input-group input-group-sm">
                                                                                    <input
                                                                                        type="color"
                                                                                        className="form-control form-control-color"
                                                                                        value={colorHex || "#000000"}
                                                                                        onChange={(e) => setColorHex(e.target.value)}
                                                                                        style={{ width: "42px", height: "34px", cursor: "pointer", padding: "2px" }}
                                                                                        title="Color 1"
                                                                                    />
                                                                                    <input
                                                                                        type="text"
                                                                                        className="form-control font-monospace"
                                                                                        value={colorHex || ""}
                                                                                        placeholder="#000000"
                                                                                        maxLength={7}
                                                                                        onChange={(e) => setColorHex(e.target.value)}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                            <div className="col-6">
                                                                                <label className="form-label small text-muted mb-1">Color 2 (Mitad 2):</label>
                                                                                <div className="input-group input-group-sm">
                                                                                    <input
                                                                                        type="color"
                                                                                        className="form-control form-control-color"
                                                                                        value={colorHexSecondary || "#ffffff"}
                                                                                        onChange={(e) => setColorHexSecondary(e.target.value)}
                                                                                        style={{ width: "42px", height: "34px", cursor: "pointer", padding: "2px" }}
                                                                                        title="Color 2"
                                                                                    />
                                                                                    <input
                                                                                        type="text"
                                                                                        className="form-control font-monospace"
                                                                                        value={colorHexSecondary || ""}
                                                                                        placeholder="#ffffff"
                                                                                        maxLength={7}
                                                                                        onChange={(e) => setColorHexSecondary(e.target.value)}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                    {colorType === "texture" && (
                                                                        <div>
                                                                            <label className="form-label small text-muted mb-1">
                                                                                Subir imagen de Textura para la muestra:
                                                                            </label>
                                                                            <div className="d-flex align-items-center gap-2">
                                                                                <input
                                                                                    type="file"
                                                                                    accept="image/*"
                                                                                    className="form-control form-control-sm"
                                                                                    onChange={(e) => {
                                                                                        const file = e.target.files[0];
                                                                                        if (file) {
                                                                                            if (textureRef.current) {
                                                                                                const dataTransfer = new DataTransfer();
                                                                                                dataTransfer.items.add(file);
                                                                                                textureRef.current.files = dataTransfer.files;
                                                                                            }
                                                                                            if (textureRef.image) {
                                                                                                textureRef.image.src = URL.createObjectURL(file);
                                                                                            }
                                                                                            setTexturePreview(URL.createObjectURL(file));
                                                                                        }
                                                                                    }}
                                                                                />
                                                                                {texturePreview && (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="btn btn-sm btn-outline-danger"
                                                                                        title="Quitar textura"
                                                                                        onClick={() => {
                                                                                            if (textureRef.current) textureRef.current.value = "";
                                                                                            if (textureRef.image) textureRef.image.src = "/api/cover/thumbnail/null";
                                                                                            if (textureRef.deleteRef) textureRef.deleteRef.value = "DELETE";
                                                                                            setTexturePreview(null);
                                                                                        }}
                                                                                    >
                                                                                        <i className="fas fa-times"></i>
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                            <small className="text-muted d-block mt-1">
                                                                                También sincronizado con el campo Textura en la sección de Imágenes.
                                                                            </small>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {/* Previsualización del círculo */}
                                                                <div className="col-md-4 d-flex flex-column align-items-center justify-content-center">
                                                                    <span className="small text-muted mb-1 fw-medium">Vista Previa:</span>
                                                                    <div
                                                                        style={{
                                                                            width: "42px",
                                                                            height: "42px",
                                                                            borderRadius: "50%",
                                                                            border: "2px solid #222222",
                                                                            boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
                                                                            ...(colorType === "texture"
                                                                                ? {
                                                                                      backgroundImage: texturePreview ? `url("${texturePreview}")` : "none",
                                                                                      backgroundColor: texturePreview ? "transparent" : "#d1d5db",
                                                                                      backgroundSize: "cover",
                                                                                      backgroundPosition: "center",
                                                                                  }
                                                                                : colorType === "double"
                                                                                ? {
                                                                                      background: `linear-gradient(135deg, ${colorHex || "#000000"} 50%, ${colorHexSecondary || "#ffffff"} 50%)`,
                                                                                  }
                                                                                : {
                                                                                      backgroundColor: colorHex || "#000000",
                                                                                  }),
                                                                        }}
                                                                        title="Así se verá el círculo en las tarjetas de productos"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="card border-0 shadow-sm h-100">
                                        <div className="card-header">
                                            <h6 className="mb-0">
                                                <i className="fas fa-sitemap me-2"></i>
                                                Categorización
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            {/* 1. Colección */}
                                            <SelectFormGroup
                                                eRef={collectionRef}
                                                label="Colección"
                                                dropdownParent="#principal-container"
                                                onChange={(e) =>
                                                    setSelectedCollection(
                                                        e.target.value,
                                                    )
                                                }
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "collection_id",
                                                    )
                                                }
                                            >
                                                {collections.map(
                                                    (item, index) => (
                                                        <option
                                                            key={index}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </SelectFormGroup>

                                            {/* 2. Categoría Principal */}
                                            <SelectFormGroup
                                                eRef={categoryRef}
                                                label="Categoría Principal"
                                                required
                                                dropdownParent="#principal-container"
                                                onChange={(e) =>
                                                    setSelectedCategory(
                                                        e.target.value,
                                                    )
                                                }
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "category_id",
                                                    )
                                                }
                                            >
                                                {categories.map(
                                                    (item, index) => (
                                                        <option
                                                            key={index}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </SelectFormGroup>

                                            {/* 3. Subcategoría Principal */}
                                            <SelectAPIFormGroup
                                                eRef={subcategoryRef}
                                                label="Subcategoría Principal"
                                                searchAPI="/api/admin/subcategories/paginate"
                                                searchBy="name"
                                                filter={[
                                                    "category_id",
                                                    "=",
                                                    selectedCategory,
                                                ]}
                                                dropdownParent="#principal-container"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "subcategory_id",
                                                    )
                                                }
                                            />

                                            {/* 4. Categorías Secundarias (opcional) */}
                                            <SelectFormGroup
                                                eRef={secondaryCategoriesRef}
                                                label="Categorías Secundarias (opcional)"
                                                dropdownParent="#principal-container"
                                                multiple
                                                onChange={(e) => {
                                                    const val = $(e.target).val();
                                                    setSelectedSecondaryCategories(
                                                        Array.isArray(val)
                                                            ? val
                                                            : val
                                                            ? [val]
                                                            : [],
                                                    );
                                                }}
                                            >
                                                {categories.map(
                                                    (item, index) => (
                                                        <option
                                                            key={index}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </SelectFormGroup>

                                            {/* 5. Subcategorías Secundarias (opcional) */}
                                            <SelectFormGroup
                                                eRef={secondarySubcategoriesRef}
                                                label="Subcategorías Secundarias (opcional)"
                                                dropdownParent="#principal-container"
                                                multiple
                                                changeWith={[availableSecondarySubcategories]}
                                                reinitOnUpdate={true}
                                            >
                                                {availableSecondarySubcategories.map(
                                                    (item, index) => (
                                                        <option
                                                            key={item.id || index}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </SelectFormGroup>

                                            <SelectFormGroup
                                                eRef={brandRef}
                                                label="Marca"
                                                dropdownParent="#principal-container"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "brand_id",
                                                    )
                                                }
                                            >
                                                {brands.map((item, index) => (
                                                    <option
                                                        key={index}
                                                        value={item.id}
                                                    >
                                                        {item.name}
                                                    </option>
                                                ))}
                                            </SelectFormGroup>

                                            <SelectFormGroup
                                                eRef={badgeRef}
                                                label="Badges / Insignias (múltiples)"
                                                dropdownParent="#principal-container"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "badge_id",
                                                    )
                                                }
                                                multiple
                                            >
                                                {badges.map((item, index) => (
                                                    <option
                                                        key={index}
                                                        value={item.id}
                                                    >
                                                        {item.name}
                                                    </option>
                                                ))}
                                            </SelectFormGroup>
                                        </div>
                                    </div>
                                </div>

                                <div className="col-12" >
                                    <div className="card border-0 shadow-sm" hidden={!Fillable.has(
                                        "items",
                                        "summary",
                                    ) && !Fillable.has(
                                        "items",
                                        "store_id",
                                    ) && !Fillable.has(
                                        "items",
                                        "is_tags",
                                    )}>
                                        <div className="card-header">
                                            <h6 className="mb-0">
                                                <i className="fas fa-align-left me-2"></i>
                                                Descripción
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            <TextareaFormGroup
                                                eRef={summaryRef}
                                                label="Resumen"
                                                rows={3}
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "summary",
                                                    )
                                                }
                                            />

                                            <SelectFormGroup
                                                eRef={storeRef}
                                                label="Tienda"
                                                dropdownParent="#principal-container"
                                                onChange={(e) =>
                                                    setSelectedStore(
                                                        e.target.value,
                                                    )
                                                }
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "store_id",
                                                    )
                                                }
                                            >
                                                <option value="">
                                                    Seleccionar tienda
                                                    (opcional)
                                                </option>
                                                {stores.map((item, index) => (
                                                    <option
                                                        key={index}
                                                        value={item.id}
                                                    >
                                                        {item.name}
                                                    </option>
                                                ))}
                                            </SelectFormGroup>

                                            <SelectAPIFormGroup
                                                id="tags"
                                                eRef={tagsRef}
                                                searchAPI={
                                                    "/api/admin/tags/paginate"
                                                }
                                                searchBy="name"
                                                label="Tags"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "is_tags",
                                                    )
                                                }
                                                dropdownParent="#principal-container"
                                                tags
                                                multiple
                                            />
                                        </div>
                                    </div>
                                    <div className="col-12">
                                        <div className="card border-0 shadow-sm">
                                            <div className="card-header">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-edit me-2"></i>
                                                    Descripción Detallada
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <QuillFormGroup
                                                    eRef={descriptionRef}
                                                    label="Descripción Completa"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Pestaña: Precios y Stock */}
                        <div
                            className="tab-pane fade"
                            id="pricing"
                            role="tabpanel"
                            aria-labelledby="pricing-tab"
                        >
                            <div className="row g-3">
                                {Fillable.has("items", "price") && (
                                    <div className="col-md-6">
                                        <div className="card border-0 shadow-sm h-100">
                                            <div className="card-header">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-dollar-sign me-2"></i>
                                                    Precios
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <div className="row">
                                                    <div className="col-md-6">
                                                        <InputFormGroup
                                                            eRef={priceRef}
                                                            label="Precio de Venta (S/)"
                                                            type="number"
                                                            step="0.01"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="col-md-6">
                                                        <InputFormGroup
                                                            eRef={priceUsdRef}
                                                            label="Precio de Venta ($ USD)"
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="Opcional (Prioridad 1)"
                                                        />
                                                    </div>
                                                </div>
                                                {Fillable.has(
                                                    "items",
                                                    "provider_price",
                                                ) && (
                                                        <InputFormGroup
                                                            eRef={providerPriceRef}
                                                            label="Precio del Proveedor (Sugerido)"
                                                            type="number"
                                                            step="0.01"
                                                        />
                                                    )}
                                                <div className="row">
                                                    <div className="col-md-6">
                                                        <InputFormGroup
                                                            eRef={discountRef}
                                                            label="Precio Oferta (S/)"
                                                            type="number"
                                                            step="0.01"
                                                        />
                                                    </div>
                                                    <div className="col-md-6">
                                                        <InputFormGroup
                                                            eRef={finalPriceUsdRef}
                                                            label="Precio Oferta ($ USD)"
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="Opcional (Prioridad 1)"
                                                        />
                                                    </div>
                                                </div>
                                                <small className="text-muted d-block mt-1">
                                                    <i className="fas fa-info-circle me-1"></i>
                                                    Si no se definen precios en dólares ($), el sistema convertirá automáticamente los precios en soles según el tipo de cambio configurado en Generales.
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {(Fillable.has("items", "stock") || Fillable.has("items", "stock_unlimited")) && (
                                    <div className="col-md-6">
                                        <div className="card border-0 shadow-sm h-100">
                                            <div className="card-header">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-boxes me-2"></i>
                                                    Inventario
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                {Fillable.has("items", "stock_unlimited") && (
                                                    <div className="mb-3">
                                                        <SwitchFormGroup
                                                            label="Stock Ilimitado"
                                                            checked={isStockUnlimited}
                                                            onChange={(e) =>
                                                                setIsStockUnlimited(
                                                                    e.target.checked,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                )}
                                                {Fillable.has("items", "stock") && (
                                                    <InputFormGroup
                                                        label="Stock Disponible"
                                                        eRef={stockRef}
                                                        type="number"
                                                        required={!isStockUnlimited}
                                                        disabled={isStockUnlimited}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Pestaña: Multimedia */}
                        <div
                            className="tab-pane fade"
                            id="multimedia"
                            role="tabpanel"
                            aria-labelledby="multimedia-tab"
                        >
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="card border-0 shadow-sm h-100">
                                        <div className="card-header">
                                            <h6 className="mb-0">
                                                <i className="fas fa-image me-2"></i>
                                                Imágenes Principales
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            <div className="row">
                                                <ImageFormGroup
                                                    eRef={bannerRef}
                                                    name="banner"
                                                    label="Banner"
                                                    aspect={2 / 1}
                                                    col="col-12"
                                                    hidden={
                                                        !Fillable.has(
                                                            "items",
                                                            "banner",
                                                        )
                                                    }
                                                />
                                                <ImageFormGroup
                                                    eRef={imageRef}
                                                    name="image"
                                                    label="Imagen Principal"
                                                    aspect={1}
                                                    col="col-md-6"
                                                    hidden={
                                                        !Fillable.has(
                                                            "items",
                                                            "image",
                                                        )
                                                    }
                                                />
                                                <ImageFormGroup
                                                    eRef={textureRef}
                                                    name="texture"
                                                    label="Textura"
                                                    aspect={1}
                                                    col="col-md-6"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            setTexturePreview(URL.createObjectURL(file));
                                                        } else {
                                                            setTexturePreview(null);
                                                        }
                                                    }}
                                                    hidden={
                                                        !Fillable.has(
                                                            "items",
                                                            "texture",
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="card border-0 shadow-sm h-100">
                                        <div className="card-header">
                                            <h6 className="mb-0">
                                                <i className="fas fa-photo-video me-2"></i>
                                                Galería y Multimedia
                                            </h6>
                                        </div>
                                        <div className="card-body">
                                            {/* Galería de Imágenes */}
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold text-dark mb-3">
                                                    <i className="fas fa-images me-2 text-primary"></i>
                                                    Galería de Imágenes
                                                    {gallery.filter(
                                                        (img) => !img.toDelete,
                                                    ).length > 0 && (
                                                            <span className="badge bg-primary ms-2">
                                                                {
                                                                    gallery.filter(
                                                                        (img) =>
                                                                            !img.toDelete,
                                                                    ).length
                                                                }
                                                            </span>
                                                        )}
                                                </label>

                                                <input
                                                    id="input-item-gallery"
                                                    ref={galleryRef}
                                                    type="file"
                                                    multiple
                                                    accept="image/*"
                                                    hidden
                                                    onChange={
                                                        handleGalleryChange
                                                    }
                                                />

                                                {/* Contenedor de la galería con grid responsive */}
                                                <div
                                                    className="gallery-container"
                                                    style={{
                                                        display: "grid",
                                                        gridTemplateColumns:
                                                            "repeat(auto-fill, minmax(120px, 1fr))",
                                                        gap: "16px",
                                                        padding: "16px",
                                                        backgroundColor:
                                                            "#f8f9fa",
                                                        borderRadius: "12px",
                                                        border: "2px dashed #dee2e6",
                                                        minHeight: "160px",
                                                    }}
                                                >
                                                    {/* Imágenes existentes con drag & drop */}
                                                    {gallery
                                                        .filter(
                                                            (image) =>
                                                                !image.toDelete,
                                                        )
                                                        .map((image, index) => {
                                                            const originalIndex =
                                                                gallery.findIndex(
                                                                    (img) =>
                                                                        img ===
                                                                        image,
                                                                );
                                                            const displayIndex =
                                                                index + 1;
                                                            return (
                                                                <div
                                                                    key={
                                                                        originalIndex
                                                                    }
                                                                    className="gallery-item position-relative"
                                                                    draggable
                                                                    onDragStart={(
                                                                        e,
                                                                    ) =>
                                                                        handleDragStart(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    onDragEnd={
                                                                        handleDragEnd
                                                                    }
                                                                    onDragOver={
                                                                        handleDragOverReorder
                                                                    }
                                                                    onDrop={(
                                                                        e,
                                                                    ) =>
                                                                        handleDropReorder(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    style={{
                                                                        aspectRatio:
                                                                            "1",
                                                                        borderRadius:
                                                                            "12px",
                                                                        overflow:
                                                                            "hidden",
                                                                        boxShadow:
                                                                            "0 4px 12px rgba(0,0,0,0.1)",
                                                                        transition:
                                                                            "all 0.3s ease",
                                                                        cursor: "grab",
                                                                        transform:
                                                                            draggedIndex ===
                                                                                originalIndex
                                                                                ? "scale(1.05)"
                                                                                : "scale(1)",
                                                                        opacity:
                                                                            draggedIndex ===
                                                                                originalIndex
                                                                                ? 0.8
                                                                                : 1,
                                                                        border: "3px solid transparent",
                                                                        background:
                                                                            "white",
                                                                    }}
                                                                    onMouseEnter={(
                                                                        e,
                                                                    ) => {
                                                                        if (
                                                                            draggedIndex ===
                                                                            null
                                                                        ) {
                                                                            e.currentTarget.style.transform =
                                                                                "scale(1.02)";
                                                                            e.currentTarget.style.boxShadow =
                                                                                "0 6px 20px rgba(0,0,0,0.15)";
                                                                        }
                                                                    }}
                                                                    onMouseLeave={(
                                                                        e,
                                                                    ) => {
                                                                        if (
                                                                            draggedIndex ===
                                                                            null
                                                                        ) {
                                                                            e.currentTarget.style.transform =
                                                                                "scale(1)";
                                                                            e.currentTarget.style.boxShadow =
                                                                                "0 4px 12px rgba(0,0,0,0.1)";
                                                                        }
                                                                    }}
                                                                >
                                                                    {/* Indicador de posición */}
                                                                    <div className="position-absolute top-0 start-0 m-2">
                                                                        <span
                                                                            className="badge bg-primary rounded-circle d-flex align-items-center justify-content-center"
                                                                            style={{
                                                                                width: "24px",
                                                                                height: "24px",
                                                                                fontSize:
                                                                                    "11px",
                                                                                fontWeight:
                                                                                    "bold",
                                                                            }}
                                                                        >
                                                                            {
                                                                                displayIndex
                                                                            }
                                                                        </span>
                                                                    </div>

                                                                    {/* Imagen */}
                                                                    <img
                                                                        src={
                                                                            image.url
                                                                        }
                                                                        alt={`Imagen ${displayIndex}`}
                                                                        className="w-100 h-100"
                                                                        style={{
                                                                            objectFit:
                                                                                "cover",
                                                                            pointerEvents:
                                                                                "none",
                                                                        }}
                                                                    />

                                                                    {/* Overlay con controles */}
                                                                    <div
                                                                        className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                                                                        style={{
                                                                            background:
                                                                                "rgba(0,0,0,0.7)",
                                                                            opacity: 0,
                                                                            transition:
                                                                                "opacity 0.3s ease",
                                                                        }}
                                                                        onMouseEnter={(
                                                                            e,
                                                                        ) =>
                                                                            (e.currentTarget.style.opacity = 1)
                                                                        }
                                                                        onMouseLeave={(
                                                                            e,
                                                                        ) =>
                                                                            (e.currentTarget.style.opacity = 0)
                                                                        }
                                                                    >
                                                                        <div className="d-flex gap-2">
                                                                            <button
                                                                                type="button"
                                                                                className="btn btn-light btn-sm rounded-circle d-flex align-items-center justify-content-center"
                                                                                style={{
                                                                                    width: "32px",
                                                                                    height: "32px",
                                                                                }}
                                                                                title="Mover imagen"
                                                                            >
                                                                                <i className="fas fa-arrows-alt text-dark"></i>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                className="btn btn-danger btn-sm rounded-circle d-flex align-items-center justify-content-center"
                                                                                style={{
                                                                                    width: "32px",
                                                                                    height: "32px",
                                                                                }}
                                                                                onClick={(
                                                                                    e,
                                                                                ) =>
                                                                                    removeGalleryImage(
                                                                                        e,
                                                                                        originalIndex,
                                                                                    )
                                                                                }
                                                                                title="Eliminar imagen"
                                                                            >
                                                                                <i className="fas fa-trash text-white"></i>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}

                                                    {/* Botón de agregar imagen mejorado */}
                                                    <div
                                                        className="gallery-add-button d-flex flex-column align-items-center justify-content-center"
                                                        style={{
                                                            aspectRatio: "1",
                                                            border: "3px dashed #71b6f9",
                                                            borderRadius:
                                                                "12px",
                                                            backgroundColor:
                                                                "rgba(13, 110, 253, 0.05)",
                                                            cursor: "pointer",
                                                            transition:
                                                                "all 0.3s ease",
                                                            minHeight: "120px",
                                                        }}
                                                        onClick={() =>
                                                            galleryRef.current.click()
                                                        }
                                                        onDrop={handleDrop}
                                                        onDragOver={
                                                            handleDragOver
                                                        }
                                                        onMouseEnter={(e) => {
                                                            e.currentTarget.style.backgroundColor =
                                                                "rgba(13, 110, 253, 0.1)";
                                                            e.currentTarget.style.borderColor =
                                                                "#0056b3";
                                                            e.currentTarget.style.transform =
                                                                "scale(1.02)";
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.backgroundColor =
                                                                "rgba(13, 110, 253, 0.05)";
                                                            e.currentTarget.style.borderColor =
                                                                "#0d6efd";
                                                            e.currentTarget.style.transform =
                                                                "scale(1)";
                                                        }}
                                                    >
                                                        <div className="text-center">
                                                            <div
                                                                className="mb-2 bg-primary"
                                                                style={{
                                                                    width: "48px",
                                                                    height: "48px",

                                                                    borderRadius:
                                                                        "50%",
                                                                    display:
                                                                        "flex",
                                                                    alignItems:
                                                                        "center",
                                                                    justifyContent:
                                                                        "center",
                                                                    margin: "0 auto",
                                                                }}
                                                            >
                                                                <i className="fas fa-plus text-white fa-lg"></i>
                                                            </div>
                                                            <p
                                                                className="mb-0 text-primary fw-semibold"
                                                                style={{
                                                                    fontSize:
                                                                        "12px",
                                                                }}
                                                            >
                                                                Agregar Imagen
                                                            </p>
                                                            <small
                                                                className="text-muted"
                                                                style={{
                                                                    fontSize:
                                                                        "10px",
                                                                }}
                                                            >
                                                                Arrastra o haz
                                                                clic (Máx 10MB)
                                                            </small>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Mensaje cuando no hay imágenes */}
                                                {gallery.filter(
                                                    (img) => !img.toDelete,
                                                ).length === 0 && (
                                                        <div className="text-center py-4 text-muted">
                                                            <i className="fas fa-images fa-3x mb-3 opacity-50"></i>
                                                            <p className="mb-1">
                                                                No hay imágenes en
                                                                la galería
                                                            </p>
                                                            <small>
                                                                Arrastra archivos
                                                                aquí o haz clic en
                                                                "Agregar Imagen"
                                                            </small>
                                                        </div>
                                                    )}
                                            </div>

                                            {/* PDFs múltiples con ordenamiento */}
                                            <div
                                                className="mb-4"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "pdf",
                                                    )
                                                }
                                            >
                                                <label className="form-label fw-semibold text-dark mb-3">
                                                    <i className="fas fa-file-pdf me-2 text-danger"></i>
                                                    Archivos PDF (Manuales /
                                                    Catálogos)
                                                    {pdfs.filter(
                                                        (pdf) => !pdf.toDelete,
                                                    ).length > 0 && (
                                                            <span className="badge bg-danger ms-2">
                                                                {
                                                                    pdfs.filter(
                                                                        (pdf) =>
                                                                            !pdf.toDelete,
                                                                    ).length
                                                                }
                                                            </span>
                                                        )}
                                                </label>

                                                <input
                                                    ref={pdfRef}
                                                    type="file"
                                                    multiple
                                                    accept=".pdf"
                                                    hidden
                                                    onChange={handlePdfChange}
                                                />

                                                {/* Lista de PDFs con drag & drop */}
                                                <div className="list-group mb-3">
                                                    {pdfs
                                                        .filter(
                                                            (pdf) =>
                                                                !pdf.toDelete,
                                                        )
                                                        .map((pdf, index) => {
                                                            const originalIndex =
                                                                pdfs.findIndex(
                                                                    (p) =>
                                                                        p ===
                                                                        pdf,
                                                                );
                                                            return (
                                                                <div
                                                                    key={
                                                                        originalIndex
                                                                    }
                                                                    draggable
                                                                    onDragStart={(
                                                                        e,
                                                                    ) =>
                                                                        handlePdfDragStart(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    onDragEnd={
                                                                        handlePdfDragEnd
                                                                    }
                                                                    onDragOver={
                                                                        handlePdfDragOver
                                                                    }
                                                                    onDrop={(
                                                                        e,
                                                                    ) =>
                                                                        handlePdfDropReorder(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    className="list-group-item d-flex align-items-center justify-content-between"
                                                                    style={{
                                                                        cursor: "grab",
                                                                        opacity:
                                                                            draggedPdfIndex ===
                                                                                originalIndex
                                                                                ? 0.5
                                                                                : 1,
                                                                        backgroundColor:
                                                                            draggedPdfIndex ===
                                                                                originalIndex
                                                                                ? "#f8f9fa"
                                                                                : "white",
                                                                        transition:
                                                                            "all 0.2s ease",
                                                                    }}
                                                                >
                                                                    <div
                                                                        className="d-flex align-items-center flex-grow-1"
                                                                        style={{
                                                                            minWidth: 0,
                                                                        }}
                                                                    >
                                                                        <span
                                                                            className="badge bg-danger me-3"
                                                                            style={{
                                                                                minWidth:
                                                                                    "28px",
                                                                            }}
                                                                        >
                                                                            {index +
                                                                                1}
                                                                        </span>
                                                                        <i className="fas fa-grip-vertical text-muted me-3"></i>
                                                                        <i className="fas fa-file-pdf text-danger me-2"></i>
                                                                        <span
                                                                            className="text-truncate"
                                                                            style={{
                                                                                maxWidth:
                                                                                    "250px",
                                                                            }}
                                                                        >
                                                                            {
                                                                                pdf.name
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                    <div className="d-flex gap-2 flex-shrink-0">
                                                                        {!pdf.file && (
                                                                            <a
                                                                                href={
                                                                                    pdf.url
                                                                                }
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="btn btn-sm btn-outline-primary"
                                                                            >
                                                                                <i className="fas fa-eye"></i>
                                                                            </a>
                                                                        )}
                                                                        <button
                                                                            type="button"
                                                                            className="btn btn-sm btn-outline-danger"
                                                                            onClick={(
                                                                                e,
                                                                            ) =>
                                                                                removePdf(
                                                                                    e,
                                                                                    originalIndex,
                                                                                )
                                                                            }
                                                                        >
                                                                            <i className="fas fa-trash"></i>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                </div>

                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger w-100"
                                                    onClick={() =>
                                                        pdfRef.current.click()
                                                    }
                                                >
                                                    <i className="fas fa-plus me-2"></i>
                                                    Agregar PDFs
                                                </button>
                                            </div>

                                            {/* Visibilidad de Catálogo General */}
                                            <div
                                                className="mb-3"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "file_catalogo_general",
                                                    )
                                                }
                                            >
                                                <SwitchFormGroup
                                                    label="Mostrar Catálogo General en la Web"
                                                    eRef={
                                                        fileCatalogoGeneralRef
                                                    }
                                                />
                                            </div>

                                            {/* Videos múltiples con ordenamiento */}
                                            <div
                                                className="mb-3"
                                                hidden={
                                                    !Fillable.has(
                                                        "items",
                                                        "linkvideo",
                                                    )
                                                }
                                            >
                                                <label className="form-label fw-semibold text-dark mb-3">
                                                    <i className="fas fa-video me-2 text-success"></i>
                                                    Links de Videos
                                                    {videos.filter(
                                                        (video) =>
                                                            !video.toDelete,
                                                    ).length > 0 && (
                                                            <span className="badge bg-success ms-2">
                                                                {
                                                                    videos.filter(
                                                                        (video) =>
                                                                            !video.toDelete,
                                                                    ).length
                                                                }
                                                            </span>
                                                        )}
                                                </label>

                                                {/* Lista de videos con drag & drop */}
                                                <div className="list-group mb-3">
                                                    {videos
                                                        .filter(
                                                            (video) =>
                                                                !video.toDelete,
                                                        )
                                                        .map((video, index) => {
                                                            const originalIndex =
                                                                videos.findIndex(
                                                                    (v) =>
                                                                        v ===
                                                                        video,
                                                                );
                                                            return (
                                                                <div
                                                                    key={
                                                                        originalIndex
                                                                    }
                                                                    draggable
                                                                    onDragStart={(
                                                                        e,
                                                                    ) =>
                                                                        handleVideoDragStart(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    onDragEnd={
                                                                        handleVideoDragEnd
                                                                    }
                                                                    onDragOver={
                                                                        handleVideoDragOver
                                                                    }
                                                                    onDrop={(
                                                                        e,
                                                                    ) =>
                                                                        handleVideoDropReorder(
                                                                            e,
                                                                            originalIndex,
                                                                        )
                                                                    }
                                                                    className="list-group-item d-flex align-items-center justify-content-between"
                                                                    style={{
                                                                        cursor: "grab",
                                                                        opacity:
                                                                            draggedVideoIndex ===
                                                                                originalIndex
                                                                                ? 0.5
                                                                                : 1,
                                                                        backgroundColor:
                                                                            draggedVideoIndex ===
                                                                                originalIndex
                                                                                ? "#f8f9fa"
                                                                                : "white",
                                                                        transition:
                                                                            "all 0.2s ease",
                                                                    }}
                                                                >
                                                                    <div
                                                                        className="d-flex flex-column flex-grow-1"
                                                                        style={{
                                                                            minWidth: 0,
                                                                            overflow:
                                                                                "hidden",
                                                                        }}
                                                                    >
                                                                        <div className="d-flex align-items-center">
                                                                            <span
                                                                                className="badge bg-success me-2 flex-shrink-0"
                                                                                style={{
                                                                                    minWidth:
                                                                                        "26px",
                                                                                }}
                                                                            >
                                                                                {index +
                                                                                    1}
                                                                            </span>
                                                                            <i className="fas fa-grip-vertical text-muted me-2 flex-shrink-0"></i>
                                                                            <i className="fas fa-video text-danger me-2 flex-shrink-0"></i>
                                                                            <span
                                                                                className="small text-truncate"
                                                                                title={video.url}
                                                                            >
                                                                                {video.url}
                                                                            </span>
                                                                        </div>
                                                                        {/* Producto Anexado Badge */}
                                                                        <div className="mt-1 ps-4 ms-2 d-flex align-items-center">
                                                                            {(video.item_id || video.product || video.item_name) ? (
                                                                                <div className="badge bg-white text-dark border d-inline-flex align-items-center gap-2 py-1 px-2 shadow-xs">
                                                                                    {(video.item_image || video.product?.image) ? (
                                                                                        <img
                                                                                            src={(video.item_image || video.product?.image).startsWith("http") ? (video.item_image || video.product?.image) : `/storage/images/item/${video.item_image || video.product?.image}`}
                                                                                            alt=""
                                                                                            style={{ width: "22px", height: "22px", objectFit: "cover", borderRadius: "4px" }}
                                                                                            onError={(e) => { e.target.style.display = 'none'; }}
                                                                                        />
                                                                                    ) : (
                                                                                        <i className="fas fa-box text-primary"></i>
                                                                                    )}
                                                                                    <span className="text-muted small">Producto:</span>
                                                                                    <span className="fw-semibold text-truncate" style={{ maxWidth: "260px" }}>
                                                                                        {video.item_name || video.product?.name || `ID #${video.item_id}`}
                                                                                    </span>
                                                                                    {(video.item_final_price || video.item_price || video.product?.final_price || video.product?.price) && (
                                                                                        <span className="badge bg-success-subtle text-success border border-success-subtle">
                                                                                            {CurrencySymbol()} {video.item_final_price || video.product?.final_price || video.item_price || video.product?.price}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            ) : (
                                                                                <span className="badge bg-light text-muted border py-1 px-2 fw-normal">
                                                                                    <i className="fas fa-video me-1"></i> Solo video
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                    <div className="d-flex gap-2 flex-shrink-0 ms-2">
                                                                        <a
                                                                            href={
                                                                                video.url
                                                                            }
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="btn btn-sm btn-outline-primary"
                                                                        >
                                                                            <i className="fas fa-external-link-alt"></i>
                                                                        </a>
                                                                        <button
                                                                            type="button"
                                                                            className="btn btn-sm btn-outline-danger"
                                                                            onClick={(
                                                                                e,
                                                                            ) =>
                                                                                removeVideo(
                                                                                    e,
                                                                                    originalIndex,
                                                                                )
                                                                            }
                                                                        >
                                                                            <i className="fas fa-trash"></i>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                </div>

                                                {/* Formulario para agregar nuevo video (producto anexado opcional) */}
                                                <div className="card bg-light border border-2 border-dashed p-3 rounded-3">
                                                    <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
                                                        <i className="fas fa-plus-circle text-success"></i>
                                                        Agregar Video
                                                    </h6>
                                                    <div className="row g-3">
                                                        <div className="col-12">
                                                            <label className="form-label small fw-semibold text-muted mb-1">
                                                                URL del Video <span className="text-danger">*</span>
                                                            </label>
                                                            <div className="input-group">
                                                                <span className="input-group-text bg-white">
                                                                    <i className="fab fa-youtube text-danger"></i>
                                                                </span>
                                                                <input
                                                                    ref={videoUrlRef}
                                                                    type="url"
                                                                    className="form-control"
                                                                    placeholder="https://youtube.com/watch?v=... o https://vimeo.com/..."
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="col-12">
                                                            <SelectAPIFormGroup
                                                                id="video-product-select"
                                                                col="col-12"
                                                                eRef={videoItemRef}
                                                                searchAPI="/api/admin/items/paginate"
                                                                searchBy="name"
                                                                label="Producto Anexado al Video (Opcional)"
                                                                dropdownParent="#principal-container"
                                                                onChange={handleVideoProductChange}
                                                            />
                                                        </div>
                                                    </div>

                                                    {selectedVideoProduct && (
                                                        <div className="alert alert-success d-flex align-items-center gap-2 py-2 px-3 mt-2 mb-0">
                                                            <i className="fas fa-check-circle text-success"></i>
                                                            <span className="small">
                                                                Producto seleccionado: <strong>{selectedVideoProduct.name}</strong> ({CurrencySymbol()} {selectedVideoProduct.final_price || selectedVideoProduct.price})
                                                            </span>
                                                        </div>
                                                    )}

                                                    <div className="d-flex justify-content-end mt-3">
                                                        <button
                                                            type="button"
                                                            className="btn btn-success d-flex align-items-center gap-2"
                                                            onClick={addVideo}
                                                        >
                                                            <i className="fas fa-plus"></i>
                                                            <span>{selectedVideoProduct ? "Agregar Video con Producto" : "Agregar Video"}</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Pestaña: Características */}
                        <div
                            className="tab-pane fade"
                            id="features"
                            role="tabpanel"
                            aria-labelledby="features-tab"
                        >
                            <div className="row g-3">
                                {Fillable.has("items", "is_features") && (
                                    <div
                                        className={`${Fillable.has("items", "is_specifications") ? "col-md-12" : "col-12"}`}
                                    >
                                        <div className="card border-0 shadow-sm h-100">
                                            <div className="card-header">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-list-ul me-2"></i>
                                                    Características
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <DynamicField
                                                    ref={featuresRef}
                                                    label="Lista de Características"
                                                    structure=""
                                                    value={features}
                                                    onChange={setFeatures}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {Fillable.has("items", "is_main_specifications") && (
                                    <div
                                        className={Fillable.has("items", "is_specifications") ? "col-md-6" : "col-12"}
                                    >
                                        <div className="card border-0 shadow-sm h-100">
                                            <div className="card-header bg-light">
                                                <h6 className="mb-0 text-primary fw-bold">
                                                    <i className="fas fa-star me-2"></i>
                                                    Especificaciones Principales
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <DynamicField
                                                    ref={mainSpecsRef}
                                                    label="Destacados Principales del Producto"
                                                    structure={{
                                                        title: "",
                                                        description: "",
                                                    }}
                                                    value={mainSpecifications}
                                                    onChange={setMainSpecifications}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {Fillable.has("items", "is_specifications") && (
                                    <div
                                        className={Fillable.has("items", "is_main_specifications") ? "col-md-6" : "col-12"}
                                    >
                                        <div className="card border-0 shadow-sm h-100">
                                            <div className="card-header bg-light">
                                                <h6 className="mb-0 text-primary fw-bold">
                                                    <i className="fas fa-cogs me-2"></i>
                                                    Especificaciones Técnicas
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <DynamicField
                                                    ref={techSpecsRef}
                                                    label="Detalles y Atributos Técnicos"
                                                    structure={{
                                                        title: "",
                                                        description: "",
                                                    }}
                                                    value={technicalSpecifications}
                                                    onChange={setTechnicalSpecifications}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {Fillable.has("items", "is_amenities") && (
                                    <div className="col-12">
                                        <div className="card border-0 shadow-sm">
                                            <div className="card-header bg-light">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-star-circle me-2 text-warning"></i>
                                                    Cualidades
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <SelectAPIFormGroup
                                                    eRef={amenitiesRef}
                                                    searchAPI="/api/admin/amenities/paginate"
                                                    searchBy="name"
                                                    label="Seleccionar Cualidades"
                                                    dropdownParent="#principal-container"
                                                    multiple
                                                />
                                                <small className="text-muted">
                                                    <i className="fas fa-info-circle me-1"></i>
                                                    Selecciona las cualidades o
                                                    atributos que destacan este
                                                    producto
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Selector de Aplicaciones */}
                                {Fillable.has("items", "is_applications") && (
                                    <div className="col-12">
                                        <div className="card border-0 shadow-sm">
                                            <div className="card-header">
                                                <h6 className="mb-0">
                                                    <i className="fas fa-th-large me-2 text-info"></i>
                                                    Aplicaciones / Usos
                                                </h6>
                                            </div>
                                            <div className="card-body">
                                                <SelectFormGroup
                                                    eRef={applicationsRef}
                                                    label="Seleccionar Aplicaciones"
                                                    dropdownParent="#principal-container"
                                                    multiple
                                                >
                                                    {applications.map(
                                                        (application) => (
                                                            <option
                                                                key={
                                                                    application.id
                                                                }
                                                                value={
                                                                    application.id
                                                                }
                                                                data-image={
                                                                    application.image
                                                                }
                                                                data-icon={
                                                                    application.icon
                                                                }
                                                            >
                                                                {
                                                                    application.name
                                                                }
                                                            </option>
                                                        ),
                                                    )}
                                                </SelectFormGroup>
                                                <small className="text-muted">
                                                    <i className="fas fa-info-circle me-1"></i>
                                                    Selecciona las industrias o
                                                    usos donde se aplica este
                                                    producto
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Sección de Atributos Dinámicos */}
                                {Fillable.has("items", "is_attributes") &&
                                    availableAttributes.length > 0 && (
                                        <div className="col-12">
                                            <div className="card border-0 shadow-sm overflow-hidden">
                                                <div className="card-header bg-gradient">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div className="d-flex align-items-center">
                                                            <div
                                                                className=""
                                                                style={{
                                                                    width: "40px",
                                                                    height: "40px",
                                                                    display:
                                                                        "flex",
                                                                    alignItems:
                                                                        "center",
                                                                    justifyContent:
                                                                        "center",
                                                                }}
                                                            >
                                                                <i className="fas fa-sliders-h text-primarye"></i>
                                                            </div>
                                                            <div>
                                                                <h6 className="mb-0  fw-bold">
                                                                    Atributos
                                                                    Técnicos
                                                                </h6>
                                                                <small className="">
                                                                    Especificaciones
                                                                    del producto
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center gap-2">
                                                            {itemAttributes.length >
                                                                0 && (
                                                                    <span
                                                                        className="badge bg-white text-primary fw-bold px-3 py-2"
                                                                        style={{
                                                                            fontSize:
                                                                                "0.85rem",
                                                                        }}
                                                                    >
                                                                        {
                                                                            itemAttributes.length
                                                                        }{" "}
                                                                        {itemAttributes.length ===
                                                                            1
                                                                            ? "atributo"
                                                                            : "atributos"}
                                                                    </span>
                                                                )}
                                                            <button
                                                                type="button"
                                                                className="btn btn-light btn-sm fw-semibold d-flex align-items-center gap-2"
                                                                onClick={() => {
                                                                    setItemAttributes(
                                                                        [
                                                                            ...itemAttributes,
                                                                            {
                                                                                attribute_id:
                                                                                    "",
                                                                                value: "",
                                                                                attribute:
                                                                                    null,
                                                                            },
                                                                        ],
                                                                    );
                                                                }}
                                                                style={{
                                                                    borderRadius:
                                                                        "20px",
                                                                    padding:
                                                                        "8px 16px",
                                                                }}
                                                            >
                                                                <i className="fas fa-plus"></i>
                                                                <span>
                                                                    Agregar
                                                                </span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div
                                                    className="card-body p-4"
                                                    style={{
                                                        backgroundColor:
                                                            "#f8f9ff",
                                                    }}
                                                >
                                                    {itemAttributes.length ===
                                                        0 ? (
                                                        <div className="text-center py-5">
                                                            <div className="mb-4">
                                                                <div
                                                                    className="rounded-circle mx-auto d-flex align-items-center justify-content-center"
                                                                    style={{
                                                                        width: "80px",
                                                                        height: "80px",
                                                                        background:
                                                                            "linear-gradient(135deg, #667eea20 0%, #764ba220 100%)",
                                                                        border: "2px dashed #667eea50",
                                                                    }}
                                                                >
                                                                    <i
                                                                        className="fas fa-layer-group fa-2x"
                                                                        style={{
                                                                            color: "#667eea",
                                                                        }}
                                                                    ></i>
                                                                </div>
                                                            </div>
                                                            <h6 className="text-muted mb-2">
                                                                Sin atributos
                                                                configurados
                                                            </h6>
                                                            <p
                                                                className="text-muted small mb-4"
                                                                style={{
                                                                    maxWidth:
                                                                        "300px",
                                                                    margin: "0 auto",
                                                                }}
                                                            >
                                                                Agrega atributos
                                                                técnicos como
                                                                dimensiones,
                                                                peso, material y
                                                                más para
                                                                detallar tu
                                                                producto.
                                                            </p>
                                                            <button
                                                                type="button"
                                                                className="btn btn-outline-primary btn-sm px-4"
                                                                onClick={() => {
                                                                    setItemAttributes(
                                                                        [
                                                                            ...itemAttributes,
                                                                            {
                                                                                attribute_id:
                                                                                    "",
                                                                                value: "",
                                                                                attribute:
                                                                                    null,
                                                                            },
                                                                        ],
                                                                    );
                                                                }}
                                                                style={{
                                                                    borderRadius:
                                                                        "20px",
                                                                }}
                                                            >
                                                                <i className="fas fa-plus me-2"></i>
                                                                Agregar primer
                                                                atributo
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="attributes-list">
                                                            {itemAttributes.map(
                                                                (
                                                                    attr,
                                                                    index,
                                                                ) => {
                                                                    const selectedAttr =
                                                                        availableAttributes.find(
                                                                            (
                                                                                a,
                                                                            ) =>
                                                                                a.id ===
                                                                                attr.attribute_id,
                                                                        );
                                                                    const typeIcons =
                                                                    {
                                                                        text: "fa-font",
                                                                        number: "fa-hashtag",
                                                                        select: "fa-list-ul",
                                                                        color: "fa-palette",
                                                                    };
                                                                    const typeColors =
                                                                    {
                                                                        text: "#3b82f6",
                                                                        number: "#10b981",
                                                                        select: "#f59e0b",
                                                                        color: "#ec4899",
                                                                    };
                                                                    return (
                                                                        <div
                                                                            key={
                                                                                index
                                                                            }
                                                                            className="attribute-item mb-3 p-3 bg-white rounded-3 border"
                                                                            style={{
                                                                                borderColor:
                                                                                    selectedAttr
                                                                                        ? typeColors[
                                                                                        selectedAttr
                                                                                            .type
                                                                                        ] +
                                                                                        "40"
                                                                                        : "#e5e7eb",
                                                                                borderLeftWidth:
                                                                                    "4px",
                                                                                borderLeftColor:
                                                                                    selectedAttr
                                                                                        ? typeColors[
                                                                                        selectedAttr
                                                                                            .type
                                                                                        ]
                                                                                        : "#e5e7eb",
                                                                                transition:
                                                                                    "all 0.2s ease",
                                                                                boxShadow:
                                                                                    "0 1px 3px rgba(0,0,0,0.05)",
                                                                            }}
                                                                        >
                                                                            <div className="row g-3 align-items-center">
                                                                                {/* Número de orden */}
                                                                                <div className="col-auto">
                                                                                    <div
                                                                                        className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                                                                                        style={{
                                                                                            width: "32px",
                                                                                            height: "32px",
                                                                                            backgroundColor:
                                                                                                selectedAttr
                                                                                                    ? typeColors[
                                                                                                    selectedAttr
                                                                                                        .type
                                                                                                    ] +
                                                                                                    "15"
                                                                                                    : "#f3f4f6",
                                                                                            color: selectedAttr
                                                                                                ? typeColors[
                                                                                                selectedAttr
                                                                                                    .type
                                                                                                ]
                                                                                                : "#9ca3af",
                                                                                            fontSize:
                                                                                                "0.85rem",
                                                                                        }}
                                                                                    >
                                                                                        {index +
                                                                                            1}
                                                                                    </div>
                                                                                </div>

                                                                                {/* Selector de atributo */}
                                                                                <div className="col-md-4">
                                                                                    <label className="form-label small text-muted mb-1 d-flex align-items-center gap-2">
                                                                                        <i
                                                                                            className="fas fa-tag"
                                                                                            style={{
                                                                                                fontSize:
                                                                                                    "0.7rem",
                                                                                            }}
                                                                                        ></i>
                                                                                        Atributo
                                                                                    </label>
                                                                                    <select
                                                                                        className="form-select"
                                                                                        value={
                                                                                            attr.attribute_id
                                                                                        }
                                                                                        onChange={(
                                                                                            e,
                                                                                        ) => {
                                                                                            const newAttrs =
                                                                                                [
                                                                                                    ...itemAttributes,
                                                                                                ];
                                                                                            const foundAttr =
                                                                                                availableAttributes.find(
                                                                                                    (
                                                                                                        a,
                                                                                                    ) =>
                                                                                                        a.id ===
                                                                                                        e
                                                                                                            .target
                                                                                                            .value,
                                                                                                );
                                                                                            newAttrs[
                                                                                                index
                                                                                            ] =
                                                                                            {
                                                                                                ...newAttrs[
                                                                                                index
                                                                                                ],
                                                                                                attribute_id:
                                                                                                    e
                                                                                                        .target
                                                                                                        .value,
                                                                                                attribute:
                                                                                                    foundAttr,
                                                                                                value: "",
                                                                                            };
                                                                                            setItemAttributes(
                                                                                                newAttrs,
                                                                                            );
                                                                                        }}
                                                                                        style={{
                                                                                            borderRadius:
                                                                                                "8px",
                                                                                        }}
                                                                                    >
                                                                                        <option value="">
                                                                                            Seleccionar...
                                                                                        </option>
                                                                                        {availableAttributes
                                                                                            .filter(
                                                                                                (
                                                                                                    a,
                                                                                                ) =>
                                                                                                    !itemAttributes.some(
                                                                                                        (
                                                                                                            ia,
                                                                                                            i,
                                                                                                        ) =>
                                                                                                            i !==
                                                                                                            index &&
                                                                                                            ia.attribute_id ===
                                                                                                            a.id,
                                                                                                    ),
                                                                                            )
                                                                                            .map(
                                                                                                (
                                                                                                    a,
                                                                                                ) => (
                                                                                                    <option
                                                                                                        key={
                                                                                                            a.id
                                                                                                        }
                                                                                                        value={
                                                                                                            a.id
                                                                                                        }
                                                                                                    >
                                                                                                        {
                                                                                                            a.name
                                                                                                        }
                                                                                                    </option>
                                                                                                ),
                                                                                            )}
                                                                                    </select>
                                                                                </div>

                                                                                {/* Input de valor */}
                                                                                <div className="col">
                                                                                    <label className="form-label small text-muted mb-1 d-flex align-items-center gap-2">
                                                                                        {selectedAttr && (
                                                                                            <i
                                                                                                className={`fas ${typeIcons[selectedAttr.type]}`}
                                                                                                style={{
                                                                                                    fontSize:
                                                                                                        "0.7rem",
                                                                                                    color: typeColors[
                                                                                                        selectedAttr
                                                                                                            .type
                                                                                                    ],
                                                                                                }}
                                                                                            ></i>
                                                                                        )}
                                                                                        Valor
                                                                                        {selectedAttr?.unit && (
                                                                                            <span
                                                                                                className="badge ms-1"
                                                                                                style={{
                                                                                                    backgroundColor:
                                                                                                        typeColors[
                                                                                                        selectedAttr
                                                                                                            .type
                                                                                                        ] +
                                                                                                        "20",
                                                                                                    color: typeColors[
                                                                                                        selectedAttr
                                                                                                            .type
                                                                                                    ],
                                                                                                    fontSize:
                                                                                                        "0.7rem",
                                                                                                    fontWeight:
                                                                                                        "600",
                                                                                                }}
                                                                                            >
                                                                                                {
                                                                                                    selectedAttr.unit
                                                                                                }
                                                                                            </span>
                                                                                        )}
                                                                                    </label>
                                                                                    {selectedAttr?.type ===
                                                                                        "select" &&
                                                                                        selectedAttr?.options ? (
                                                                                        <select
                                                                                            className="form-select"
                                                                                            value={
                                                                                                attr.value
                                                                                            }
                                                                                            onChange={(
                                                                                                e,
                                                                                            ) => {
                                                                                                const newAttrs =
                                                                                                    [
                                                                                                        ...itemAttributes,
                                                                                                    ];
                                                                                                newAttrs[
                                                                                                    index
                                                                                                ].value =
                                                                                                    e.target.value;
                                                                                                setItemAttributes(
                                                                                                    newAttrs,
                                                                                                );
                                                                                            }}
                                                                                            style={{
                                                                                                borderRadius:
                                                                                                    "8px",
                                                                                            }}
                                                                                        >
                                                                                            <option value="">
                                                                                                Seleccionar
                                                                                                opción...
                                                                                            </option>
                                                                                            {selectedAttr.options.map(
                                                                                                (
                                                                                                    opt,
                                                                                                    optIdx,
                                                                                                ) => (
                                                                                                    <option
                                                                                                        key={
                                                                                                            optIdx
                                                                                                        }
                                                                                                        value={
                                                                                                            opt
                                                                                                        }
                                                                                                    >
                                                                                                        {
                                                                                                            opt
                                                                                                        }
                                                                                                    </option>
                                                                                                ),
                                                                                            )}
                                                                                        </select>
                                                                                    ) : selectedAttr?.type ===
                                                                                        "color" ? (
                                                                                        <div className="d-flex gap-2 align-items-center">
                                                                                            <input
                                                                                                type="color"
                                                                                                className="form-control form-control-color p-1"
                                                                                                value={
                                                                                                    attr.value ||
                                                                                                    "#6366f1"
                                                                                                }
                                                                                                onChange={(
                                                                                                    e,
                                                                                                ) => {
                                                                                                    const newAttrs =
                                                                                                        [
                                                                                                            ...itemAttributes,
                                                                                                        ];
                                                                                                    newAttrs[
                                                                                                        index
                                                                                                    ].value =
                                                                                                        e.target.value;
                                                                                                    setItemAttributes(
                                                                                                        newAttrs,
                                                                                                    );
                                                                                                }}
                                                                                                style={{
                                                                                                    width: "50px",
                                                                                                    height: "38px",
                                                                                                    borderRadius:
                                                                                                        "8px",
                                                                                                    cursor: "pointer",
                                                                                                }}
                                                                                            />
                                                                                            <input
                                                                                                type="text"
                                                                                                className="form-control"
                                                                                                value={
                                                                                                    attr.value ||
                                                                                                    "#6366f1"
                                                                                                }
                                                                                                onChange={(
                                                                                                    e,
                                                                                                ) => {
                                                                                                    const newAttrs =
                                                                                                        [
                                                                                                            ...itemAttributes,
                                                                                                        ];
                                                                                                    newAttrs[
                                                                                                        index
                                                                                                    ].value =
                                                                                                        e.target.value;
                                                                                                    setItemAttributes(
                                                                                                        newAttrs,
                                                                                                    );
                                                                                                }}
                                                                                                placeholder="#000000"
                                                                                                style={{
                                                                                                    borderRadius:
                                                                                                        "8px",
                                                                                                    fontFamily:
                                                                                                        "monospace",
                                                                                                }}
                                                                                            />
                                                                                        </div>
                                                                                    ) : (
                                                                                        <AttributeMultiValueInput
                                                                                            type={
                                                                                                selectedAttr?.type ===
                                                                                                "number"
                                                                                                    ? "number"
                                                                                                    : "text"
                                                                                            }
                                                                                            placeholder={
                                                                                                selectedAttr
                                                                                                    ? `Ingresa ${selectedAttr.name.toLowerCase()}${selectedAttr?.unit ? ` en ${selectedAttr.unit}` : ""} (Enter para agregar)`
                                                                                                    : "Selecciona un atributo primero"
                                                                                            }
                                                                                            unit={selectedAttr?.unit || ""}
                                                                                            value={attr.value || ""}
                                                                                            disabled={!selectedAttr}
                                                                                            onChange={(newVal) => {
                                                                                                const newAttrs = [
                                                                                                    ...itemAttributes,
                                                                                                ];
                                                                                                newAttrs[
                                                                                                    index
                                                                                                ].value = newVal;
                                                                                                setItemAttributes(
                                                                                                    newAttrs,
                                                                                                );
                                                                                            }}
                                                                                        />
                                                                                    )}
                                                                                </div>

                                                                                {/* Botón eliminar */}
                                                                                <div className="col-auto">
                                                                                    <button
                                                                                        type="button"
                                                                                        className="btn btn-outline-danger btn-sm d-flex align-items-center justify-content-center"
                                                                                        onClick={() => {
                                                                                            setItemAttributes(
                                                                                                itemAttributes.filter(
                                                                                                    (
                                                                                                        _,
                                                                                                        i,
                                                                                                    ) =>
                                                                                                        i !==
                                                                                                        index,
                                                                                                ),
                                                                                            );
                                                                                        }}
                                                                                        title="Eliminar atributo"
                                                                                        style={{
                                                                                            width: "38px",
                                                                                            height: "38px",
                                                                                            borderRadius:
                                                                                                "8px",
                                                                                            marginTop:
                                                                                                "24px",
                                                                                        }}
                                                                                    >
                                                                                        <i className="fas fa-trash-alt"></i>
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                },
                                                            )}

                                                            {/* Botón agregar más al final */}
                                                            <div
                                                                className="add-more-btn text-center py-3 rounded-3 mt-2"
                                                                style={{
                                                                    border: "2px dashed #667eea50",
                                                                    backgroundColor:
                                                                        "#667eea08",
                                                                    cursor: "pointer",
                                                                    transition:
                                                                        "all 0.2s ease",
                                                                }}
                                                                onClick={() => {
                                                                    setItemAttributes(
                                                                        [
                                                                            ...itemAttributes,
                                                                            {
                                                                                attribute_id:
                                                                                    "",
                                                                                value: "",
                                                                                attribute:
                                                                                    null,
                                                                            },
                                                                        ],
                                                                    );
                                                                }}
                                                                onMouseEnter={(
                                                                    e,
                                                                ) => {
                                                                    e.currentTarget.style.backgroundColor =
                                                                        "#667eea15";
                                                                    e.currentTarget.style.borderColor =
                                                                        "#667eea";
                                                                }}
                                                                onMouseLeave={(
                                                                    e,
                                                                ) => {
                                                                    e.currentTarget.style.backgroundColor =
                                                                        "#667eea08";
                                                                    e.currentTarget.style.borderColor =
                                                                        "#667eea50";
                                                                }}
                                                            >
                                                                <i
                                                                    className="fas fa-plus me-2"
                                                                    style={{
                                                                        color: "#667eea",
                                                                    }}
                                                                ></i>
                                                                <span
                                                                    style={{
                                                                        color: "#667eea",
                                                                        fontWeight:
                                                                            "500",
                                                                    }}
                                                                >
                                                                    Agregar otro
                                                                    atributo
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </div>

                        {/* Pestaña: Relacionados */}
                        <div
                            className="tab-pane fade"
                            id="related"
                            role="tabpanel"
                            aria-labelledby="related-tab"
                        >
                            <div className="card border-0 shadow-sm">
                                <div className="card-header">
                                    <h6 className="mb-0">
                                        <i className="fas fa-link me-2"></i>
                                        Productos Relacionados (Manual)
                                    </h6>
                                </div>
                                <div className="card-body">
                                    <div className="alert alert-info">
                                        <i className="fa fa-info-circle me-2"></i>
                                        Aquí puedes elegir manualmente qué productos aparecerán como "Relacionados" o "También te puede interesar" en el detalle de este producto.
                                        Esta selección tiene <strong>prioridad máxima</strong> sobre los Grupos y las sugerencias automáticas de la misma categoría.
                                    </div>

                                    <SelectAPIFormGroup
                                        id="manual-related"
                                        eRef={manualRelatedRef}
                                        searchAPI="/api/admin/items/paginate"
                                        searchBy="name"
                                        label="Seleccionar productos"
                                        dropdownParent="#principal-container"
                                        multiple
                                        onChange={handleManualRelatedChange}
                                    />

                                    {/* Lista de productos seleccionados manualmente */}
                                    <div className='col-12 mt-4'>
                                        <h6 className='mb-3'>
                                            <i className='mdi mdi-package-variant me-2'></i>
                                            Productos Seleccionados
                                            <span className='badge bg-primary ms-2'>{selectedManualRelated.length}</span>
                                        </h6>

                                        {selectedManualRelated.length === 0 && (
                                            <div className='alert alert-light text-center py-3'>
                                                <i className='mdi mdi-basket-outline d-block mb-1' style={{ fontSize: '2rem', opacity: 0.4 }}></i>
                                                <small className='text-muted'>Aún no has seleccionado productos relacionados.</small>
                                            </div>
                                        )}

                                        <div className='row g-2'>
                                            {selectedManualRelated.map((product) => (
                                                <div key={product.id} className='col-md-6 col-lg-4'>
                                                    <div className='card border h-100 shadow-sm mb-0'>
                                                        <div className='row g-0 align-items-center h-100'>
                                                            <div className='col-3'>
                                                                <img
                                                                    src={`/storage/images/item/${product?.image ?? 'undefined'}`}
                                                                    className='img-fluid rounded-start'
                                                                    style={{ height: '70px', objectFit: 'cover', width: '100%' }}
                                                                    alt={product.name}
                                                                    onError={(e) => e.target.src = '/api/cover/thumbnail/null'}
                                                                />
                                                            </div>
                                                            <div className='col-9'>
                                                                <div className='card-body p-2'>
                                                                    <p className='card-title small fw-bold mb-0 line-clamp-2'>{product?.name}</p>
                                                                    {product?.final_price && (
                                                                        <p className='small text-primary mb-1'>
                                                                            {CurrencySymbol()} {Number2Currency(product.final_price)}
                                                                        </p>
                                                                    )}
                                                                    <button
                                                                        type='button'
                                                                        className='btn btn-xs btn-soft-danger mt-1'
                                                                        onClick={() => removeManualRelated(product.id)}
                                                                    >
                                                                        <i className='fa fa-times me-1'></i> Quitar
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
            <Modal
                modalRef={modalImportRef}
                title={"Importar Datos"}
                size="xl"
                onClose={() => {
                    try {
                        if (gridRef.current) {
                            $(gridRef.current).dxDataGrid("instance").refresh();
                        }
                    } catch (e) {
                        console.error("Error refreshing grid on modal close:", e);
                    }
                }}
            >
                <ModalImportItem
                    gridRef={gridRef}
                    modalRef={modalImportRef}
                    excelTemplate={
                        Array.isArray(generals)
                            ? generals.find(
                                (g) =>
                                    g.correlative === "excel_import_template",
                            )?.description
                            : null
                    }
                />
            </Modal>

            {/* Modal para Gestionar Variantes de un Master */}
            {showVariantsManager && (
                <ItemVariantsManager
                    isOpen={showVariantsManager}
                    onClose={() => setShowVariantsManager(false)}
                    item={masterItemForVariants}
                    gridRef={gridRef}
                    onRefreshGrid={refreshGrid}
                />
            )}
        </>
    );
};

CreateReactScript((el, properties) => {
    createRoot(el).render(
        <BaseAdminto {...properties} title="Items">
            <Items {...properties} />
        </BaseAdminto>,
    );
});
