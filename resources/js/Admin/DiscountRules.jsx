import React, { useRef, useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import BaseAdminto from '@Adminto/Base';
import CreateReactScript from '../Utils/CreateReactScript';
import Table from '../Components/Adminto/Table';
import InputFormGroup from '../Components/Adminto/form/InputFormGroup';
import ReactAppend from '../Utils/ReactAppend';
import DxButton from '../Components/dx/DxButton';
import SwitchFormGroup from '@Adminto/form/SwitchFormGroup';
import SelectFormGroup from '../Components/Adminto/form/SelectFormGroup';
import SelectAPIFormGroup from '../Components/Adminto/form/SelectAPIFormGroup';
import TextareaFormGroup from '../Components/Adminto/form/TextareaFormGroup';
import Modal from '../Components/Adminto/Modal';
import Swal from 'sweetalert2';
import DiscountRulesRest from '../Actions/Admin/DiscountRulesRest';
import { renderToString } from 'react-dom/server';
import SetSelectValue from '../Utils/SetSelectValue';
import { CurrencySymbol } from '../Utils/Number2Currency';

const discountRulesRest = new DiscountRulesRest();

const DiscountRules = ({ }) => {
  const gridRef = useRef()
  const modalRef = useRef()
  const conditionsModalRef = useRef()
  // Form elements ref
  const idRef = useRef();
  const nameRef = useRef();
  const descriptionRef = useRef();
  const ruleTypeRef = useRef();
  const activeRef = useRef();
  const priorityRef = useRef();
  const startsAtRef = useRef();
  const endsAtRef = useRef();
  const usageLimitRef = useRef();
  const usageLimitPerCustomerRef = useRef();
  const combinableRef = useRef();
  const stopFurtherRulesRef = useRef();
  
  // Refs para condiciones y acciones
  const minQuantityRef = useRef();
  const minAmountRef = useRef();
  const buyQuantityRef = useRef();
  const buyAmountRef = useRef();
  const getQuantityRef = useRef();
  const minQuantityEachRef = useRef();
  const discountTypeRef = useRef();
  const discountValueRef = useRef();
  const productIdsRef = useRef();
  const categoryIdsRef = useRef();
  const subcategoryIdsRef = useRef();
  const buyCategoryIdsRef = useRef();
  const buySubcategoryIdsRef = useRef();
  const getCategoryIdsRef = useRef();
  const getSubcategoryIdsRef = useRef();
  const requiredProductsRef = useRef();
  const maxDiscountRef = useRef();
  const maxApplicationsRef = useRef();
  const freeProductIdsRef = useRef();

  // Refs y estados para buscador de productos en quantity_discount / buy_x_get_y (BUY)
  const searchBoxRef = useRef();
  const searchTimerRef = useRef(null);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Refs y estados para buscador de productos en buy_x_get_y (GET)
  const getSearchBoxRef = useRef();
  const getSearchTimerRef = useRef(null);
  const [selectedGetProducts, setSelectedGetProducts] = useState([]);
  const [getProductSearch, setGetProductSearch] = useState('');
  const [getSearchResults, setGetSearchResults] = useState([]);
  const [searchingGetProducts, setSearchingGetProducts] = useState(false);
  const [showGetSearchDropdown, setShowGetSearchDropdown] = useState(false);
  
  const [isEditing, setIsEditing] = useState(false);
  const [currentRule, setCurrentRule] = useState(null);
  const [ruleTypes, setRuleTypes] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [conditions, setConditions] = useState({});
  const [actions, setActions] = useState({});
  const [selectedRuleType, setSelectedRuleType] = useState('');

  const formatDateTimeLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const formatDisplayDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const getDefaultConfiguration = (ruleType) => {
    const defaults = {
      'quantity_discount': {
        conditions: { min_quantity: 2, product_ids: [], selected_product_ids: [], category_ids: [], subcategory_ids: [] },
        actions: { discount_type: 'percentage', discount_value: 10 }
      },
      'cart_discount': {
        conditions: { min_amount: 100, currency: 'PEN', apply_on_discounted: 'include' },
        actions: { discount_type: 'percentage', discount_value: 10 }
      },
      'buy_x_get_y': {
        conditions: {
          buy_requirement_type: 'quantity',
          buy_quantity: 1,
          buy_amount: '',
          buy_items_from: 'specific_products',
          buy_product_ids: [],
          selected_buy_product_ids: [],
          product_ids: [],
          buy_category_ids: [],
          buy_subcategory_ids: [],
          buy_items_price_base: 'regular_price',
          get_quantity: 1,
          get_items_from: 'same',
          get_product_ids: [],
          selected_get_product_ids: [],
          get_category_ids: [],
          get_subcategory_ids: [],
          apply_on_price: 'regular_price'
        },
        actions: {
          get_quantity: 1,
          discount_value_type: 'free',
          discount_type: 'percentage',
          discount_value: 100,
          max_applications_per_order: ''
        }
      },
      'tiered_discount': {
        conditions: {
          product_ids: [],
          selected_product_ids: [],
          apply_on_price: 'regular_price',
          tiers: [
            { min_quantity: 3, max_quantity: 5 },
            { min_quantity: 6, max_quantity: 10 },
            { min_quantity: 11, max_quantity: null }
          ]
        },
        actions: {
          tier_discounts: [
            { discount_type: 'percentage', discount_value: 5 },
            { discount_type: 'percentage', discount_value: 10 },
            { discount_type: 'percentage', discount_value: 15 }
          ]
        }
      },
      'bundle_discount': {
        conditions: { required_products: [], selected_product_ids: [], min_quantity_each: 1, apply_on_price: 'regular_price' },
        actions: { discount_type: 'percentage', discount_value: 20 }
      }
    };

    return defaults[ruleType] || {
      conditions: { min_quantity: 1, apply_on_price: 'regular_price' },
      actions: { discount_type: 'percentage', discount_value: 10 }
    };
  };
  const onRuleTypeChange = (ruleType) => {
    setSelectedRuleType(ruleType);
    if (ruleType) {
      const defaultConfig = getDefaultConfiguration(ruleType);
      setConditions(defaultConfig.conditions);
      setActions(defaultConfig.actions);
      if (ruleType !== 'quantity_discount' && ruleType !== 'bundle_discount' && ruleType !== 'tiered_discount' && ruleType !== 'buy_x_get_y') {
        setSelectedProducts([]);
      }
      if (ruleType !== 'buy_x_get_y') {
        setSelectedGetProducts([]);
      }
    } else {
      setConditions({});
      setActions({});
      setSelectedProducts([]);
      setSelectedGetProducts([]);
    }
  };

  useEffect(() => {
    loadAuxiliaryData()
  }, [])

  // Cerrar dropdown de búsqueda al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
      if (getSearchBoxRef.current && !getSearchBoxRef.current.contains(e.target)) {
        setShowGetSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchGetProductsSearch = async (term = '') => {
    setSearchingGetProducts(true);
    try {
      const results = await discountRulesRest.searchItems(term);
      setGetSearchResults(results || []);
    } catch (error) {
      console.error('Error buscando productos para beneficio:', error);
      setGetSearchResults([]);
    } finally {
      setSearchingGetProducts(false);
    }
  };

  const selectedMasterGetAgrupadores = useMemo(() => {
    return new Set(
      selectedGetProducts
        .filter((p) => p.is_master && p.agrupador)
        .map((p) => p.agrupador)
    );
  }, [selectedGetProducts]);

  const handleGetProductSearchChange = (value) => {
    setGetProductSearch(value);
    setShowGetSearchDropdown(true);
    if (getSearchTimerRef.current) clearTimeout(getSearchTimerRef.current);
    getSearchTimerRef.current = setTimeout(() => {
      fetchGetProductsSearch(value);
    }, 250);
  };

  const handleAddGetProduct = (prod) => {
    if (!prod?.id) return;
    setSelectedGetProducts((prev) => {
      if (prev.some((p) => String(p.id) === String(prod.id))) {
        return prev;
      }
      let updated;
      if (prod.is_master && prod.agrupador) {
        const filtered = prev.filter(
          (p) => !(!p.is_master && p.agrupador && p.agrupador === prod.agrupador)
        );
        updated = [prod, ...filtered];
      } else {
        if (!prod.is_master && prod.agrupador && prev.some((p) => p.is_master && p.agrupador === prod.agrupador)) {
          return prev;
        }
        updated = [prod, ...prev];
      }
      const updatedIds = updated.map((p) => p.id);
      setConditions((prevCond) => ({
        ...prevCond,
        get_product_ids: updatedIds,
        selected_get_product_ids: updatedIds,
      }));
      return updated;
    });
    setGetProductSearch('');
    setShowGetSearchDropdown(false);
  };

  const handleRemoveGetProduct = (productId) => {
    setSelectedGetProducts((prev) => {
      const updated = prev.filter((p) => String(p.id) !== String(productId));
      const updatedIds = updated.map((p) => p.id);
      setConditions((prevCond) => ({
        ...prevCond,
        get_product_ids: updatedIds,
        selected_get_product_ids: updatedIds,
      }));
      return updated;
    });
  };

  const handleClearAllGetProducts = () => {
    setSelectedGetProducts([]);
    setConditions((prevCond) => ({
      ...prevCond,
      get_product_ids: [],
      selected_get_product_ids: [],
    }));
  };

  const fetchProductsSearch = async (term = '') => {
    setSearchingProducts(true);
    try {
      const results = await discountRulesRest.searchItems(term);
      setSearchResults(results || []);
    } catch (error) {
      console.error('Error buscando productos:', error);
      setSearchResults([]);
    } finally {
      setSearchingProducts(false);
    }
  };

  const selectedMasterAgrupadores = useMemo(() => {
    return new Set(
      selectedProducts
        .filter((p) => p.is_master && p.agrupador)
        .map((p) => p.agrupador)
    );
  }, [selectedProducts]);

  const handleProductSearchChange = (value) => {
    setProductSearch(value);
    setShowSearchDropdown(true);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      fetchProductsSearch(value);
    }, 250);
  };

  const deduplicateLoadedProducts = (prods) => {
    if (!Array.isArray(prods)) return [];
    const masterAgrupadores = new Set(
      prods.filter((p) => p.is_master && p.agrupador).map((p) => p.agrupador)
    );
    return prods.filter((p) => {
      if (!p.is_master && p.agrupador && masterAgrupadores.has(p.agrupador)) {
        return false;
      }
      return true;
    });
  };

  const setSwitchValue = (element, value) => {
    if (!element) return;
    const isChecked = Boolean(value === 1 || value === '1' || value === true);
    element.checked = isChecked;
    $(element).prop('checked', isChecked);
    $(element).next('.switchery').remove();
    if (typeof Switchery !== 'undefined') {
      new Switchery(element, { size: 'small', color: '#64b0f2' });
    }
  };

  const handleAddProduct = (prod) => {
    if (!prod?.id) return;
    setSelectedProducts((prev) => {
      if (prev.some((p) => String(p.id) === String(prod.id))) {
        return prev;
      }
      let updated;
      // Si se agrega un master, reemplazar variaciones individuales del mismo agrupador
      if (prod.is_master && prod.agrupador) {
        const filtered = prev.filter(
          (p) => !(!p.is_master && p.agrupador && p.agrupador === prod.agrupador)
        );
        updated = [prod, ...filtered];
      } else {
        // Si es variación pero su master ya está seleccionado, no duplicar
        if (!prod.is_master && prod.agrupador && prev.some((p) => p.is_master && p.agrupador === prod.agrupador)) {
          return prev;
        }
        updated = [prod, ...prev];
      }
      const updatedIds = updated.map((p) => p.id);
      setConditions((prevCond) => ({
        ...prevCond,
        product_ids: updatedIds,
        selected_product_ids: updatedIds,
        required_products: updatedIds,
      }));
      return updated;
    });
    setProductSearch('');
    setShowSearchDropdown(false);
  };

  const handleRemoveProduct = (productId) => {
    setSelectedProducts((prev) => {
      const updated = prev.filter((p) => String(p.id) !== String(productId));
      const updatedIds = updated.map((p) => p.id);
      setConditions((prevCond) => ({
        ...prevCond,
        product_ids: updatedIds,
        selected_product_ids: updatedIds
      }));
      return updated;
    });
  };

  const handleClearAllProducts = () => {
    setSelectedProducts([]);
    setConditions((prevCond) => ({
      ...prevCond,
      product_ids: [],
      selected_product_ids: []
    }));
  };

  const loadAuxiliaryData = async () => {
    const [ruleTypesData, productsData, categoriesData] = await Promise.all([
      discountRulesRest.getRuleTypes(),
      discountRulesRest.getProducts(),
      discountRulesRest.getCategories()
    ])
    
    setRuleTypes(ruleTypesData)
    setProducts(productsData)
    setCategories(categoriesData)
  }
  const onModalOpen = (data) => {
    if (data?.id) {
      setIsEditing(true)
      setCurrentRule(data)
    } else {
      setIsEditing(false)
      setCurrentRule(null)
    }

    idRef.current.value = data?.id ?? ''
    nameRef.current.value = data?.name ?? ''
    descriptionRef.current.value = data?.description ?? ''
    
    const ruleType = data?.rule_type ?? '';
    setSelectedRuleType(ruleType);
    
    // Cargar productos seleccionados si existen (BUY y GET)
    const cond = data?.conditions
      ? (typeof data.conditions === 'string' ? JSON.parse(data.conditions) : data.conditions)
      : null;
    const act = data?.actions
      ? (typeof data.actions === 'string' ? JSON.parse(data.actions) : data.actions)
      : null;

    const initialProductIds = cond?.buy_product_ids || cond?.selected_buy_product_ids || cond?.required_products || cond?.selected_product_ids || cond?.product_ids || [];
    if (Array.isArray(initialProductIds) && initialProductIds.length > 0) {
      discountRulesRest.getProductsByIds(initialProductIds).then((prods) => {
        const cleaned = deduplicateLoadedProducts(prods || []);
        setSelectedProducts(cleaned);
      });
    } else {
      setSelectedProducts([]);
    }

    const initialGetProductIds = cond?.get_product_ids || cond?.selected_get_product_ids || act?.free_product_ids || [];
    if (Array.isArray(initialGetProductIds) && initialGetProductIds.length > 0) {
      discountRulesRest.getProductsByIds(initialGetProductIds).then((prods) => {
        const cleaned = deduplicateLoadedProducts(prods || []);
        setSelectedGetProducts(cleaned);
      });
    } else {
      setSelectedGetProducts([]);
    }
    
    if (ruleTypeRef.current) {
      $(ruleTypeRef.current).val(ruleType).trigger('change')
      // Configurar el evento change para jQuery select
      $(ruleTypeRef.current).off('change.ruleType').on('change.ruleType', function() {
        const selectedType = $(this).val();
        onRuleTypeChange(selectedType);
      });
    }
      priorityRef.current.value = data?.priority ?? 0;
    startsAtRef.current.value = data?.starts_at ? formatDateTimeLocal(new Date(data.starts_at)) : '';
    endsAtRef.current.value = data?.ends_at ? formatDateTimeLocal(new Date(data.ends_at)) : '';
    usageLimitRef.current.value = data?.usage_limit ?? ''
    usageLimitPerCustomerRef.current.value = data?.usage_limit_per_customer ?? ''
    
    // Set switches reinicializando Switchery con el valor real del registro actual
    const isActive = data ? (data.active === 1 || data.active === '1' || data.active === true) : true;
    const isCombinable = data ? (data.combinable === 1 || data.combinable === '1' || data.combinable === true) : false;
    const isStopFurther = data ? (data.stop_further_rules === 1 || data.stop_further_rules === '1' || data.stop_further_rules === true) : false;

    setSwitchValue(activeRef.current, isActive);
    setSwitchValue(combinableRef.current, isCombinable);
    setSwitchValue(stopFurtherRulesRef.current, isStopFurther);
 
    if (data?.conditions || data?.actions) {
      const parsedConditions = typeof data.conditions === 'string' 
        ? JSON.parse(data.conditions) 
        : data.conditions || {};
      const parsedActions = typeof data.actions === 'string' 
        ? JSON.parse(data.actions) 
        : data.actions || {};
        
      
      setConditions(parsedConditions);
      setActions(parsedActions);
    } else if (ruleType) {
      // Si es una nueva regla, aplicar configuración por defecto
      const defaultConfig = getDefaultConfiguration(ruleType);
      setConditions(defaultConfig.conditions);
      setActions(defaultConfig.actions);
    } else {
      setConditions({})
      setActions({})
    }

    $(modalRef.current).modal('show')
  }
  const onModalSubmit = async (e) => {
    e.preventDefault()

    // Validar la configuración antes de guardar
    if (!validateRuleConfiguration()) {
      return;
    }

    const currentRuleType = $(ruleTypeRef.current).val();
    const currentFields = getFieldValues();

    const finalConditions = {
      ...conditions,
      ...currentFields.conditions,
    };

    if (currentRuleType === 'quantity_discount' || currentRuleType === 'bundle_discount' || currentRuleType === 'tiered_discount') {
      const prodIds = selectedProducts.map(p => p.id);
      finalConditions.product_ids = prodIds;
      finalConditions.selected_product_ids = prodIds;
      if (currentRuleType === 'bundle_discount') {
        finalConditions.required_products = prodIds;
        finalConditions.min_quantity_each = parseInt(minQuantityEachRef.current?.value) || finalConditions.min_quantity_each || 1;
      }
    }

    finalConditions.apply_on_price = conditions.apply_on_price || 'regular_price';
    finalConditions.apply_on_discounted = conditions.apply_on_discounted || 'include';

    const finalActions = {
      ...actions,
      ...currentFields.actions,
    };

    const request = {
      id: idRef.current.value || undefined,
      name: nameRef.current.value,
      description: descriptionRef.current.value,
      rule_type: currentRuleType,
      active: activeRef.current ? Boolean(activeRef.current.checked) : true,
      priority: parseInt(priorityRef.current.value) || 0,
      starts_at: startsAtRef.current.value || null,
      ends_at: endsAtRef.current.value || null,
      usage_limit: parseInt(usageLimitRef.current.value) || null,
      usage_limit_per_customer: parseInt(usageLimitPerCustomerRef.current.value) || null,
      combinable: combinableRef.current ? Boolean(combinableRef.current.checked) : false,
      stop_further_rules: stopFurtherRulesRef.current ? Boolean(stopFurtherRulesRef.current.checked) : false,
      conditions: finalConditions,
      actions: finalActions
    }

    const result = await discountRulesRest.save(request)
    if (!result) return

    $(gridRef.current).dxDataGrid('instance').refresh()
    $(modalRef.current).modal('hide')
    
    // Mostrar mensaje de éxito
    Swal.fire({
      icon: 'success',
      title: '¡Guardado!',
      text: isEditing ? 'La regla ha sido actualizada correctamente' : 'La nueva regla ha sido creada correctamente',
      timer: 2000,
      showConfirmButton: false
    });
  }
  const onBooleanChange = async ({ id, field, value }) => {
        const result = await discountRulesRest.boolean({ id, field, value });
        if (!result) return;
        $(gridRef.current).dxDataGrid("instance").refresh();
    };

  const onDuplicateClicked = async (id) => {
    const result = await discountRulesRest.duplicate(id)
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()
  }

  const onResetUsageClicked = async (data) => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Reiniciar stock de uso?',
      text: `Se restablecerá el contador de usos de "${data?.name || 'esta regla'}" a 0. ¿Estás seguro de continuar?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, reiniciar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#f1556c'
    });
    if (!isConfirmed) return;
    const result = await discountRulesRest.resetUsage(data.id);
    if (!result) return;
    $(gridRef.current).dxDataGrid('instance').refresh();
    Swal.fire({
      icon: 'success',
      title: '¡Stock reiniciado!',
      text: 'El stock de uso ha sido reiniciado a 0 correctamente.',
      timer: 2000,
      showConfirmButton: false
    });
  };

  const onDeleteClicked = async (id) => {
    const { isConfirmed } = await Swal.fire({
      title: 'Eliminar regla de descuento',
      text: '¿Estás seguro de eliminar esta regla?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    })
    if (!isConfirmed) return
    const result = await discountRulesRest.delete(id)
    if (!result) return
    $(gridRef.current).dxDataGrid('instance').refresh()  }
  const openConditionsModal = () => {
    
    // Mostrar el modal primero
    $(conditionsModalRef.current).modal('show');
    
    // Si hay condiciones o acciones guardadas (indicando que es una regla existente), cargarlas
    if (Object.keys(conditions).length > 0 || Object.keys(actions).length > 0) {
      
      // Esperar a que el modal esté completamente visible
      $(conditionsModalRef.current).one('shown.bs.modal', () => {
        setTimeout(() => {
          setFieldValues({ conditions, actions });
        }, 500);
      });
    }
  }

  const getStatusBadge = (rule) => {
    const status = rule.status || 'Activa'
    const colors = {
      'Activa': 'success',
      'Inactiva': 'secondary',
      'Programada': 'info',
      'Expirada': 'warning',
      'Agotada': 'danger'
    }
    return `<span class="badge badge-${colors[status] || 'secondary'}">${status}</span>`
  }

  const formatRuleDescription = (rule) => {
    const conditions = rule.conditions || {}
    const actions = rule.actions || {}
    
    let description = rule.description || ''
    
    // Generar descripción automática basada en el tipo
    if (rule.rule_type === 'quantity_discount' && conditions.min_quantity && actions.discount_value) {
      description = `Compra ${conditions.min_quantity}+ items → ${actions.discount_value}${actions.discount_type === 'percentage' ? '%' : ' soles'} desc.`
    } else if (rule.rule_type === 'cart_discount' && conditions.min_amount && actions.discount_value) {
      const scopeNote = conditions.apply_on_discounted === 'exclude' ? ' (solo sin desc. previo)' : '';
      description = `Compras desde ${CurrencySymbol()} ${conditions.min_amount} → ${actions.discount_value}${actions.discount_type === 'percentage' ? '%' : ' soles'} desc.${scopeNote}`
    } else if (rule.rule_type === 'buy_x_get_y') {
      const buyText = (conditions.buy_requirement_type === 'amount')
        ? `Compras desde ${CurrencySymbol()} ${conditions.buy_amount || 0}`
        : `Compra ${conditions.buy_quantity || 1}`;
      const getQty = actions.get_quantity || conditions.get_quantity || 1;
      let getVal = `${getQty} gratis`;
      if (actions.discount_value_type === 'percentage') {
        getVal = `${getQty} con ${actions.discount_value}% desc.`;
      } else if (actions.discount_value_type === 'fixed_amount') {
        getVal = `${getQty} con ${CurrencySymbol()} ${actions.discount_value} desc. c/u`;
      }
      description = `${buyText} → lleva ${getVal}`;
    } else if (rule.rule_type === 'tiered_discount' && conditions.tiers && conditions.tiers.length > 0) {
      const tierParts = conditions.tiers.map((tier, idx) => {
        const val = actions.tier_discounts?.[idx]?.discount_value ?? tier.discount_value ?? 0;
        const type = (actions.tier_discounts?.[idx]?.discount_type ?? tier.discount_type) === 'fixed' ? ' soles' : '%';
        const maxText = tier.max_quantity ? ` a ${tier.max_quantity}` : '+';
        return `${tier.min_quantity}${maxText} items: ${val}${type}`;
      });
      description = `Escalonado: ${tierParts.join(' | ')}`;
    } else if (rule.rule_type === 'bundle_discount' && actions.discount_value) {
      const type = actions.discount_type === 'percentage' ? '%' : ' soles';
      const bundleCount = conditions.required_products?.length || conditions.selected_product_ids?.length || conditions.product_ids?.length || 0;
      const minQty = conditions.min_quantity_each || 1;
      const priceBaseText = conditions.apply_on_price === 'discounted_price' ? ' (precio oferta)' : ' (precio normal)';
      description = `Paquete de ${bundleCount} productos (${minQty} de c/u) → ${actions.discount_value}${type} desc.${priceBaseText}`;
    }
    
    return description
  }
  // Función para actualizar condiciones
  const updateCondition = (key, value) => {
    setConditions(prev => ({ ...prev, [key]: value }));
  };

  // Función para actualizar acciones
  const updateAction = (key, value) => {
    setActions(prev => ({ ...prev, [key]: value }));
  };

  // Función para obtener valores de los campos usando refs
  const getFieldValues = () => {
    const fieldValues = {
      conditions: {},
      actions: {}
    };

    // Obtener valores de condiciones
    if (minQuantityRef.current) fieldValues.conditions.min_quantity = parseInt(minQuantityRef.current.value) || 1;
    if (minAmountRef.current) fieldValues.conditions.min_amount = parseFloat(minAmountRef.current.value) || 0;
    if (buyQuantityRef.current) fieldValues.conditions.buy_quantity = parseInt(buyQuantityRef.current.value) || 1;
    if (minQuantityEachRef.current) fieldValues.conditions.min_quantity_each = parseInt(minQuantityEachRef.current.value) || 1;

    // Obtener valores de select API para condiciones
    if (selectedRuleType === 'quantity_discount' || selectedRuleType === 'bundle_discount') {
      const prodIds = selectedProducts.map(p => p.id);
      fieldValues.conditions.product_ids = prodIds;
      fieldValues.conditions.selected_product_ids = prodIds;
      if (selectedRuleType === 'bundle_discount') {
        fieldValues.conditions.required_products = prodIds;
      }
    } else if (productIdsRef.current) {
      const selectedProductsVal = $(productIdsRef.current).val();
      fieldValues.conditions.product_ids = selectedProductsVal || [];
    }
    fieldValues.conditions.apply_on_price = conditions.apply_on_price || 'regular_price';
    fieldValues.conditions.apply_on_discounted = conditions.apply_on_discounted || 'include';
    if (categoryIdsRef.current) {
      const selectedCategories = $(categoryIdsRef.current).val();
      fieldValues.conditions.category_ids = selectedCategories || [];
    }
    if (subcategoryIdsRef.current) {
      const selectedSubcategories = $(subcategoryIdsRef.current).val();
      fieldValues.conditions.subcategory_ids = selectedSubcategories || [];
    }
    if (requiredProductsRef.current) {
      const selectedRequired = $(requiredProductsRef.current).val();
      fieldValues.conditions.required_products = selectedRequired || [];
    }

    // Obtener valores de acciones
    if (discountTypeRef.current) fieldValues.actions.discount_type = discountTypeRef.current.value;
    if (discountValueRef.current) fieldValues.actions.discount_value = parseFloat(discountValueRef.current.value) || 0;
    if (maxDiscountRef.current) fieldValues.actions.max_discount = parseFloat(maxDiscountRef.current.value) || null;
    if (getQuantityRef.current) fieldValues.actions.get_quantity = parseInt(getQuantityRef.current.value) || 1;

    // Obtener valores de select API para acciones
    if (freeProductIdsRef.current) {
      const selectedFree = $(freeProductIdsRef.current).val();
      fieldValues.actions.free_product_ids = selectedFree || [];
    }

    // Configuración específica para buy_x_get_y (estilo Shopify BXGY)
    if (selectedRuleType === 'buy_x_get_y') {
      fieldValues.conditions.buy_requirement_type = conditions.buy_requirement_type || 'quantity';
      if (fieldValues.conditions.buy_requirement_type === 'amount') {
        fieldValues.conditions.buy_amount = parseFloat(buyAmountRef.current?.value) || 0;
      } else {
        fieldValues.conditions.buy_quantity = parseInt(buyQuantityRef.current?.value) || 1;
      }

      fieldValues.conditions.buy_items_from = conditions.buy_items_from || 'specific_products';
      if (fieldValues.conditions.buy_items_from === 'specific_products') {
        const prodIds = selectedProducts.map(p => p.id);
        fieldValues.conditions.buy_product_ids = prodIds;
        fieldValues.conditions.selected_buy_product_ids = prodIds;
        fieldValues.conditions.product_ids = prodIds;
        fieldValues.conditions.selected_product_ids = prodIds;
      } else {
        fieldValues.conditions.buy_category_ids = $(buyCategoryIdsRef.current).val() || [];
        fieldValues.conditions.buy_subcategory_ids = $(buySubcategoryIdsRef.current).val() || [];
      }

      const getQty = parseInt(getQuantityRef.current?.value) || 1;
      fieldValues.conditions.get_quantity = getQty;
      fieldValues.actions.get_quantity = getQty;

      fieldValues.conditions.get_items_from = conditions.get_items_from || 'same';
      if (fieldValues.conditions.get_items_from === 'specific_products') {
        const getProdIds = selectedGetProducts.map(p => p.id);
        fieldValues.conditions.get_product_ids = getProdIds;
        fieldValues.conditions.selected_get_product_ids = getProdIds;
        fieldValues.actions.free_product_ids = getProdIds;
      } else if (fieldValues.conditions.get_items_from === 'categories') {
        fieldValues.conditions.get_category_ids = $(getCategoryIdsRef.current).val() || [];
        fieldValues.conditions.get_subcategory_ids = $(getSubcategoryIdsRef.current).val() || [];
      }

      fieldValues.actions.discount_value_type = actions.discount_value_type || 'free';
      if (fieldValues.actions.discount_value_type === 'free') {
        fieldValues.actions.discount_type = 'percentage';
        fieldValues.actions.discount_value = 100;
      } else if (fieldValues.actions.discount_value_type === 'percentage') {
        fieldValues.actions.discount_type = 'percentage';
        fieldValues.actions.discount_value = parseFloat(discountValueRef.current?.value) || 0;
      } else {
        fieldValues.actions.discount_type = 'fixed';
        fieldValues.actions.discount_value = parseFloat(discountValueRef.current?.value) || 0;
      }

      const maxAppVal = maxApplicationsRef.current?.value;
      fieldValues.actions.max_applications_per_order = (maxAppVal !== '' && maxAppVal !== undefined && maxAppVal !== null && parseInt(maxAppVal) >= 1)
        ? parseInt(maxAppVal)
        : null;

      fieldValues.conditions.apply_on_price = conditions.apply_on_price || 'regular_price';
      fieldValues.conditions.buy_items_price_base = conditions.buy_items_price_base || 'regular_price';
    }

    return fieldValues;
  };  // Función para establecer valores en los campos usando refs
  const setFieldValues = (ruleData) => {
    const conditionsData = ruleData.conditions || {};
    const actionsData = ruleData.actions || {};

    // Establecer valores de condiciones
    if (minQuantityRef.current) {
      minQuantityRef.current.value = conditionsData.min_quantity || '';
    }
    if (minAmountRef.current) {
      minAmountRef.current.value = conditionsData.min_amount || '';
    }
    if (buyQuantityRef.current) {
      buyQuantityRef.current.value = conditionsData.buy_quantity || '';
    }
    if (buyAmountRef.current) {
      buyAmountRef.current.value = conditionsData.buy_amount || '';
    }
    if (maxApplicationsRef.current) {
      maxApplicationsRef.current.value = actionsData.max_applications_per_order || '';
    }
    if (minQuantityEachRef.current) {
      minQuantityEachRef.current.value = conditionsData.min_quantity_each || 1;
    }
    if (conditionsData.apply_on_price) {
      updateCondition('apply_on_price', conditionsData.apply_on_price);
    }
    if (conditionsData.buy_items_price_base) {
      updateCondition('buy_items_price_base', conditionsData.buy_items_price_base);
    }

    // Establecer valores de acciones
    if (discountTypeRef.current) {
      discountTypeRef.current.value = actionsData.discount_type || 'percentage';
    }
    if (discountValueRef.current) {
      discountValueRef.current.value = actionsData.discount_value || '';
    }
    if (maxDiscountRef.current) {
      maxDiscountRef.current.value = actionsData.max_discount || '';
    }
    if (getQuantityRef.current) {
      getQuantityRef.current.value = actionsData.get_quantity || '';
    }    // Para los selects API, necesitamos cargar los datos desde la API y usar SetSelectValue
    const setSelectValues = async () => {
      
      try {
        // Cargar productos si se necesitan para otras reglas
        if (productIdsRef.current && conditionsData.product_ids && Array.isArray(conditionsData.product_ids) && conditionsData.product_ids.length > 0) {
          const productsToSet = await discountRulesRest.getProductsByIds(conditionsData.product_ids);
          SetSelectValue(productIdsRef.current, productsToSet, "id", "name");
        }
        
        // Cargar categorías si se necesitan
        if (categoryIdsRef.current && conditionsData.category_ids && Array.isArray(conditionsData.category_ids) && conditionsData.category_ids.length > 0) {
          const categoriesToSet = await discountRulesRest.getCategoriesByIds(conditionsData.category_ids);
          SetSelectValue(categoryIdsRef.current, categoriesToSet, "id", "name");
        }

        // Cargar subcategorías si se necesitan
        if (subcategoryIdsRef.current && conditionsData.subcategory_ids && Array.isArray(conditionsData.subcategory_ids) && conditionsData.subcategory_ids.length > 0) {
          const subcategoriesToSet = await discountRulesRest.getSubcategoriesByIds(conditionsData.subcategory_ids);
          SetSelectValue(subcategoryIdsRef.current, subcategoriesToSet, "id", "name");
        }

        // Cargar categorías BUY para buy_x_get_y
        if (buyCategoryIdsRef.current && (conditionsData.buy_category_ids || conditionsData.category_ids)) {
          const buyCatIds = conditionsData.buy_category_ids || conditionsData.category_ids;
          if (Array.isArray(buyCatIds) && buyCatIds.length > 0) {
            const categoriesToSet = await discountRulesRest.getCategoriesByIds(buyCatIds);
            SetSelectValue(buyCategoryIdsRef.current, categoriesToSet, "id", "name");
          }
        }
        if (buySubcategoryIdsRef.current && (conditionsData.buy_subcategory_ids || conditionsData.subcategory_ids)) {
          const buySubIds = conditionsData.buy_subcategory_ids || conditionsData.subcategory_ids;
          if (Array.isArray(buySubIds) && buySubIds.length > 0) {
            const subcategoriesToSet = await discountRulesRest.getSubcategoriesByIds(buySubIds);
            SetSelectValue(buySubcategoryIdsRef.current, subcategoriesToSet, "id", "name");
          }
        }

        // Cargar categorías GET para buy_x_get_y
        if (getCategoryIdsRef.current && conditionsData.get_category_ids && Array.isArray(conditionsData.get_category_ids) && conditionsData.get_category_ids.length > 0) {
          const categoriesToSet = await discountRulesRest.getCategoriesByIds(conditionsData.get_category_ids);
          SetSelectValue(getCategoryIdsRef.current, categoriesToSet, "id", "name");
        }
        if (getSubcategoryIdsRef.current && conditionsData.get_subcategory_ids && Array.isArray(conditionsData.get_subcategory_ids) && conditionsData.get_subcategory_ids.length > 0) {
          const subcategoriesToSet = await discountRulesRest.getSubcategoriesByIds(conditionsData.get_subcategory_ids);
          SetSelectValue(getSubcategoryIdsRef.current, subcategoriesToSet, "id", "name");
        }
        
        // Cargar productos requeridos si se necesitan
        if (requiredProductsRef.current && conditionsData.required_products && Array.isArray(conditionsData.required_products) && conditionsData.required_products.length > 0) {
          const requiredToSet = await discountRulesRest.getProductsByIds(conditionsData.required_products);
          SetSelectValue(requiredProductsRef.current, requiredToSet, "id", "name");
        }
          // Cargar productos gratis si se necesitan
        if (freeProductIdsRef.current && actionsData.free_product_ids && Array.isArray(actionsData.free_product_ids) && actionsData.free_product_ids.length > 0) {
          const freeToSet = await discountRulesRest.getProductsByIds(actionsData.free_product_ids);
          SetSelectValue(freeProductIdsRef.current, freeToSet, "id", "name");
        }
        
      } catch (error) {
        console.error('Error cargando datos para selects:', error);
      }
    };

    // Establecer valores de select de forma asíncrona
    setTimeout(() => setSelectValues(), 300);
    setTimeout(() => setSelectValues(), 700);
    setTimeout(() => setSelectValues(), 1200);
  };
  // Renderizar formulario de condiciones según el tipo de regla
  const renderConditionsForm = () => {
    switch (selectedRuleType) {
      case 'quantity_discount':
        // Filtrar productos que ya están seleccionados o que son variaciones de un master seleccionado
        // "Si selecciono uno ya no debería aparecer en el select para ser escogible"
        const filteredSearchResults = searchResults.filter((prod) => {
          const isDirectlyAdded = selectedProducts.some((p) => String(p.id) === String(prod.id));
          const isCoveredByMaster = !prod.is_master && prod.agrupador && selectedMasterAgrupadores.has(prod.agrupador);
          return !isDirectlyAdded && !isCoveredByMaster;
        });

        return (
          <>
            <InputFormGroup 
              eRef={minQuantityRef}
              label="Cantidad mínima requerida"
              type="number"
              min="1"
              required
              specification="El cliente debe comprar al menos esta cantidad total de los productos que califiquen"
            />

            {/* Selector de productos específicos con soporte Master y Simples */}
            <div className="mb-3">
              <label className="form-label fw-semibold mb-1">
                Productos específicos (opcional)
              </label>
              <div className="position-relative" ref={searchBoxRef}>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className={`fa ${searchingProducts ? 'fa-spinner fa-spin' : 'fa-search'} text-muted`}></i>
                  </span>
                  <input
                    type="text"
                    value={productSearch}
                    onFocus={() => {
                      setShowSearchDropdown(true);
                      if (searchResults.length === 0) {
                        fetchProductsSearch(productSearch);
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
                        setProductSearch('');
                        fetchProductsSearch('');
                      }}
                    >
                      <i className="fa fa-times"></i>
                    </button>
                  )}
                </div>

                {showSearchDropdown && (
                  <div
                    className="position-absolute start-0 end-0 bg-white border rounded shadow-lg mt-1"
                    style={{ zIndex: 1060, maxHeight: '250px', overflowY: 'auto' }}
                  >
                    {searchingProducts ? (
                      <div className="p-3 text-center text-muted small">
                        <i className="fa fa-spinner fa-spin mr-1"></i> Buscando productos...
                      </div>
                    ) : filteredSearchResults.length === 0 ? (
                      <div className="p-3 text-center text-muted small">
                        {searchResults.length > 0 
                          ? "Todos los productos encontrados ya están agregados" 
                          : `No se encontraron productos para "${productSearch}"`}
                      </div>
                    ) : (
                      filteredSearchResults.map((prod) => {
                        const imgSrc = prod.image
                          ? `/storage/images/item/${prod.image}`
                          : '/api/cover/thumbnail/null';

                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => handleAddProduct(prod)}
                            className="w-100 text-start border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between gap-2 bg-white"
                            style={{ cursor: 'pointer' }}
                          >
                            <div className="d-flex align-items-center gap-2 overflow-hidden">
                              <img
                                src={imgSrc}
                                alt={prod.name}
                                className="rounded border flex-shrink-0"
                                style={{ width: '36px', height: '36px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                              />
                              <div className="flex-grow-1">
                                <div className="fw-semibold small text-break">
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge badge-primary">
                                      Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                    </span>
                                  ) : (
                                    <span className="badge badge-secondary">
                                      {prod.agrupador ? 'Variación' : 'Producto simple'}
                                    </span>
                                  )}
                                  {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <span className="btn btn-xs btn-soft-primary flex-shrink-0">
                              <i className="fa fa-plus mr-1"></i> Agregar
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              <small className="form-text text-muted">
                Si agregas un producto <strong>Master</strong>, se incluirán automáticamente sus variaciones. Si seleccionas uno, dejará de aparecer en la lista para elegir. Si no seleccionas ninguno, aplicará a todos los productos (o a las categorías/subcategorías seleccionadas).
              </small>

              {/* Lista de productos seleccionados */}
              {selectedProducts.length > 0 && (
                <div className="mt-2 border rounded p-2 bg-light" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="fw-bold text-muted">Productos seleccionados ({selectedProducts.length}):</small>
                    <button
                      type="button"
                      className="btn btn-link btn-xs text-danger p-0"
                      onClick={handleClearAllProducts}
                    >
                      Limpiar todos
                    </button>
                  </div>
                  {selectedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="d-flex align-items-center justify-content-between p-2 border rounded mb-1 bg-white gap-2"
                    >
                      <div className="d-flex align-items-start gap-2 flex-grow-1 overflow-hidden">
                        <img
                          src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                          alt={prod.name}
                          className="rounded border flex-shrink-0 mt-1"
                          style={{ width: '32px', height: '32px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                          onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                        />
                        <div className="flex-grow-1">
                          <div className="small fw-semibold text-break" style={{ lineHeight: '1.3' }}>
                            {prod.name}
                          </div>
                          <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                            {prod.is_master ? (
                              <span className="badge badge-primary">Master (+{prod.variants_count || 0} var.)</span>
                            ) : (
                              <span className="badge badge-secondary">{prod.agrupador ? 'Variación' : 'Producto simple'}</span>
                            )}
                            {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                            {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-danger border-0 flex-shrink-0"
                        onClick={() => handleRemoveProduct(prod.id)}
                        title="Quitar producto"
                      >
                        <i className="fa fa-times"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <SelectAPIFormGroup
              eRef={categoryIdsRef}
              label="Categorías específicas (opcional)"
              searchAPI="/api/admin/categories/paginate"
              searchBy="name"
              dropdownParent="#conditions-actions-form"
              multiple
              tags
              specification="Si no selecciona ninguna, aplicará a todas las categorías"
            />

            <SelectAPIFormGroup
              eRef={subcategoryIdsRef}
              label="Subcategorías específicas (opcional)"
              searchAPI="/api/admin/subcategories/paginate"
              searchBy="name"
              dropdownParent="#conditions-actions-form"
              multiple
              tags
              specification="Opcional. Permite enfocar el descuento en subcategorías específicas"
            />
          </>
        );

      case 'cart_discount':
        return (
          <>
            <InputFormGroup 
              eRef={minAmountRef}
              label="Monto mínimo del carrito"
              type="number"
              min="0"
              step="0.01"
              required
              prefix={CurrencySymbol()}
              specification="El carrito debe alcanzar este monto mínimo (solo productos, sin incluir envío)"
            />

            {/* Opciones de alcance del descuento */}
            <div className="form-group mb-3">
              <label className="font-weight-bold d-block mb-1">
                ¿Sobre qué productos del carrito se aplica el descuento?
              </label>
              <div className="form-check mb-2">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_discounted_cart"
                  id="cart_apply_include"
                  value="include"
                  checked={(conditions.apply_on_discounted || 'include') === 'include'}
                  onChange={(e) => updateCondition('apply_on_discounted', e.target.value)}
                />
                <label className="form-check-label" htmlFor="cart_apply_include">
                  <strong>Total del carrito (incluyendo productos con descuento) (por defecto)</strong>
                  <div className="text-muted small">El descuento se aplica sobre el subtotal de todos los productos del carrito.</div>
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_discounted_cart"
                  id="cart_apply_exclude"
                  value="exclude"
                  checked={conditions.apply_on_discounted === 'exclude'}
                  onChange={(e) => updateCondition('apply_on_discounted', e.target.value)}
                />
                <label className="form-check-label" htmlFor="cart_apply_exclude">
                  <strong>Solo productos sin descuento previo</strong>
                  <div className="text-muted small">El descuento se evalúa y aplica únicamente sobre los productos que no tengan descuento previo de oferta ni descuentos de otras reglas.</div>
                </label>
              </div>
            </div>
          </>
        );

      case 'buy_x_get_y':
        const filteredBuySearchResults = searchResults.filter((prod) => {
          const isDirectlyAdded = selectedProducts.some((p) => String(p.id) === String(prod.id));
          const isCoveredByMaster = !prod.is_master && prod.agrupador && selectedMasterAgrupadores.has(prod.agrupador);
          return !isDirectlyAdded && !isCoveredByMaster;
        });

        const filteredGetSearchResults = getSearchResults.filter((prod) => {
          const isDirectlyAdded = selectedGetProducts.some((p) => String(p.id) === String(prod.id));
          const isCoveredByMaster = !prod.is_master && prod.agrupador && selectedMasterGetAgrupadores.has(prod.agrupador);
          return !isDirectlyAdded && !isCoveredByMaster;
        });

        return (
          <>
            {/* SECCIÓN A: El cliente compra */}
            <div className="card border shadow-none mb-3">
              <div className="card-header bg-light py-2">
                <h6 className="mb-0 fw-bold text-dark">
                  <i className="fa fa-shopping-bag mr-1"></i> El cliente compra
                </h6>
              </div>
              <div className="card-body p-3">
                <div className="form-group mb-3">
                  <label className="font-weight-bold d-block mb-1">Tipo de requisito:</label>
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_buy_req_type"
                      id="bxgy_req_qty"
                      value="quantity"
                      checked={(conditions.buy_requirement_type || 'quantity') === 'quantity'}
                      onChange={(e) => updateCondition('buy_requirement_type', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_req_qty">
                      Cantidad mínima de artículos
                    </label>
                  </div>
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_buy_req_type"
                      id="bxgy_req_amount"
                      value="amount"
                      checked={conditions.buy_requirement_type === 'amount'}
                      onChange={(e) => updateCondition('buy_requirement_type', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_req_amount">
                      Importe mínimo de compra
                    </label>
                  </div>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-5">
                    {(conditions.buy_requirement_type || 'quantity') === 'quantity' ? (
                      <InputFormGroup
                        eRef={buyQuantityRef}
                        label="Cantidad"
                        type="number"
                        min="1"
                        required
                        placeholder="Ej: 1"
                        specification="Cantidad mínima de artículos a comprar"
                      />
                    ) : (
                      <InputFormGroup
                        eRef={buyAmountRef}
                        label="Importe mínimo"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        prefix={CurrencySymbol()}
                        placeholder="Ej: 50.00"
                        specification="Monto mínimo en compras requerido"
                      />
                    )}
                  </div>
                  <div className="col-md-7">
                    <div className="form-group">
                      <label className="form-label font-weight-bold">Cualquier artículo de</label>
                      <select
                        className="form-control"
                        value={conditions.buy_items_from || 'specific_products'}
                        onChange={(e) => updateCondition('buy_items_from', e.target.value)}
                      >
                        <option value="specific_products">Productos específicos</option>
                        <option value="categories">Categorías específicas</option>
                      </select>
                      <small className="form-text text-muted">¿Qué artículos califican para la compra?</small>
                    </div>
                  </div>
                </div>

                {/* Si es productos específicos */}
                {(conditions.buy_items_from || 'specific_products') === 'specific_products' && (
                  <div className="mb-2">
                    <label className="form-label fw-semibold mb-1">
                      Productos específicos que el cliente compra <span className="text-danger">*</span>
                    </label>
                    <div className="position-relative" ref={searchBoxRef}>
                      <div className="input-group">
                        <span className="input-group-text bg-white">
                          <i className={`fa ${searchingProducts ? 'fa-spinner fa-spin' : 'fa-search'} text-muted`}></i>
                        </span>
                        <input
                          type="text"
                          value={productSearch}
                          onFocus={() => {
                            setShowSearchDropdown(true);
                            if (searchResults.length === 0) {
                              fetchProductsSearch(productSearch);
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
                              setProductSearch('');
                              fetchProductsSearch('');
                            }}
                          >
                            <i className="fa fa-times"></i>
                          </button>
                        )}
                      </div>

                      {showSearchDropdown && (
                        <div
                          className="position-absolute start-0 end-0 bg-white border rounded shadow-lg mt-1"
                          style={{ zIndex: 1060, maxHeight: '250px', overflowY: 'auto' }}
                        >
                          {searchingProducts ? (
                            <div className="p-3 text-center text-muted small">
                              <i className="fa fa-spinner fa-spin mr-1"></i> Buscando productos...
                            </div>
                          ) : filteredBuySearchResults.length === 0 ? (
                            <div className="p-3 text-center text-muted small">
                              {searchResults.length > 0
                                ? 'Todos los productos encontrados ya están agregados'
                                : `No se encontraron productos para "${productSearch}"`}
                            </div>
                          ) : (
                            filteredBuySearchResults.map((prod) => {
                              const imgSrc = prod.image
                                ? `/storage/images/item/${prod.image}`
                                : '/api/cover/thumbnail/null';

                              return (
                                <button
                                  key={prod.id}
                                  type="button"
                                  onClick={() => handleAddProduct(prod)}
                                  className="w-100 text-start border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between gap-2 bg-white"
                                  style={{ cursor: 'pointer' }}
                                >
                                  <div className="d-flex align-items-center gap-2 overflow-hidden">
                                    <img
                                      src={imgSrc}
                                      alt={prod.name}
                                      className="rounded border flex-shrink-0"
                                      style={{ width: '36px', height: '36px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                      onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                                    />
                                    <div className="flex-grow-1">
                                      <div className="fw-semibold small text-break">
                                        {prod.name}
                                      </div>
                                      <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                        {prod.is_master ? (
                                          <span className="badge badge-primary">
                                            Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                          </span>
                                        ) : (
                                          <span className="badge badge-secondary">
                                            {prod.agrupador ? 'Variación' : 'Producto simple'}
                                          </span>
                                        )}
                                        {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                        {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="btn btn-xs btn-soft-primary flex-shrink-0">
                                    <i className="fa fa-plus mr-1"></i> Agregar
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                    <small className="form-text text-muted">
                      Al elegir un producto <strong>Master</strong>, cualquiera de sus variaciones que el cliente compre cuenta como producto válido.
                    </small>

                    {/* Lista de productos BUY seleccionados */}
                    {selectedProducts.length > 0 && (
                      <div className="mt-2 border rounded p-2 bg-light" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <small className="fw-bold text-muted">Productos seleccionados ({selectedProducts.length}):</small>
                          <button
                            type="button"
                            className="btn btn-link btn-xs text-danger p-0"
                            onClick={handleClearAllProducts}
                          >
                            Limpiar todos
                          </button>
                        </div>
                        {selectedProducts.map((prod) => (
                          <div
                            key={prod.id}
                            className="d-flex align-items-center justify-content-between p-2 border rounded mb-1 bg-white gap-2"
                          >
                            <div className="d-flex align-items-start gap-2 flex-grow-1 overflow-hidden">
                              <img
                                src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                                alt={prod.name}
                                className="rounded border flex-shrink-0 mt-1"
                                style={{ width: '32px', height: '32px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                              />
                              <div className="flex-grow-1">
                                <div className="small fw-semibold text-break" style={{ lineHeight: '1.3' }}>
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge badge-primary">Master (+{prod.variants_count || 0} var.)</span>
                                  ) : (
                                    <span className="badge badge-secondary">{prod.agrupador ? 'Variación' : 'Producto simple'}</span>
                                  )}
                                  {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-danger border-0 flex-shrink-0"
                              onClick={() => handleRemoveProduct(prod.id)}
                              title="Quitar producto"
                            >
                              <i className="fa fa-times"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Si es categorías específicas */}
                {conditions.buy_items_from === 'categories' && (
                  <div className="mt-2">
                    <SelectAPIFormGroup
                      eRef={buyCategoryIdsRef}
                      label="Categorías de compra"
                      searchAPI="/api/admin/categories/paginate"
                      searchBy="name"
                      dropdownParent="#conditions-actions-form"
                      multiple
                      tags
                      specification="Seleccione las categorías que califican para la compra"
                    />

                    <SelectAPIFormGroup
                      eRef={buySubcategoryIdsRef}
                      label="Subcategorías de compra (opcional)"
                      searchAPI="/api/admin/subcategories/paginate"
                      searchBy="name"
                      dropdownParent="#conditions-actions-form"
                      multiple
                      tags
                      specification="Opcional: filtre subcategorías específicas"
                    />
                  </div>
                )}

                {/* Base de precio para items que califican la compra */}
                <div className="mt-3 p-3 bg-light rounded border">
                  <label className="form-label fw-bold mb-1">
                    ¿Qué precio considerar para los productos que califican la compra (no descontados)?
                  </label>
                  <div className="form-check mb-2">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_buy_items_price_base"
                      id="bxgy_buy_price_reg"
                      value="regular_price"
                      checked={(conditions.buy_items_price_base || 'regular_price') === 'regular_price'}
                      onChange={(e) => updateCondition('buy_items_price_base', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_buy_price_reg">
                      <strong>Precio normal (sin descuento previo) (por defecto)</strong>
                      <div className="text-muted small">
                        Si el producto calificador ya venía con oferta o rebaja previa en catálogo, se le considerará a su precio normal sin descuento previo (ej. en un 2x1 el producto pagado de mayor valor se cobra a precio normal).
                      </div>
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_buy_items_price_base"
                      id="bxgy_buy_price_disc"
                      value="discounted_price"
                      checked={conditions.buy_items_price_base === 'discounted_price'}
                      onChange={(e) => updateCondition('buy_items_price_base', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_buy_price_disc">
                      <strong>Precio con descuento (mantener oferta previa)</strong>
                      <div className="text-muted small">
                        Si el producto calificador ya tenía oferta previa en catálogo, se respetará ese precio rebajado.
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* SECCIÓN B: El cliente obtiene */}
            <div className="card border shadow-none mb-3">
              <div className="card-header bg-light py-2">
                <h6 className="mb-0 fw-bold text-dark">
                  <i className="fa fa-gift mr-1"></i> El cliente obtiene
                </h6>
                <small className="text-muted">Los clientes deben agregar la cantidad de artículos especificada a continuación a su carrito.</small>
              </div>
              <div className="card-body p-3">
                <div className="row g-2 mb-3">
                  <div className="col-md-5">
                    <InputFormGroup
                      eRef={getQuantityRef}
                      label="Cantidad"
                      type="number"
                      min="1"
                      required
                      placeholder="Ej: 1"
                      specification="Cantidad de artículos que obtiene con descuento"
                    />
                  </div>
                  <div className="col-md-7">
                    <div className="form-group">
                      <label className="form-label font-weight-bold">Cualquier artículo de</label>
                      <select
                        className="form-control"
                        value={conditions.get_items_from || 'same'}
                        onChange={(e) => updateCondition('get_items_from', e.target.value)}
                      >
                        <option value="same">Los mismos productos de la compra (ej. 2x1, segundo al 50%)</option>
                        <option value="specific_products">Productos específicos distintos (regalo o combo)</option>
                        <option value="categories">Categorías específicas</option>
                      </select>
                      <small className="form-text text-muted">¿Qué artículos recibirán el descuento?</small>
                    </div>
                  </div>
                </div>

                {/* Si es 'same': Explicación de la regla de mayor valor pagado y menor valor descontado */}
                {(conditions.get_items_from || 'same') === 'same' && (
                  <div className="alert alert-info py-2 small mb-0">
                    <div className="d-flex align-items-center gap-1 fw-bold mb-1">
                      <i className="fa fa-info-circle"></i> Regla del 2x1 / 3x2 (El cliente paga el de mayor valor):
                    </div>
                    <span>
                      El cliente debe agregar todos los productos (compra + beneficio) a su carrito. Las unidades de mayor valor cubren la compra y las unidades de menor valor reciben automáticamente el descuento.
                    </span>
                  </div>
                )}

                {/* Si es 'specific_products' distintos */}
                {conditions.get_items_from === 'specific_products' && (
                  <div className="mb-2">
                    <label className="form-label fw-semibold mb-1">
                      Productos específicos que el cliente obtiene <span className="text-danger">*</span>
                    </label>
                    <div className="position-relative" ref={getSearchBoxRef}>
                      <div className="input-group">
                        <span className="input-group-text bg-white">
                          <i className={`fa ${searchingGetProducts ? 'fa-spinner fa-spin' : 'fa-search'} text-muted`}></i>
                        </span>
                        <input
                          type="text"
                          value={getProductSearch}
                          onFocus={() => {
                            setShowGetSearchDropdown(true);
                            if (getSearchResults.length === 0) {
                              fetchGetProductsSearch(getProductSearch);
                            }
                          }}
                          onChange={(e) => handleGetProductSearchChange(e.target.value)}
                          placeholder="Buscar producto de regalo o beneficio..."
                          className="form-control"
                        />
                        {getProductSearch && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => {
                              setGetProductSearch('');
                              fetchGetProductsSearch('');
                            }}
                          >
                            <i className="fa fa-times"></i>
                          </button>
                        )}
                      </div>

                      {showGetSearchDropdown && (
                        <div
                          className="position-absolute start-0 end-0 bg-white border rounded shadow-lg mt-1"
                          style={{ zIndex: 1060, maxHeight: '250px', overflowY: 'auto' }}
                        >
                          {searchingGetProducts ? (
                            <div className="p-3 text-center text-muted small">
                              <i className="fa fa-spinner fa-spin mr-1"></i> Buscando productos...
                            </div>
                          ) : filteredGetSearchResults.length === 0 ? (
                            <div className="p-3 text-center text-muted small">
                              {getSearchResults.length > 0
                                ? 'Todos los productos encontrados ya están agregados'
                                : `No se encontraron productos para "${getProductSearch}"`}
                            </div>
                          ) : (
                            filteredGetSearchResults.map((prod) => {
                              const imgSrc = prod.image
                                ? `/storage/images/item/${prod.image}`
                                : '/api/cover/thumbnail/null';

                              return (
                                <button
                                  key={prod.id}
                                  type="button"
                                  onClick={() => handleAddGetProduct(prod)}
                                  className="w-100 text-start border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between gap-2 bg-white"
                                  style={{ cursor: 'pointer' }}
                                >
                                  <div className="d-flex align-items-center gap-2 overflow-hidden">
                                    <img
                                      src={imgSrc}
                                      alt={prod.name}
                                      className="rounded border flex-shrink-0"
                                      style={{ width: '36px', height: '36px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                      onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                                    />
                                    <div className="flex-grow-1">
                                      <div className="fw-semibold small text-break">
                                        {prod.name}
                                      </div>
                                      <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                        {prod.is_master ? (
                                          <span className="badge badge-primary">
                                            Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                          </span>
                                        ) : (
                                          <span className="badge badge-secondary">
                                            {prod.agrupador ? 'Variación' : 'Producto simple'}
                                          </span>
                                        )}
                                        {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                        {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="btn btn-xs btn-soft-primary flex-shrink-0">
                                    <i className="fa fa-plus mr-1"></i> Agregar
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Lista de productos GET seleccionados */}
                    {selectedGetProducts.length > 0 && (
                      <div className="mt-2 border rounded p-2 bg-light" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <small className="fw-bold text-muted">Productos de beneficio seleccionados ({selectedGetProducts.length}):</small>
                          <button
                            type="button"
                            className="btn btn-link btn-xs text-danger p-0"
                            onClick={handleClearAllGetProducts}
                          >
                            Limpiar todos
                          </button>
                        </div>
                        {selectedGetProducts.map((prod) => (
                          <div
                            key={prod.id}
                            className="d-flex align-items-center justify-content-between p-2 border rounded mb-1 bg-white gap-2"
                          >
                            <div className="d-flex align-items-start gap-2 flex-grow-1 overflow-hidden">
                              <img
                                src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                                alt={prod.name}
                                className="rounded border flex-shrink-0 mt-1"
                                style={{ width: '32px', height: '32px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                              />
                              <div className="flex-grow-1">
                                <div className="small fw-semibold text-break" style={{ lineHeight: '1.3' }}>
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge badge-primary">Master (+{prod.variants_count || 0} var.)</span>
                                  ) : (
                                    <span className="badge badge-secondary">{prod.agrupador ? 'Variación' : 'Producto simple'}</span>
                                  )}
                                  {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-danger border-0 flex-shrink-0"
                              onClick={() => handleRemoveGetProduct(prod.id)}
                              title="Quitar producto"
                            >
                              <i className="fa fa-times"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Si es categorías para GET */}
                {conditions.get_items_from === 'categories' && (
                  <div className="mt-2">
                    <SelectAPIFormGroup
                      eRef={getCategoryIdsRef}
                      label="Categorías de beneficio"
                      searchAPI="/api/admin/categories/paginate"
                      searchBy="name"
                      dropdownParent="#conditions-actions-form"
                      multiple
                      tags
                      specification="Seleccione las categorías donde aplicará el beneficio"
                    />

                    <SelectAPIFormGroup
                      eRef={getSubcategoryIdsRef}
                      label="Subcategorías de beneficio (opcional)"
                      searchAPI="/api/admin/subcategories/paginate"
                      searchBy="name"
                      dropdownParent="#conditions-actions-form"
                      multiple
                      tags
                      specification="Opcional: filtre subcategorías específicas"
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        );

      case 'bundle_discount':
        return (
          <>
            <div className="alert alert-primary mb-3">
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="fa fa-info-circle fa-lg"></i>
                <strong>Descuento por Paquete (Bundle):</strong>
              </div>
              <small>
                El cliente debe comprar al menos la cantidad requerida de <strong>cada uno</strong> de los productos seleccionados para obtener el descuento. Si seleccionas un producto <strong>Master</strong> (con variaciones), cualquiera de sus variaciones que el cliente agregue al carrito contará como 1 producto válido para el paquete.
              </small>
            </div>

            {/* Selector de productos del paquete */}
            <div className="mb-3">
              <label className="form-label fw-semibold mb-1">
                Productos requeridos para el paquete <span className="text-danger">*</span> (mínimo 2)
              </label>
              <div className="position-relative" ref={searchBoxRef}>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className={`fa ${searchingProducts ? 'fa-spinner fa-spin' : 'fa-search'} text-muted`}></i>
                  </span>
                  <input
                    type="text"
                    value={productSearch}
                    onFocus={() => {
                      setShowSearchDropdown(true);
                      if (searchResults.length === 0) {
                        fetchProductsSearch(productSearch);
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
                        setProductSearch('');
                        fetchProductsSearch('');
                      }}
                    >
                      <i className="fa fa-times"></i>
                    </button>
                  )}
                </div>

                {showSearchDropdown && (
                  <div
                    className="position-absolute start-0 end-0 bg-white border rounded shadow-lg mt-1"
                    style={{ zIndex: 1060, maxHeight: '250px', overflowY: 'auto' }}
                  >
                    {searchingProducts ? (
                      <div className="p-3 text-center text-muted small">
                        <i className="fa fa-spinner fa-spin mr-1"></i> Buscando productos...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-3 text-center text-muted small">
                        No se encontraron productos para "{productSearch}"
                      </div>
                    ) : (
                      searchResults.map((prod) => {
                        const isDirectlyAdded = selectedProducts.some(
                          (p) => String(p.id) === String(prod.id)
                        );
                        const isCoveredByMaster =
                          !prod.is_master &&
                          prod.agrupador &&
                          selectedMasterAgrupadores.has(prod.agrupador);
                        const isAlreadyIncluded = isDirectlyAdded || isCoveredByMaster;
                        const imgSrc = prod.image
                          ? `/storage/images/item/${prod.image}`
                          : '/api/cover/thumbnail/null';

                        return (
                          <button
                            key={prod.id}
                            type="button"
                            disabled={isAlreadyIncluded}
                            onClick={() => handleAddProduct(prod)}
                            className={`w-100 text-start border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between gap-2 ${
                              isAlreadyIncluded ? 'bg-light text-muted' : 'bg-white hover:bg-gray-100'
                            }`}
                            style={{ cursor: isAlreadyIncluded ? 'default' : 'pointer' }}
                          >
                            <div className="d-flex align-items-center gap-2 overflow-hidden">
                              <img
                                src={imgSrc}
                                alt={prod.name}
                                className="rounded border flex-shrink-0"
                                style={{ width: '36px', height: '36px', objectFit: 'contain', backgroundColor: '#f9fafb' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                              />
                              <div className="overflow-hidden">
                                <div className="fw-semibold text-truncate small" style={{ maxWidth: '340px' }}>
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge badge-primary">
                                      Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                    </span>
                                  ) : (
                                    <span className="badge badge-secondary">
                                      {prod.agrupador ? 'Variación' : 'Producto'}
                                    </span>
                                  )}
                                  {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex-shrink-0">
                              {isAlreadyIncluded ? (
                                <span className="badge badge-success">
                                  <i className="fa fa-check mr-1"></i>
                                  {isCoveredByMaster ? 'Incluido por Master' : 'Agregado'}
                                </span>
                              ) : (
                                <span className="btn btn-xs btn-soft-primary">
                                  <i className="fa fa-plus mr-1"></i> Agregar al paquete
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              <small className="form-text text-muted">
                Se muestran productos maestros, variaciones y productos simples. Las variaciones hijas quedan representadas bajo su producto maestro.
              </small>

              {/* Lista de productos seleccionados para el paquete */}
              {selectedProducts.length > 0 && (
                <div className="mt-2 border rounded p-2 bg-light" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="fw-bold text-muted">Productos en el paquete ({selectedProducts.length}):</small>
                    <button
                      type="button"
                      className="btn btn-link btn-xs text-danger p-0"
                      onClick={handleClearAllProducts}
                    >
                      Limpiar todos
                    </button>
                  </div>
                  {selectedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="d-flex align-items-center justify-content-between bg-white border rounded px-2 py-1 mb-1"
                    >
                      <div className="d-flex align-items-center gap-2 overflow-hidden">
                        <img
                          src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                          alt={prod.name}
                          className="rounded border flex-shrink-0"
                          style={{ width: '28px', height: '28px', objectFit: 'contain' }}
                          onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                        />
                        <span className="small text-truncate" style={{ maxWidth: '300px' }}>
                          {prod.is_master
                            ? `${prod.name} (${prod.variants_count || 0} variaciones)`
                            : prod.name}
                        </span>
                        {prod.is_master ? (
                          <span className="badge badge-primary flex-shrink-0" style={{ fontSize: '10px' }}>
                            Master{prod.variants_count > 0 ? ` (+${prod.variants_count} vars)` : ''}
                          </span>
                        ) : (
                          <span className="badge badge-secondary flex-shrink-0" style={{ fontSize: '10px' }}>
                            {prod.agrupador ? 'Variación' : 'Producto'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-link btn-xs text-danger p-0 ml-2"
                        title="Eliminar del paquete"
                        onClick={() => handleRemoveProduct(prod.id)}
                      >
                        <i className="fa fa-times"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <InputFormGroup 
              eRef={minQuantityEachRef}
              label="Cantidad requerida de cada producto por paquete"
              type="number"
              min="1"
              defaultValue="1"
              specification="Cantidad mínima que debe comprar de cada uno de los productos elegidos"
            />

            {/* Base de cálculo del precio (regular_price vs discounted_price) */}
            <div className="mb-3 p-3 bg-light rounded border">
              <label className="form-label fw-bold mb-2">Base de cálculo del precio</label>
              <div className="form-check mb-2">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_price_bundle"
                  id="bundle_price_base_regular"
                  value="regular_price"
                  checked={(conditions.apply_on_price || 'regular_price') === 'regular_price'}
                  onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                />
                <label className="form-check-label" htmlFor="bundle_price_base_regular">
                  <strong>Precio normal (por defecto)</strong>
                  <div className="text-muted small">Aplica el descuento sobre el precio regular del producto (recomendado si ya tiene rebajas previas).</div>
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_price_bundle"
                  id="bundle_price_base_discounted"
                  value="discounted_price"
                  checked={conditions.apply_on_price === 'discounted_price'}
                  onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                />
                <label className="form-check-label" htmlFor="bundle_price_base_discounted">
                  <strong>Precio con descuento</strong>
                  <div className="text-muted small">Aplica el descuento sobre el precio ya rebajado o en oferta en la tienda.</div>
                </label>
              </div>
            </div>
          </>
        );

      case 'tiered_discount':
        return (
          <div>
            <div className="alert alert-info">
              <small><strong>Descuento escalonado:</strong> Aplica diferentes porcentajes de descuento según la cantidad comprada para cada producto seleccionado de forma independiente (no se combinan cantidades entre productos distintos).</small>
            </div>

            {/* Selección de productos requeridos para descuento escalonado */}
            <div className="mb-3">
              <label className="form-label fw-bold">
                Productos participantes <span className="text-danger">*</span>
              </label>
              <div className="position-relative" ref={searchBoxRef}>
                <div className="input-group">
                  <div className="input-group-prepend">
                    <span className="input-group-text">
                      <i className="fa fa-search"></i>
                    </span>
                  </div>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Escriba el nombre, SKU o color del producto..."
                    value={productSearch}
                    onChange={(e) => handleProductSearchChange(e.target.value)}
                    onFocus={() => {
                      if (searchResults.length > 0) setShowSearchDropdown(true);
                      else if (productSearch.trim()) fetchProductsSearch(productSearch);
                      else fetchProductsSearch('');
                    }}
                  />
                  {searchingProducts && (
                    <div className="input-group-append">
                      <span className="input-group-text">
                        <i className="fa fa-spinner fa-spin"></i>
                      </span>
                    </div>
                  )}
                </div>

                {showSearchDropdown && (
                  <div className="border rounded bg-white shadow-sm mt-1 position-absolute w-100" style={{ zIndex: 1050, maxHeight: '240px', overflowY: 'auto' }}>
                    {searchResults.length === 0 ? (
                      <div className="p-2 text-muted text-center small">
                        {searchingProducts ? 'Buscando productos...' : 'No se encontraron productos'}
                      </div>
                    ) : (
                      searchResults.map((prod) => {
                        const isDirectlyAdded = selectedProducts.some(
                          (p) => String(p.id) === String(prod.id)
                        );
                        const isCoveredByMaster =
                          !prod.is_master &&
                          prod.agrupador &&
                          selectedMasterAgrupadores.has(prod.agrupador);
                        const isAlreadyIncluded = isDirectlyAdded || isCoveredByMaster;
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            className={`w-100 text-left border-0 border-bottom px-3 py-2 d-flex align-items-center justify-content-between ${
                              isAlreadyIncluded ? 'bg-light text-muted' : 'bg-white hover:bg-gray-100'
                            }`}
                            onClick={() => handleAddProduct(prod)}
                            disabled={isAlreadyIncluded}
                            style={{ cursor: isAlreadyIncluded ? 'default' : 'pointer', background: isAlreadyIncluded ? '#f8f9fa' : '#fff' }}
                          >
                            <div className="d-flex align-items-center gap-2 overflow-hidden">
                              <img
                                src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                                alt={prod.name}
                                className="rounded border flex-shrink-0"
                                style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                                onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                              />
                              <div className="text-truncate">
                                <div className="fw-semibold text-dark small text-truncate" style={{ maxWidth: '340px' }}>
                                  {prod.name}
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-1 mt-1" style={{ fontSize: '11px' }}>
                                  {prod.is_master ? (
                                    <span className="badge badge-primary">
                                      Master{prod.variants_count > 0 ? ` (+${prod.variants_count} variaciones)` : ''}
                                    </span>
                                  ) : (
                                    <span className="badge badge-secondary">
                                      {prod.agrupador ? 'Variación' : 'Producto'}
                                    </span>
                                  )}
                                  {prod.sku && <span className="text-muted">· SKU: {prod.sku}</span>}
                                  {prod.color && <span className="text-muted">· Color: {prod.color}</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex-shrink-0">
                              {isAlreadyIncluded ? (
                                <span className="badge badge-success">
                                  <i className="fa fa-check mr-1"></i>
                                  {isCoveredByMaster ? 'Incluido por Master' : 'Agregado'}
                                </span>
                              ) : (
                                <span className="btn btn-xs btn-soft-primary">
                                  <i className="fa fa-plus mr-1"></i> Agregar
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              <small className="form-text text-muted">
                Se muestran productos maestros, variaciones y productos simples. Si seleccionas un producto maestro, sus variaciones quedan cubiertas bajo el maestro.
              </small>

              {/* Lista de productos seleccionados */}
              {selectedProducts.length > 0 && (
                <div className="mt-2 border rounded p-2 bg-light" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="fw-bold text-muted">Productos seleccionados ({selectedProducts.length}):</small>
                    <button
                      type="button"
                      className="btn btn-link btn-xs text-danger p-0"
                      onClick={handleClearAllProducts}
                    >
                      Limpiar todos
                    </button>
                  </div>
                  {selectedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="d-flex align-items-center justify-content-between bg-white border rounded px-2 py-1 mb-1"
                    >
                      <div className="d-flex align-items-center gap-2 overflow-hidden">
                        <img
                          src={prod.image ? `/storage/images/item/${prod.image}` : '/api/cover/thumbnail/null'}
                          alt={prod.name}
                          className="rounded border flex-shrink-0"
                          style={{ width: '28px', height: '28px', objectFit: 'contain' }}
                          onError={(e) => { e.target.src = '/api/cover/thumbnail/null'; }}
                        />
                        <span className="small text-truncate" style={{ maxWidth: '300px' }}>
                          {prod.is_master
                            ? `${prod.name} (${prod.variants_count || 0} variaciones)`
                            : prod.name}
                        </span>
                        {prod.is_master ? (
                          <span className="badge badge-primary flex-shrink-0" style={{ fontSize: '10px' }}>
                            Master{prod.variants_count > 0 ? ` (+${prod.variants_count} vars)` : ''}
                          </span>
                        ) : (
                          <span className="badge badge-secondary flex-shrink-0" style={{ fontSize: '10px' }}>
                            {prod.agrupador ? 'Variación' : 'Producto'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-link btn-xs text-danger p-0 ml-2"
                        title="Eliminar producto"
                        onClick={() => handleRemoveProduct(prod.id)}
                      >
                        <i className="fa fa-times"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Base de cálculo del precio (regular_price vs discounted_price) */}
            <div className="mb-3 p-3 bg-light rounded border">
              <label className="form-label fw-bold mb-2">Base de cálculo del precio</label>
              <div className="form-check mb-2">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_price_tiered"
                  id="tiered_price_base_regular"
                  value="regular_price"
                  checked={(conditions.apply_on_price || 'regular_price') === 'regular_price'}
                  onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                />
                <label className="form-check-label" htmlFor="tiered_price_base_regular">
                  <strong>Precio normal (por defecto)</strong>
                  <div className="text-muted small">Aplica el descuento sobre el precio regular del producto (recomendado si ya tiene rebajas previas).</div>
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="radio"
                  name="apply_on_price_tiered"
                  id="tiered_price_base_discounted"
                  value="discounted_price"
                  checked={conditions.apply_on_price === 'discounted_price'}
                  onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                />
                <label className="form-check-label" htmlFor="tiered_price_base_discounted">
                  <strong>Precio con descuento</strong>
                  <div className="text-muted small">Aplica el descuento sobre el precio ya rebajado o en oferta en la tienda.</div>
                </label>
              </div>
            </div>

            {/* Configuración de niveles */}
            <div className="mb-3">
              <label className="form-label fw-bold">Configuración de niveles:</label>
              {(conditions.tiers || []).map((tier, index) => (
                <div key={index} className="card mb-2">
                  <div className="card-body p-3">
                    <div className="row">
                      <div className="col-4">
                        <InputFormGroup 
                          label="Cantidad mínima"
                          type="number"
                          min="1"
                          value={tier.min_quantity ?? 1}
                          onChange={(e) => {
                            const newTiers = [...(conditions.tiers || [])];
                            newTiers[index] = { ...tier, min_quantity: parseInt(e.target.value) || 1 };
                            updateCondition('tiers', newTiers);
                          }}
                        />
                      </div>
                      <div className="col-4">
                        <InputFormGroup 
                          label="Cantidad máxima"
                          type="number"
                          placeholder="Sin límite"
                          value={tier.max_quantity ?? ''}
                          onChange={(e) => {
                            const newTiers = [...(conditions.tiers || [])];
                            newTiers[index] = { ...tier, max_quantity: e.target.value !== '' ? parseInt(e.target.value) : null };
                            updateCondition('tiers', newTiers);
                          }}
                        />
                      </div>
                      <div className="col-3">
                        <InputFormGroup 
                          label="Descuento (%)"
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={(actions.tier_discounts?.[index]?.discount_value) ?? tier.discount_value ?? 0}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            const newDiscounts = [...(actions.tier_discounts || [])];
                            newDiscounts[index] = { 
                              discount_type: 'percentage', 
                              discount_value: val 
                            };
                            updateAction('tier_discounts', newDiscounts);
                            const newTiers = [...(conditions.tiers || [])];
                            newTiers[index] = { ...tier, discount_value: val, discount_type: 'percentage' };
                            updateCondition('tiers', newTiers);
                          }}
                        />
                      </div>
                      <div className="col-1 d-flex align-items-end">
                        <button 
                          type="button" 
                          className="btn btn-sm btn-danger mb-3"
                          onClick={() => {
                            const newTiers = (conditions.tiers || []).filter((_, i) => i !== index);
                            const newDiscounts = (actions.tier_discounts || []).filter((_, i) => i !== index);
                            updateCondition('tiers', newTiers);
                            updateAction('tier_discounts', newDiscounts);
                          }}
                          title="Eliminar nivel"
                        >
                          <i className="fa fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              <button 
                type="button" 
                className="btn btn-sm btn-success"
                onClick={() => {
                  const currentTiers = conditions.tiers || [];
                  const lastTier = currentTiers[currentTiers.length - 1];
                  const nextMin = lastTier && lastTier.max_quantity ? (parseInt(lastTier.max_quantity) + 1) : 1;
                  const newTiers = [...currentTiers, { min_quantity: nextMin, max_quantity: null, discount_value: 5, discount_type: 'percentage' }];
                  const newDiscounts = [...(actions.tier_discounts || []), { discount_type: 'percentage', discount_value: 5 }];
                  updateCondition('tiers', newTiers);
                  updateAction('tier_discounts', newDiscounts);
                }}
              >
                <i className="fa fa-plus mr-1"></i> Agregar nivel
              </button>
            </div>
          </div>
        );

      default:
        return (
          <div className="alert alert-warning">
            <p className="mb-0">Seleccione un tipo de regla para configurar las condiciones.</p>
          </div>
        );
    }  };

  // Renderizar formulario de acciones según el tipo de regla
  const renderActionsForm = () => {
    switch (selectedRuleType) {
      case 'quantity_discount':
      case 'cart_discount':
        return (
          <>
            <SelectFormGroup
              eRef={discountTypeRef}
              label="Tipo de descuento"
              dropdownParent={"#conditions-actions-form"}
              required
              specification="Seleccione si el descuento es porcentaje o monto fijo"
            >
              <option value="percentage">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ({CurrencySymbol()})</option>
            </SelectFormGroup>
            
            <InputFormGroup 
              eRef={discountValueRef}
              label="Valor del descuento"
              type="number"
              min="0"
              step={actions.discount_type === 'percentage' ? '1' : '0.01'}
              max={actions.discount_type === 'percentage' ? '100' : undefined}
              required
              prefix={actions.discount_type === 'fixed' ? CurrencySymbol() : ''}
              suffix={actions.discount_type === 'percentage' ? '%' : ''}
              specification={
                actions.discount_type === 'percentage' 
                  ? "Porcentaje de descuento (1-100%)" 
                  : "Monto fijo en soles"
              }
            />
            
            <InputFormGroup 
              eRef={maxDiscountRef}
              label="Descuento máximo (opcional)"
              type="number"
              min="0"
              step="0.01"
              prefix={CurrencySymbol()}
              specification="Límite máximo del descuento aplicado"
            />
          </>
        );

      case 'buy_x_get_y':
        return (
          <>
            <div className="card border shadow-none mb-3">
              <div className="card-header bg-light py-2">
                <h6 className="mb-0 fw-bold text-dark">
                  <i className="fa fa-percent mr-1"></i> Con un valor descontado
                </h6>
              </div>
              <div className="card-body p-3">
                {/* Opciones de valor descontado: Gratis, Porcentaje, Fijo */}
                <div className="form-group mb-3">
                  <label className="font-weight-bold d-block mb-2">Valor del beneficio sobre cada unidad obtenida:</label>
                  
                  <div className="form-check mb-2">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_discount_val_type"
                      id="bxgy_val_free"
                      value="free"
                      checked={(actions.discount_value_type || 'free') === 'free'}
                      onChange={(e) => updateAction('discount_value_type', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_val_free">
                      <strong>Gratis</strong> (100% de descuento sobre el producto obtenido)
                    </label>
                  </div>

                  <div className="form-check mb-2">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_discount_val_type"
                      id="bxgy_val_pct"
                      value="percentage"
                      checked={actions.discount_value_type === 'percentage'}
                      onChange={(e) => updateAction('discount_value_type', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_val_pct">
                      <strong>Porcentaje</strong> (% de descuento a aplicar sobre cada unidad, ej: 50% para el 2do al 50%)
                    </label>
                  </div>

                  {actions.discount_value_type === 'percentage' && (
                    <div className="ms-4 mb-3" style={{ maxWidth: '220px' }}>
                      <InputFormGroup
                        eRef={discountValueRef}
                        type="number"
                        min="1"
                        max="100"
                        suffix="%"
                        required
                        placeholder="Ej: 50"
                        specification="Porcentaje de descuento (1-100%)"
                      />
                    </div>
                  )}

                  <div className="form-check mb-2">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_discount_val_type"
                      id="bxgy_val_fixed"
                      value="fixed_amount"
                      checked={actions.discount_value_type === 'fixed_amount'}
                      onChange={(e) => updateAction('discount_value_type', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_val_fixed">
                      <strong>Importe de descuento fijo por cada uno</strong> (monto en soles de rebaja por unidad)
                    </label>
                  </div>

                  {actions.discount_value_type === 'fixed_amount' && (
                    <div className="ms-4 mb-3" style={{ maxWidth: '220px' }}>
                      <InputFormGroup
                        eRef={discountValueRef}
                        type="number"
                        min="0.01"
                        step="0.01"
                        prefix={CurrencySymbol()}
                        required
                        placeholder="Ej: 10.00"
                        specification="Monto en soles a descontar por unidad"
                      />
                    </div>
                  )}
                </div>

                {/* Máximo de aplicaciones por pedido */}
                <div className="form-group mb-3">
                  <InputFormGroup
                    eRef={maxApplicationsRef}
                    label="Máximo de aplicaciones por pedido (opcional)"
                    type="number"
                    min="1"
                    placeholder="Sin límite (tantas veces como múltiplos cumpla el carrito)"
                    specification="Si se deja vacío, aplica tantas veces como múltiplos de X cumpla el carrito (ej. 4 artículos en 2x1 da 2 gratis). Si es 1, solo aplicará una vez por compra."
                  />
                </div>

                {/* Aplicar sobre el precio */}
                <div className="form-group mb-0">
                  <label className="font-weight-bold d-block mb-1">
                    ¿Sobre qué precio base se calcula el descuento?
                  </label>
                  <div className="form-check mb-1">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_apply_on_price"
                      id="bxgy_price_reg"
                      value="regular_price"
                      checked={(conditions.apply_on_price || 'regular_price') === 'regular_price'}
                      onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_price_reg">
                      <strong>Precio normal (por defecto)</strong>
                      <div className="text-muted small">El descuento se calcula sobre el precio regular del producto.</div>
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="bxgy_apply_on_price"
                      id="bxgy_price_disc"
                      value="discounted_price"
                      checked={conditions.apply_on_price === 'discounted_price'}
                      onChange={(e) => updateCondition('apply_on_price', e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="bxgy_price_disc">
                      <strong>Precio con descuento</strong>
                      <div className="text-muted small">Si el producto ya venía con oferta en catálogo, el descuento se calcula sobre ese precio rebajado.</div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </>
        );

      case 'bundle_discount':
        return (
          <>
            <SelectFormGroup
              eRef={discountTypeRef}
              label="Tipo de descuento del paquete"
              required
              specification="Tipo de descuento para los productos del paquete"
              dropdownParent={"#conditions-actions-form"}
              value={actions.discount_type || 'percentage'}
              onChange={(e) => updateAction('discount_type', e.target.value)}
            >
              <option value="percentage">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ({CurrencySymbol()})</option>
            </SelectFormGroup>
            
            <InputFormGroup 
              eRef={discountValueRef}
              label="Valor del descuento"
              type="number"
              min="0"
              step={actions.discount_type === 'percentage' ? '1' : '0.01'}
              max={actions.discount_type === 'percentage' ? '100' : undefined}
              required
              prefix={actions.discount_type === 'fixed' ? CurrencySymbol() : ''}
              suffix={actions.discount_type === 'percentage' ? '%' : ''}
              specification="Para descuentos porcentuales, el % de descuento se aplicará a cada producto participante del paquete en el carrito."
            />
          </>
        );

      case 'tiered_discount':
        return (
          <div className="alert alert-info">
            <p className="mb-0">
              <i className="fa fa-info-circle mr-1"></i>
              Los descuentos escalonados se configuran en la sección de condiciones arriba.
            </p>
          </div>
        );

      default:
        return (
          <div className="alert alert-warning">
            <p className="mb-0">Seleccione un tipo de regla para configurar las acciones.</p>
          </div>
        );
    }
  };
  // Generar vista previa de la regla
  const generateRulePreview = () => {
    if (!selectedRuleType) return 'Seleccione un tipo de regla';
    
    // Obtener valores actuales de los campos
    const currentFieldValues = getFieldValues();
    const currentConditions = { ...conditions, ...currentFieldValues.conditions };
    const currentActions = { ...actions, ...currentFieldValues.actions };
    
    const discountText = currentActions.discount_type === 'percentage' 
      ? `${currentActions.discount_value || 0}% de descuento`
      : currentActions.discount_type === 'fixed' 
        ? `${CurrencySymbol()} ${currentActions.discount_value || 0} de descuento`
        : `${currentActions.get_quantity || 1} producto(s) gratis`;
    
    switch (selectedRuleType) {
      case 'quantity_discount':
        const prodCount = selectedProducts.length || currentConditions.selected_product_ids?.length || currentConditions.product_ids?.length || 0;
        const productText = prodCount > 0 ? 
          `en ${prodCount} producto(s) seleccionado(s) y sus variaciones` : 
          `en cualquier producto`;
        const categoryText = currentConditions.category_ids?.length ? 
          ` de las categorías seleccionadas` : 
          ``;
        const subcategoryText = currentConditions.subcategory_ids?.length ? 
          ` y subcategorías seleccionadas` : 
          ``;
        return `Al comprar ${currentConditions.min_quantity || 2} o más productos${categoryText}${subcategoryText}, obtén ${discountText} ${productText}`;
        
      case 'cart_discount':
        const scopeText = currentConditions.apply_on_discounted === 'exclude' ? ' (solo productos sin descuento previo)' : ' (total carrito)';
        return `En compras desde ${CurrencySymbol()} ${currentConditions.min_amount || 100}, obtén ${discountText}${scopeText}`;
        
      case 'buy_x_get_y':
        const buyReq = (currentConditions.buy_requirement_type || 'quantity') === 'amount'
          ? `Compras desde ${CurrencySymbol()} ${currentConditions.buy_amount || 0}`
          : `Al comprar ${currentConditions.buy_quantity || 1} producto(s)`;
        const buyPriceNote = currentConditions.buy_items_price_base === 'discounted_price'
          ? ' (manteniendo oferta previa en productos de compra)'
          : ' (a precio normal en productos de compra)';
        const getQty = currentActions.get_quantity || currentConditions.get_quantity || 1;
        const valType = currentActions.discount_value_type || 'free';
        let valDesc = `${getQty} producto(s) gratis`;
        if (valType === 'percentage') {
          valDesc = `${getQty} producto(s) con ${currentActions.discount_value || 0}% de descuento`;
        } else if (valType === 'fixed_amount') {
          valDesc = `${getQty} producto(s) con ${CurrencySymbol()} ${currentActions.discount_value || 0} de rebaja c/u`;
        }
        let fromDesc = '';
        if (currentConditions.get_items_from === 'same') {
          fromDesc = ' (de los mismos productos, pagando el de mayor valor)';
        } else if (currentConditions.get_items_from === 'specific_products') {
          fromDesc = ` (${selectedGetProducts.length || 0} producto(s) de beneficio)`;
        }
        const maxDesc = currentActions.max_applications_per_order ? ` (máx. ${currentActions.max_applications_per_order} por pedido)` : '';
        return `${buyReq}${buyPriceNote}, obtén ${valDesc}${fromDesc}${maxDesc}`;
        
      case 'bundle_discount':
        const bundleProducts = currentConditions.required_products?.length || selectedProducts?.length || 0;
        const priceBaseDesc = currentConditions.apply_on_price === 'discounted_price' ? 'precio con descuento' : 'precio normal';
        return `Al comprar ${bundleProducts} productos específicos juntos (${currentConditions.min_quantity_each || 1} de cada uno), obtén ${discountText} (calculado sobre ${priceBaseDesc})`;
        
      case 'tiered_discount':
        const tiers = currentConditions.tiers || [];
        if (tiers.length === 0) return 'Configurar niveles de descuento escalonado';
        const tierProdCount = selectedProducts?.length || currentConditions.selected_product_ids?.length || currentConditions.product_ids?.length || 0;
        const tierPriceBaseDesc = currentConditions.apply_on_price === 'discounted_price' ? 'precio con descuento' : 'precio normal';
        const tierDescriptions = tiers.map((tier, index) => {
          const discount = currentActions.tier_discounts?.[index]?.discount_value || tier.discount_value || 0;
          const maxText = tier.max_quantity ? ` a ${tier.max_quantity}` : '+';
          return `${tier.min_quantity}${maxText} uds: ${discount}%`;
        }).join(' | ');
        return `Descuentos escalonados por producto (${tierProdCount} producto(s) seleccionado(s), sobre ${tierPriceBaseDesc}): ${tierDescriptions}`;
        
      default:
        return 'Configuración por defecto aplicada';
    }
  };

  // Inicializar select2 cuando se abra el modal de condiciones
  useEffect(() => {
    const initializeSelect2 = () => {
      // Inicializar select2 después de que el modal se muestre
      $(conditionsModalRef.current).on('shown.bs.modal', function() {
        // Inicializar SelectAPIFormGroup components (que tienen atributo data-toggle="select2")
        $('[data-toggle="select2"]', this).each(function() {
          if (!$(this).hasClass('select2-hidden-accessible')) {
            $(this).select2({
              dropdownParent: $('#conditions-actions-form'),
              width: '100%',
              placeholder: $(this).attr('placeholder') || 'Seleccionar...',
              allowClear: true,
              ajax: $(this).data('ajax') ? {
                url: $(this).data('ajax'),
                dataType: 'json',
                delay: 250,
                data: function (params) {
                  return {
                    search: params.term,
                    page: params.page || 1
                  };
                },
                processResults: function (data, params) {
                  params.page = params.page || 1;
                  return {
                    results: data.data.map(item => ({
                      id: item.id,
                      text: item.name || item.title
                    })),
                    pagination: {
                      more: (params.page * 10) < data.total
                    }
                  };
                }
              } : undefined
            });
          }
        });
      });
      
      // Limpiar select2 cuando se cierre el modal
      $(conditionsModalRef.current).on('hidden.bs.modal', function() {
        $('[data-toggle="select2"]', this).each(function() {
          if ($(this).hasClass('select2-hidden-accessible')) {
            $(this).select2('destroy');
          }
        });
      });
    };

    if (conditionsModalRef.current) {
      initializeSelect2();
    }

    return () => {
      if (conditionsModalRef.current) {
        $(conditionsModalRef.current).off('shown.bs.modal hidden.bs.modal');
      }
    };
  }, []);
  // Validar configuración de la regla
  const validateRuleConfiguration = (conditionsData = null, actionsData = null) => {
    if (!selectedRuleType) {
      Swal.fire('Error', 'Debe seleccionar un tipo de regla', 'error');
      return false;
    }

    // Si no se pasan datos específicos, obtener los valores actuales de los campos
    if (!conditionsData || !actionsData) {
      const currentFieldValues = getFieldValues();
      conditionsData = { ...conditions, ...currentFieldValues.conditions };
      actionsData = { ...actions, ...currentFieldValues.actions };
    }

    switch (selectedRuleType) {
      case 'quantity_discount':
        if (!conditionsData.min_quantity || conditionsData.min_quantity < 1) {
          Swal.fire('Error', 'La cantidad mínima debe ser mayor a 0', 'error');
          return false;
        }
        break;
        
      case 'cart_discount':
        if (!conditionsData.min_amount || conditionsData.min_amount <= 0) {
          Swal.fire('Error', 'El monto mínimo debe ser mayor a 0', 'error');
          return false;
        }
        break;
        
      case 'buy_x_get_y':
        if ((conditionsData.buy_requirement_type || 'quantity') === 'amount') {
          if (!conditionsData.buy_amount || parseFloat(conditionsData.buy_amount) <= 0) {
            Swal.fire('Error', 'El importe mínimo de compra debe ser mayor a 0', 'error');
            return false;
          }
        } else {
          if (!conditionsData.buy_quantity || parseInt(conditionsData.buy_quantity) < 1) {
            Swal.fire('Error', 'La cantidad mínima de artículos a comprar debe ser al menos 1', 'error');
            return false;
          }
        }

        if ((conditionsData.buy_items_from || 'specific_products') === 'specific_products') {
          if (selectedProducts.length === 0 && (!conditionsData.buy_product_ids || conditionsData.buy_product_ids.length === 0)) {
            Swal.fire('Error', 'Debe seleccionar al menos un producto específico que el cliente compra', 'error');
            return false;
          }
        } else {
          if ((!conditionsData.buy_category_ids || conditionsData.buy_category_ids.length === 0) &&
              (!conditionsData.buy_subcategory_ids || conditionsData.buy_subcategory_ids.length === 0)) {
            Swal.fire('Error', 'Debe seleccionar al menos una categoría o subcategoría para la compra', 'error');
            return false;
          }
        }

        if (!actionsData.get_quantity || parseInt(actionsData.get_quantity) < 1) {
          Swal.fire('Error', 'La cantidad de artículos que el cliente obtiene debe ser al menos 1', 'error');
          return false;
        }

        if (conditionsData.get_items_from === 'specific_products') {
          if (selectedGetProducts.length === 0 && (!conditionsData.get_product_ids || conditionsData.get_product_ids.length === 0)) {
            Swal.fire('Error', 'Debe seleccionar al menos un producto específico que el cliente obtiene', 'error');
            return false;
          }
        } else if (conditionsData.get_items_from === 'categories') {
          if ((!conditionsData.get_category_ids || conditionsData.get_category_ids.length === 0) &&
              (!conditionsData.get_subcategory_ids || conditionsData.get_subcategory_ids.length === 0)) {
            Swal.fire('Error', 'Debe seleccionar al menos una categoría o subcategoría para el beneficio', 'error');
            return false;
          }
        }

        const discValType = actionsData.discount_value_type || 'free';
        if (discValType !== 'free') {
          const val = parseFloat(actionsData.discount_value);
          if (isNaN(val) || val <= 0) {
            Swal.fire('Error', 'Debe ingresar un valor de descuento mayor a 0', 'error');
            return false;
          }
          if (discValType === 'percentage' && val > 100) {
            Swal.fire('Error', 'El porcentaje de descuento no puede ser mayor a 100%', 'error');
            return false;
          }
        }
        break;
        
      case 'bundle_discount':
        const bundleCount = (selectedProducts && selectedProducts.length) || (conditionsData.required_products && conditionsData.required_products.length) || 0;
        if (bundleCount < 2) {
          Swal.fire('Error', 'Debe seleccionar al menos 2 productos para el paquete', 'error');
          return false;
        }
        const bVal = parseFloat(discountValueRef.current?.value || actions.discount_value || 0);
        if (bVal <= 0) {
          Swal.fire('Error', 'Debe ingresar un valor de descuento mayor a 0', 'error');
          return false;
        }
        break;
        
      case 'tiered_discount':
        if (selectedProducts.length === 0 && (!conditionsData.product_ids || conditionsData.product_ids.length === 0)) {
          Swal.fire('Error', 'Debe seleccionar al menos un producto para el descuento escalonado', 'error');
          return false;
        }
        if (!conditionsData.tiers || conditionsData.tiers.length === 0) {
          Swal.fire('Error', 'Debe configurar al menos un nivel de descuento', 'error');
          return false;
        }
        // Validar que los niveles no se superpongan
        for (let i = 0; i < conditionsData.tiers.length - 1; i++) {
          const current = conditionsData.tiers[i];
          const next = conditionsData.tiers[i + 1];
          if (current.max_quantity && next.min_quantity <= current.max_quantity) {
            Swal.fire('Error', `Los niveles ${i + 1} y ${i + 2} se superponen. Revise las cantidades.`, 'error');
            return false;
          }
        }
        break;
    }

    // Validar acciones - solo para reglas que no sean tiered_discount ni buy_x_get_y
    if (selectedRuleType !== 'tiered_discount' && selectedRuleType !== 'buy_x_get_y') {
      if (!actionsData.discount_value || actionsData.discount_value <= 0) {
        Swal.fire('Error', 'El valor del descuento debe ser mayor a 0', 'error');
        return false;
      }
      
      if (actionsData.discount_type === 'percentage' && actionsData.discount_value > 100) {
        Swal.fire('Error', 'El porcentaje de descuento no puede ser mayor a 100%', 'error');
        return false;
      }
    }

    return true;
  };

  return (<>
    <Table gridRef={gridRef} title='Reglas de Descuento' rest={discountRulesRest}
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
            text: 'Nueva regla',
            hint: 'Crear nueva regla de descuento',
            onClick: () => onModalOpen()
          }
        });
      }}
      columns={[
        {
          dataField: 'id',
          caption: 'ID',
          width: '60px',
          visible: false
        },
        {
          dataField: 'name',
          caption: 'Nombre',
          width: '25%',
          cellTemplate: (container, { data }) => {
            ReactAppend(container, 
              <div>
                <strong className="d-block">{data.name}</strong>
                <small className="text-muted">{formatRuleDescription(data)}</small>
                <div className="d-flex flex-wrap gap-1 mt-1">
                  {(data.stop_further_rules === 1 || data.stop_further_rules === true || data.stop_further_rules === '1') ? (
                    <span className="badge badge-soft-danger" title="Detiene la evaluación de reglas posteriores si se aplica esta regla">
                      <i className="fa fa-stop-circle mr-1"></i>Detiene otras
                    </span>
                  ) : null}
                  {(data.combinable === 1 || data.combinable === true || data.combinable === '1') ? (
                    <span className="badge badge-soft-success" title="Combinable con otras reglas de descuento">
                      <i className="fa fa-layer-group mr-1"></i>Combinable
                    </span>
                  ) : (
                    <span className="badge badge-soft-secondary" title="No combinable con otras reglas de descuento">
                      <i className="fa fa-ban mr-1"></i>No combinable
                    </span>
                  )}
                </div>
              </div>
            )
          }
        },
        {
          dataField: 'rule_type',
          caption: 'Tipo',
          width: '15%',
          cellTemplate: (container, { data }) => {
            const typeName = ruleTypes[data.rule_type]?.name || data.rule_type
            container.html(renderToString(
              <span className="badge badge-info">{typeName}</span>
            ))
          }
        },
        {
          dataField: 'priority',
          caption: 'Prioridad',
          width: '90px',
          sortOrder: 'desc',
          sortIndex: 0,
          cellTemplate: (container, { data }) => {
            container.html(renderToString(
              <span className="badge badge-primary">{data.priority}</span>
            ))
          }
        },
        {
          dataField: 'dates',
          caption: 'Vigencia',
          width: '15%',
          allowFiltering: false,
          cellTemplate: (container, { data }) => {
            const content = (data.starts_at || data.ends_at) 
              ? <>                  {data.starts_at && <div><small><strong>Desde:</strong> {formatDisplayDate(data.starts_at)}</small></div>}
                  {data.ends_at && <div><small><strong>Hasta:</strong> {formatDisplayDate(data.ends_at)}</small></div>}
                </>
              : <small className="text-muted">Sin límite de tiempo</small>
            
            container.html(renderToString(content))
          }
        },
        {
          dataField: 'usage',
          caption: 'Uso',
          width: '10%',
          allowFiltering: false,
          cellTemplate: (container, { data }) => {
            const usage = data.used_count || 0
            const limit = data.usage_limit
            const content = limit 
              ? `${usage}/${limit}`
              : `${usage}`
            
            container.html(renderToString(
              <div className="text-center">
                <strong>{content}</strong>
                {limit && <div className="progress progress-sm mt-1">
                  <div className="progress-bar" style={{width: `${Math.min((usage/limit)*100, 100)}%`}}></div>
                </div>}
              </div>
            ))
          }
        },
        {
          dataField: 'status',
          caption: 'Estado',
          width: '10%',
          cellTemplate: (container, { data }) => {
            container.html(getStatusBadge(data))
          }
        },
        {
          dataField: 'active',
          caption: 'Activa',
          width: '80px',
          cellTemplate: (container, { data }) => {
                            const is_newValue = data.active === 1 || data.active === '1' || data.active === true;
                            ReactAppend(
                                container,
                                <SwitchFormGroup
                                    checked={is_newValue}
                                    onChange={(e) =>
                                        onBooleanChange({
                                            id: data.id,
                                            field: "active",
                                            value: e.target.checked ? 1 : 0,
                                        })
                                    }
                                />
                            );
                        },
        },
        {
          caption: 'Acciones',
          width: '150px',
          cellTemplate: (container, { data }) => {
            container.css('text-overflow', 'unset')
            container.append(DxButton({
              className: 'btn btn-xs btn-soft-warning mr-1',
              title: 'Reiniciar stock de uso',
              icon: 'fa fa-redo',
              onClick: () => onResetUsageClicked(data)
            }))
            container.append(DxButton({
              className: 'btn btn-xs btn-soft-info mr-1',
              title: 'Duplicar',
              icon: 'fa fa-copy',
              onClick: () => onDuplicateClicked(data.id)
            }))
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

    {/* Modal principal */}
    <Modal modalRef={modalRef} title={isEditing ? 'Editar regla de descuento' : 'Nueva regla de descuento'} onSubmit={onModalSubmit} size='lg'>
      <div className='row' id='discount-rule-form'>
        <input ref={idRef} type='hidden' />
        
        {/* Información básica */}
        <div className="col-md-8">
          <InputFormGroup eRef={nameRef} label='Nombre de la regla' required />
          <TextareaFormGroup eRef={descriptionRef} label='Descripción' rows={2} />
        </div>
        <div className="col-md-4">
          <SwitchFormGroup eRef={activeRef} label='Regla activa' />
          <InputFormGroup eRef={priorityRef} label='Prioridad' type='number' min={0} specification='Mayor número = mayor prioridad' />
        </div>

        {/* Tipo de regla */}
        <div className="col-md-6">
          <SelectFormGroup 
            eRef={ruleTypeRef} 
            label='Tipo de regla' 
            dropdownParent={"#discount-rule-form"}
            required 
           
          >
            <option value=''>Seleccione un tipo</option>
            {Object.entries(ruleTypes).map(([key, type]) => (
                <option key={key} value={key}>{type.name}</option>
                ))}
          </SelectFormGroup>
        </div>

        {/* Fechas */}
        <div className="col-md-3">
          <InputFormGroup eRef={startsAtRef} label='Inicia' type='datetime-local' />
        </div>
        <div className="col-md-3">
          <InputFormGroup eRef={endsAtRef} label='Termina' type='datetime-local' />
        </div>

        {/* Límites de uso */}
        <div className="col-md-6">
          <InputFormGroup eRef={usageLimitRef} label='Límite total de usos' type='number' min={1} />
        </div>
        <div className="col-md-6">
          <InputFormGroup eRef={usageLimitPerCustomerRef} label='Límite por cliente' type='number' min={1} />
        </div>

        {/* Configuración avanzada */}
        <div className="col-md-6">
          <SwitchFormGroup eRef={combinableRef} label='Combinable con otras reglas' />
        </div>
        <div className="col-md-6">
          <SwitchFormGroup eRef={stopFurtherRulesRef} label='Detener evaluación de otras reglas' />
        </div>

        {/* Botón para configurar condiciones y acciones */}
        <div className="col-12">
          <hr />
          <button type="button" className="btn btn-info btn-block" onClick={openConditionsModal}>
            <i className="fa fa-cogs mr-2"></i>
            Configurar Condiciones y Acciones
          </button>          <small className="text-muted">
            Define cuándo se aplica la regla y qué descuento otorga
          </small>
        </div>
      </div>
    </Modal>
      {/* Modal para condiciones y acciones - Configurable */}
    <Modal modalRef={conditionsModalRef} title='Configurar Condiciones y Acciones' size='xl'
           onSubmit={(e) => {
             e.preventDefault();
             
             // Validar configuración con los valores actuales de los campos
             if (validateRuleConfiguration()) {
               // Si la validación pasa, actualizar los estados
               const fieldValues = getFieldValues();
               const ruleTypeVal = selectedRuleType || $(ruleTypeRef.current).val();
               setConditions(prev => ({
                 ...prev,
                 ...fieldValues.conditions,
                 ...((ruleTypeVal === 'quantity_discount') ? {
                   product_ids: selectedProducts.map(p => p.id),
                   selected_product_ids: selectedProducts.map(p => p.id)
                 } : {})
               }));
               setActions(prev => ({ ...prev, ...fieldValues.actions }));
               
               $(conditionsModalRef.current).modal('hide');
               Swal.fire({
                 icon: 'success',
                 title: '¡Configuración guardada!',
                 text: 'Las condiciones y acciones han sido configuradas correctamente.',
                 timer: 2000,
                 showConfirmButton: false
               });
             }
           }}>
      <div className="row" id='conditions-actions-form'>
        <div className="col-12">
          {selectedRuleType ? (
            <div>
              <div className="alert alert-info">
                <h5><i className="fa fa-info-circle mr-2"></i>Tipo de regla: {ruleTypes[selectedRuleType]?.name}</h5>
                <p>{ruleTypes[selectedRuleType]?.description}</p>
                <small><strong>Ejemplo:</strong> {ruleTypes[selectedRuleType]?.example}</small>
              </div>
              
              <div className="row">
                {/* CONDICIONES */}
                <div className="col-md-6">
                  <div className="card">
                    <div className="card-header">
                      <h6 className="mb-0"><i className="fa fa-filter mr-2"></i>Condiciones (¿Cuándo aplicar?)</h6>
                    </div>
                    <div className="card-body">
                      {renderConditionsForm()}
                    </div>
                  </div>
                </div>
                
                {/* ACCIONES */}
                <div className="col-md-6">
                  <div className="card">
                    <div className="card-header">
                      <h6 className="mb-0"><i className="fa fa-bolt mr-2"></i>Acciones (¿Qué descuento dar?)</h6>
                    </div>
                    <div className="card-body">
                      {renderActionsForm()}
                    </div>
                  </div>
                </div>
              </div>
                {/* Vista previa */}
              <div className="mt-3">
                <div className="alert alert-success">
                  <h6><i className="fa fa-eye mr-2"></i>Vista previa de la regla:</h6>
                  <p className="mb-2">{generateRulePreview()}</p>                  <button 
                    type="button" 
                    className="btn btn-sm btn-info"
                    onClick={() => {
                      if (validateRuleConfiguration()) {
                        Swal.fire({
                          icon: 'success',
                          title: '¡Configuración válida!',
                          text: 'La regla está configurada correctamente y lista para usar.',
                          timer: 2000,
                          showConfirmButton: false
                        });
                      }
                    }}
                  >
                    <i className="fa fa-check mr-1"></i> Probar configuración
                  </button></div>
              </div>
            </div>
          ) : (
            <div className="alert alert-warning">
              <h5><i className="fa fa-exclamation-triangle mr-2"></i>Selecciona un tipo de regla</h5>
              <p>Primero debes seleccionar un tipo de regla para configurar las condiciones y acciones.</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  </>)
}

CreateReactScript((el, properties) => {
  createRoot(el).render(
  <BaseAdminto {...properties} title='Reglas de Descuento'>
    <DiscountRules {...properties} />
  </BaseAdminto>);
})
