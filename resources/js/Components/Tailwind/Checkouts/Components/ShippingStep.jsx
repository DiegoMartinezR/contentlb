import { useCallback, useEffect, useState } from "react";
import AsyncSelect from "react-select/async";
import Number2Currency, { CurrencySymbol } from "../../../../Utils/Number2Currency";
import { getActiveCurrency, getExchangeRate, resolveItemPrices, convertPenToActiveCurrency } from "../../../../Utils/PriceHelper";
import DeliveryPricesRest from "../../../../Actions/DeliveryPricesRest";
import CouponsRest from "../../../../Actions/CouponsRest";
import { processCulqiPayment } from "../../../../Actions/culqiPayment";
import { processIzipayPayment, getIzipayPaymentAvailability, IZIPAY_YAPE_MAX_PEN, IZIPAY_PLIN_MAX_PEN } from "../../../../Actions/izipayPayment";
import { processPowerpayPayment } from "../../../../Actions/powerpayPayment";
import ButtonPrimary from "./ButtonPrimary";
import ButtonSecondary from "./ButtonSecondary";
import InputForm from "./InputForm";
import SelectForm from "./SelectForm";
import OptionCard from "./OptionCard";
import FreeItemsDisplay from "./FreeItemsDisplay";
import StorePickupSelector from "./StorePickupSelector";
import { CheckCircle2, CreditCard, Globe, InfoIcon, ShieldCheck, UserRoundX, XCircle, XOctagonIcon } from "lucide-react";
import { Notify } from "sode-extend-react";
import { debounce } from "lodash";
import { toast } from "sonner";
import Global from "../../../../Utils/Global";
import Tippy from "@tippyjs/react";

export default function ShippingStep({
    data,
    cart,
    setSale,
    setCode,
    setDelivery,
    setCart,
    onContinue,
    noContinue,
    subTotal,
    igv,
    fleteTotal,
    seguroImportacionTotal,
    derechoArancelarioTotal,
    totalFinal,
    user,
    setEnvio,
    envio,
    ubigeos = [],
    openModal,
    categorias,
    setCouponDiscount: setParentCouponDiscount,
    setCouponCode: setParentCouponCode,
    automaticDiscounts = [], // Descuentos del padre
    automaticDiscountTotal = 0, // Total de descuentos del padre
    setAutomaticDiscounts, // Función para actualizar descuentos en el padre
    setAutomaticDiscountTotal, // Función para actualizar total en el padre
    totalWithoutDiscounts,
    conversionScripts,
    setConversionScripts,
    onPurchaseComplete,
    generals
}) {
    const [selectedUbigeo, setSelectedUbigeo] = useState(null);
    const [defaultUbigeoOption, setDefaultUbigeoOption] = useState(null);
    
    // Get free items from automatic discounts del padre
    const freeItems = automaticDiscounts.reduce((items, discount) => {
        if (discount.free_items && Array.isArray(discount.free_items)) {
            return [...items, ...discount.free_items];
        }
        return items;
    }, []);

    // Tipos de documentos como en ComplaintStech
    const typesDocument = [
        { value: "dni", label: "DNI" },
        { value: "ruc", label: "RUC" },
        { value: "ce", label: "CE" },
        { value: "pasaporte", label: "Pasaporte" },
    ];
    
    const [formData, setFormData] = useState({
        name: user?.name || "",
        lastname: user?.lastname || "",
        email: user?.email || "",
        phone: user?.phone || "",
        documentType: user?.document_type?.toLowerCase() || "", // Normalizar a minúsculas para que coincida con las opciones
        document: user?.document_number || "", // Número de documento (obligatorio)
        department: user?.department || "",
        province: user?.province || "",
        district: user?.district || "",
        address: user?.address || "",
        number: user?.number || "",
        comment: "",
        reference: user?.reference || "",
        ubigeo: user?.ubigeo || null,    });
   
    useEffect(() => {
       
        
        if (user?.ubigeo) {
            // Si tiene ubigeo pero no tiene los campos de texto, buscarlos
            if (!user?.district || !user?.province || !user?.department) {
                
                // Buscar la ubicación usando el ubigeo
                fetch(`/api/ubigeo/find/${user.ubigeo}`)
                    .then(response => response.json())
                    .then(data => {
                        if (data && data.distrito) {
                            const defaultOption = {
                                value: user.ubigeo,
                                label: `${data.distrito}, ${data.provincia}, ${data.departamento}`,
                                data: {
                                    reniec: user.ubigeo,
                                    departamento: data.departamento,
                                    provincia: data.provincia,
                                    distrito: data.distrito
                                }
                            };
                            
                            
                            setDefaultUbigeoOption(defaultOption);
                            setSelectedUbigeo(defaultOption);
                            handleUbigeoChange(defaultOption);
                        } else {
                            console.log('❌ ShippingStep - No se encontró ubicación para ubigeo:', user.ubigeo);
                        }
                    })
                    .catch(error => {
                        console.error('❌ ShippingStep - Error al buscar ubicación:', error);
                    });
            } else {
                // Si tiene todos los datos, usarlos directamente
                const defaultOption = {
                    value: user.ubigeo,
                    label: `${user.district}, ${user.province}, ${user.department}`,
                    data: {
                        reniec: user.ubigeo,
                        departamento: user.department,
                        provincia: user.province,
                        distrito: user.district
                    }
                };
                
                
                setDefaultUbigeoOption(defaultOption);
                setSelectedUbigeo(defaultOption);
                handleUbigeoChange(defaultOption);
            }
        } else {
            console.log('❌ ShippingStep - Usuario sin ubigeo registrado');
        }
    }, [user]);

    // Efecto para actualizar formData cuando cambien los datos del usuario
    useEffect(() => {
        if (user) {
            setFormData(prev => ({
                ...prev,
                name: user.name || prev.name,
                lastname: user.lastname || prev.lastname,
                email: user.email || prev.email,
                phone: user.phone || prev.phone,
                documentType: user.document_type?.toLowerCase() || prev.documentType,
                document: user.document_number || prev.document,
                department: user.department || prev.department,
                province: user.province || prev.province,
                district: user.district || prev.district,
                address: user.address || prev.address,
                number: user.number || prev.number,
                reference: user.reference || prev.reference,
                ubigeo: user.ubigeo || prev.ubigeo,
            }));
        }
    }, [user]);

    const [loading, setLoading] = useState(false);
    const [paymentLoading, setPaymentLoading] = useState(false);

    // Multimoneda (PEN / USD)
    const [activeCurrency, setActiveCurrency] = useState(() => getActiveCurrency());
    useEffect(() => {
        const handleCurrencyChange = (e) => {
            if (e?.detail?.currency) {
                setActiveCurrency(e.detail.currency);
            }
        };
        window.addEventListener('currency-changed', handleCurrencyChange);
        return () => window.removeEventListener('currency-changed', handleCurrencyChange);
    }, []);
    const isUsd = activeCurrency === 'usd';
    
    // Detección robusta de pasarelas de pago disponibles desde props (generals) y Global/window
    const izipayGenEnabled = generals?.find(x => x.correlative === 'checkout_izipay')?.description;
    const izipayGenKey = generals?.find(x => x.correlative === 'checkout_izipay_public_key')?.description;
    const izipaySupportsUsd = generals?.find(x => x.correlative === 'checkout_izipay_supports_usd')?.description;
    const isIzipayAvailable = Boolean(
        (((izipayGenEnabled && ['true', '1', true, 1].includes(izipayGenEnabled)) && (izipayGenKey || Global.IZIPAY_PUBLIC_KEY)) ||
        (Global.IZIPAY_ENABLED && Global.IZIPAY_PUBLIC_KEY)) &&
        (!isUsd || !izipaySupportsUsd || ['true', '1', true, 1, 'on', 'yes', 'si'].includes(izipaySupportsUsd))
    );

    // Culqi y Powerpay solo soportan Soles (PEN)
    const culqiGenEnabled = generals?.find(x => x.correlative === 'checkout_culqi')?.description;
    const culqiGenKey = generals?.find(x => x.correlative === 'checkout_culqi_public_key')?.description;
    const isCulqiAvailable = !isUsd && Boolean(
        ((culqiGenEnabled && ['true', '1', true, 1].includes(culqiGenEnabled)) && (culqiGenKey || Global.CULQI_PUBLIC_KEY)) ||
        (Global.CULQI_ENABLED && Global.CULQI_PUBLIC_KEY)
    );

    const powerpayGenEnabled = generals?.find(x => x.correlative === 'checkout_powerpay')?.description;
    const powerpayMerchantId = generals?.find(x => x.correlative === 'checkout_powerpay_merchant_id')?.description;
    const isPowerpayAvailable = !isUsd && Boolean(
        (powerpayGenEnabled && ['true', '1', true, 1, 'on', 'yes', 'si'].includes(powerpayGenEnabled)) && powerpayMerchantId
    );

    const izipayDisplayName = generals?.find(x => x.correlative === 'checkout_izipay_name')?.description || Global.IZIPAY_NAME || "Izipay (Tarjetas y Billeteras)";
    const culqiDisplayName = generals?.find(x => x.correlative === 'checkout_culqi_name')?.description || Global.CULQI_NAME || "Culqi (Tarjetas y Yape)";
    const powerpayDisplayName = generals?.find(x => x.correlative === 'checkout_powerpay_name')?.description || "Powerpay (BBVA - Cuotas sin intereses)";

    const isAnyPaymentAvailable = isCulqiAvailable || isIzipayAvailable || isPowerpayAvailable;

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(() => {
        if (isUsd) return 'izipay';
        if (isIzipayAvailable) return 'izipay';
        if (isPowerpayAvailable) return 'powerpay';
        if (isCulqiAvailable) return 'culqi';
        return 'izipay';
    });

    // Auto-selección si cambia la disponibilidad de métodos o si la moneda es USD
    useEffect(() => {
        if (isUsd) {
            setSelectedPaymentMethod('izipay');
            return;
        }
        if (!isAnyPaymentAvailable) return;
        if (selectedPaymentMethod === 'culqi' && !isCulqiAvailable) {
            setSelectedPaymentMethod(isIzipayAvailable ? 'izipay' : (isPowerpayAvailable ? 'powerpay' : 'culqi'));
        } else if (selectedPaymentMethod === 'izipay' && !isIzipayAvailable) {
            setSelectedPaymentMethod(isPowerpayAvailable ? 'powerpay' : (isCulqiAvailable ? 'culqi' : 'izipay'));
        } else if (selectedPaymentMethod === 'powerpay' && !isPowerpayAvailable) {
            setSelectedPaymentMethod(isIzipayAvailable ? 'izipay' : (isCulqiAvailable ? 'culqi' : 'powerpay'));
        }
    }, [isUsd, isCulqiAvailable, isIzipayAvailable, isPowerpayAvailable]);

    // Asegurar sincronización en memoria con Global para el SDK de Izipay
    useEffect(() => {
        if (isIzipayAvailable && izipayGenKey) {
            Global.IZIPAY_ENABLED = true;
            Global.IZIPAY_PUBLIC_KEY = izipayGenKey;
            if (typeof window !== 'undefined') {
                window.IZIPAY_ENABLED = true;
                window.IZIPAY_PUBLIC_KEY = izipayGenKey;
            }
        }
    }, [isIzipayAvailable, izipayGenKey]);
    const [rawShippingOptions, setRawShippingOptions] = useState([]);
    const [shippingOptions, setShippingOptions] = useState([]);
    const [selectedOption, setSelectedOption] = useState(null);

    useEffect(() => {
        if (rawShippingOptions.length > 0) {
            const formatted = rawShippingOptions.map(opt => ({
                ...opt,
                price: isUsd ? convertPenToActiveCurrency(opt.original_price ?? opt.price, 'usd') : (opt.original_price ?? opt.price ?? 0)
            }));
            setShippingOptions(formatted);
            const match = formatted.find(o => o.type === selectedOption) || formatted[0];
            if (match) {
                setEnvio(match.price);
            }
        }
    }, [isUsd]);
    const [costsGet, setCostsGet] = useState(null);
    const [errors, setErrors] = useState({});
    const [searchInput, setSearchInput] = useState("");
    const [expandedCharacteristics, setExpandedCharacteristics] = useState(false);
    
    
    // Estados para cupones
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    // El descuento del cupón se calcula sobre el total real, no solo el subtotal
    const [couponDiscount, setCouponDiscount] = useState(0); // solo para compatibilidad visual
    const [couponLoading, setCouponLoading] = useState(false);
    const [couponError, setCouponError] = useState("");

    // Estados para retiro en tienda
    const [selectedStore, setSelectedStore] = useState(null);
    const [showStoreSelector, setShowStoreSelector] = useState(false);

    // Estado para modal de login
    const [showLoginModal, setShowLoginModal] = useState(false);

    // Función de validación mejorada con alertas específicas
    const validateForm = () => {
        const newErrors = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[0-9]{9}$/; // Validar que sea exactamente 9 dígitos

        if (!formData.name.trim()) {
            newErrors.name = "Nombre es requerido";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su nombre",
                 icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.lastname.trim()) {
            newErrors.lastname = "Apellido es requerido";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su apellido",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.documentType.trim()) {
            newErrors.documentType = "Tipo de documento es requerido";
            toast.error("Campo requerido", {
                description: "Por favor seleccione el tipo de documento",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.document.trim()) {
            newErrors.document = "Número de documento es requerido";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su número de documento",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.email.trim()) {
            newErrors.email = "Email es requerido";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su correo electrónico",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        } else if (!emailRegex.test(formData.email)) {
            newErrors.email = "Email inválido";
            toast.error("Email inválido", {
                description: "Por favor ingrese un correo electrónico válido",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.phone.trim()) {
            newErrors.phone = "Teléfono es requerido";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su número de teléfono",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        } else if (!phoneRegex.test(formData.phone.trim())) {
            newErrors.phone = "Teléfono debe tener exactamente 9 dígitos";
            toast.error("Teléfono inválido", {
                description: "El teléfono debe tener exactamente 9 dígitos",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.ubigeo) {
            newErrors.ubigeo = "Ubicación es requerida";
            toast.error("Campo requerido", {
                description: "Por favor seleccione su ubicación de entrega",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!formData.address) {
            newErrors.address = "Dirección es requerida";
            toast.error("Campo requerido", {
                description: "Por favor ingrese su dirección de entrega",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        if (!selectedOption) {
            newErrors.shipping = "Seleccione un método de envío";
            toast.error("Método de envío requerido", {
                description: "Por favor seleccione un método de envío",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }
        
        // Validar tienda seleccionada si es retiro en tienda
        if (selectedOption === "store_pickup" && !selectedStore) {
            newErrors.store = "Seleccione una tienda para el retiro";
            toast.error("Tienda requerida", {
                description: "Por favor seleccione una tienda para retirar su pedido",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Función para manejar la selección de tienda
    const handleStoreSelect = (store) => {
        setSelectedStore(store);
        setErrors(prev => ({ ...prev, store: "" }));
    };

    // Función para enfocar el primer campo con error y hacer scroll suave
    const focusFirstError = (errors) => {
        const errorOrder = ['name', 'lastname', 'documentType', 'document', 'email', 'phone', 'ubigeo', 'address', 'shipping'];
        
        for (const fieldName of errorOrder) {
            if (errors[fieldName]) {
                let targetElement = null;
                let shouldFocus = false;

                if (fieldName === 'ubigeo') {
                    // Para el select de ubicación, buscar el contenedor del react-select
                    targetElement = document.querySelector('[name="ubigeo"]')?.parentElement?.parentElement || 
                                   document.querySelector('.css-1s2u09g-control') || 
                                   document.querySelector('[class*="react-select"]');
                } else if (fieldName === 'shipping') {
                    // Para la sección de métodos de envío, buscar el contenedor de radio buttons
                    targetElement = document.querySelector('input[name="shipping"]')?.closest('.space-y-4') ||
                                   document.querySelector('.space-y-4 h3') ||
                                   document.querySelector('h3');
                } else {
                    // Para campos normales (input, textarea)
                    targetElement = document.querySelector(`[name="${fieldName}"]`);
                    shouldFocus = true;
                }

                if (targetElement) {
                    // Hacer scroll suave al elemento
                    targetElement.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                        inline: "nearest"
                    });

                    // Si es un campo que se puede enfocar, hacerlo después del scroll
                    if (shouldFocus) {
                        setTimeout(() => {
                            try {
                                targetElement.focus();
                                // Opcional: seleccionar el texto si es un input
                                if (targetElement.tagName === 'INPUT' && targetElement.type === 'text') {
                                    targetElement.select();
                                }
                            } catch (error) {
                                console.warn('No se pudo enfocar el elemento:', error);
                            }
                        }, 600); // Tiempo suficiente para completar el scroll
                    }

                    // Agregar efecto visual de resaltado
                    highlightElement(targetElement);

                    break; // Solo enfocar el primer error
                }
            }
        }
    };

    // Función auxiliar para agregar efecto visual temporal a un elemento
    const highlightElement = (element) => {
        if (!element) return;
        
        // Crear un div de overlay temporal para el efecto de resaltado
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: absolute;
            top: -2px;
            left: -2px;
            right: -2px;
            bottom: -2px;
            border: 2px solid #ef4444;
            border-radius: 8px;
            pointer-events: none;
            z-index: 1000;
            animation: pulse 0.6s ease-in-out;
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.2);
        `;
        
        // Agregar keyframes para la animación si no existen
        if (!document.querySelector('#error-highlight-styles')) {
            const style = document.createElement('style');
            style.id = 'error-highlight-styles';
            style.textContent = `
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.02); opacity: 0.8; }
                    100% { transform: scale(1); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Posicionar el elemento padre como relative si no lo está
        const originalPosition = element.style.position;
        if (!originalPosition || originalPosition === 'static') {
            element.style.position = 'relative';
        }
        
        element.appendChild(overlay);
        
        // Remover el overlay después de la animación
        setTimeout(() => {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
                // Restaurar posición original si fue cambiada
                if (!originalPosition || originalPosition === 'static') {
                    element.style.position = originalPosition;
                }
            }
        }, 1200);
    };

    const handleUbigeoChange = async (selected) => {
        if (!selected) return;
        
        setErrors(prev => ({ ...prev, ubigeo: "" }));
        const { data } = selected;

        setFormData(prev => ({
            ...prev,
            department: data.departamento,
            province: data.provincia,
            district: data.distrito,
            ubigeo: data.reniec,
        }));

        setLoading(true);
        try {
            // Calcular el total del carrito para la lógica condicional
            const cartTotal = cart.reduce((sum, item) => sum + (item.final_price * item.quantity), 0);
           
            
            const response = await DeliveryPricesRest.getShippingCost({
                ubigeo: data.reniec,
                cart_total: cartTotal, // Enviar el total del carrito
            });

         
            const options = [];
            let hasStorePickup = false;

            // 1. ENVÍO GRATIS: SOLO para zonas con is_free=true Y que califiquen por monto
            if (response.data.is_free && response.data.qualifies_free_shipping) {
                options.push({
                    type: "free",
                    price: 0,
                    description: response.data.standard.description,
                    deliveryType: response.data.standard.type,
                    characteristics: response.data.standard.characteristics,
                });
            }

            // 2. ENVÍO NORMAL: Si existe standard, siempre agregarlo (excepto para zonas is_free que califican para gratis)
            if (response.data.standard) {
                // Solo agregar envío normal si NO es zona gratis que califica, o si es zona gratis que NO califica
                if (!response.data.is_free || (response.data.is_free && !response.data.qualifies_free_shipping)) {
                    
                    // Limpiar cualquier mención de "envío gratis" en la descripción si NO es zona is_free
                    let cleanDescription = response.data.standard.description;
                    if (!response.data.is_free) {
                        // Para zonas que NO son is_free, remover cualquier mención de envío gratis
                        cleanDescription = cleanDescription
                            .replace(/envío gratis.*?/gi, '')
                            .replace(/envio gratis.*?/gi, '')
                            .replace(/gratis.*?compras.*?/gi, '')
                            .replace(/mayor.*?200.*?/gi, '')
                            .replace(/200.*?mayor.*?/gi, '')
                            .replace(/\s+/g, ' ') // Limpiar espacios extras
                            .trim();
                        
                        // Si queda vacío, usar una descripción por defecto
                        if (!cleanDescription) {
                            cleanDescription = "Delivery a domicilio";
                        }
                    }
                    
                    options.push({
                        type: "standard",
                        price: response.data.standard.price,
                        description: cleanDescription,
                        deliveryType: response.data.standard.type,
                        characteristics: response.data.standard.characteristics,
                    });
                }
            }

            // 3. ENVÍO EXPRESS: Si existe express, siempre agregarlo
            if (response.data.express && response.data.express.price > 0) {
                options.push({
                    type: "express",
                    price: response.data.express.price,
                    description: response.data.express.description,
                    deliveryType: response.data.express.type,
                    characteristics: response.data.express.characteristics,
                });
            }

            // 4. ENVÍO AGENCIA: Si existe agency, agregarlo
            if (response.data.is_agency && response.data.agency) {
                options.push({
                    type: "agency",
                    price: response.data.agency.price || 0,
                    description: response.data.agency.description,
                    deliveryType: response.data.agency.type,
                    characteristics: response.data.agency.characteristics,
                });
            }

            // 5. RETIRO EN TIENDA: Si está disponible, marcar para agregar después
            if (response.data.is_store_pickup) {
                hasStorePickup = true;
            }

            // Si hay retiro en tienda disponible, agregar la opción usando los datos que ya vienen en la respuesta
            if (hasStorePickup || response.data.is_store_pickup) {
                // Evitar duplicados si ya existe la opción
                const alreadyHasStorePickup = options.some(opt => opt.type === "store_pickup");
                if (!alreadyHasStorePickup) {
                    // Usar los datos que ya vienen en la respuesta de DeliveryPricesRest.getShippingCost()
                    if (response.data.store_pickup) {
                        options.push({
                            type: "store_pickup",
                            price: response.data.store_pickup.price,
                            description: response.data.store_pickup.description,
                            deliveryType: response.data.store_pickup.type,
                            characteristics: response.data.store_pickup.characteristics,
                        });
                    } else {
                        // Si no hay datos específicos de store_pickup, usar valores por defecto
                        options.push({
                            type: "store_pickup",
                            price: 0,
                            description: "Retira tu pedido en una de nuestras tiendas",
                            deliveryType: "Retiro en Tienda",
                            characteristics: ["Sin costo de envío", "Horarios flexibles", "Atención personalizada"],
                        });
                    }
                }
                setShowStoreSelector(true);
            } else {
                setShowStoreSelector(false);
                setSelectedStore(null);
            }

            setRawShippingOptions(options.map(opt => ({ ...opt, original_price: opt.price })));
            const convertedOptions = options.map(opt => ({
                ...opt,
                original_price: opt.price,
                price: isUsd ? convertPenToActiveCurrency(opt.price, 'usd') : (opt.price || 0)
            }));
            setShippingOptions(convertedOptions);
            setSelectedOption(convertedOptions[0]?.type || null);
            setEnvio(convertedOptions[0]?.price || 0);
            setExpandedCharacteristics(false); // Reset expansion state when location changes
            
        } catch (error) {
            //console.error("Error al obtener precios de envío:", error);
            toast.error("Sin cobertura", {
                description: `No realizamos envíos a esta ubicación.`,
                icon: <XOctagonIcon className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "bottom-center",
            });
          
            setRawShippingOptions([]);
            setShippingOptions([]);
            setSelectedOption(null);
            setEnvio(0);
            setExpandedCharacteristics(false); // Reset expansion state on error
        }
        setLoading(false);
    };

    const handlePayment = async (e) => {
        e.preventDefault();

        // Prevenir múltiples clicks
        if (paymentLoading) return;

        if (!user) {
            setShowLoginModal(true);
            return;
        }

        const currentErrors = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[0-9]{9}$/;

        // Validación sin mostrar toast aún
        if (!formData.name.trim()) currentErrors.name = "Nombre es requerido";
        if (!formData.lastname.trim()) currentErrors.lastname = "Apellido es requerido";
        if (!formData.documentType.trim()) currentErrors.documentType = "Tipo de documento es requerido";
        if (!formData.document.trim()) currentErrors.document = "Número de documento es requerido";
        if (!formData.email.trim()) {
            currentErrors.email = "Email es requerido";
        } else if (!emailRegex.test(formData.email)) {
            currentErrors.email = "Email inválido";
        }
        if (!formData.phone.trim()) {
            currentErrors.phone = "Teléfono es requerido";
        } else if (!phoneRegex.test(formData.phone.trim())) {
            currentErrors.phone = "Teléfono debe tener exactamente 9 dígitos";
        }
        if (!formData.ubigeo) currentErrors.ubigeo = "Ubicación es requerida";
        if (!formData.address) currentErrors.address = "Dirección es requerida";
        if (!selectedOption) currentErrors.shipping = "Seleccione un método de envío";

        if (Object.keys(currentErrors).length > 0) {
            setErrors(currentErrors);
            
            // Mostrar toast específico para el primer error
            const firstErrorKey = Object.keys(currentErrors)[0];
            const errorMessages = {
                name: "Por favor ingrese su nombre",
                lastname: "Por favor ingrese su apellido",
                documentType: "Por favor seleccione el tipo de documento",
                document: "Por favor ingrese su número de documento",
                email: currentErrors.email?.includes("inválido") ? "Por favor ingrese un correo electrónico válido" : "Por favor ingrese su correo electrónico",
                phone: currentErrors.phone?.includes("9 dígitos") ? "El teléfono debe tener exactamente 9 dígitos" : "Por favor ingrese su número de teléfono",
                ubigeo: "Por favor seleccione su ubicación de entrega",
                address: "Por favor ingrese su dirección de entrega",
                shipping: "Por favor seleccione un método de envío"
            };

            toast.error("Complete el campo requerido", {
                description: errorMessages[firstErrorKey],
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 4000,
                position: "top-center",
            });

            // Enfocar el primer campo con error y hacer scroll suave
            focusFirstError(currentErrors);
            return;
        }

        setPaymentLoading(true);

        // Flujo de pago para Izipay Pop-up
        if (selectedPaymentMethod === 'izipay') {
            if (!isIzipayAvailable) {
                toast.error("Método de pago no disponible", {
                    description: "Izipay no está configurado correctamente.",
                    icon: <XCircle className="h-5 w-5 text-red-500" />,
                    duration: 4000,
                    position: "top-center",
                });
                setPaymentLoading(false);
                return;
            }

            const iziRequest = {
                user_id: user?.id,
                ...formData,
                fullname: `${formData.name} ${formData.lastname}`,
                country: "Perú",
                document_type: formData.documentType,
                amount: roundToTwoDecimals(finalTotalWithCommission),
                delivery: roundToTwoDecimals(envio),
                currency: isUsd ? 'USD' : 'PEN',
                seguro_importacion_total: roundToTwoDecimals(seguroImportacionTotal || 0),
                derecho_arancelario_total: roundToTwoDecimals(derechoArancelarioTotal || 0),
                flete_total: roundToTwoDecimals(fleteTotal || 0),
                delivery_type: selectedOption,
                store_id: selectedOption === "store_pickup" ? selectedStore?.id : null,
                cart: cart,
                coupon_id: appliedCoupon?.id || null,
                coupon_code: appliedCoupon?.code || null,
                coupon_discount: roundToTwoDecimals(couponDiscount || 0),
                payment_commission: roundToTwoDecimals(calculatedCommission),
                payment_commission_percentage: roundToTwoDecimals(activeCommissionPct),
                payment_method: 'izipay',
                applied_promotions: automaticDiscounts || [],
                promotion_discount: roundToTwoDecimals(automaticDiscountTotal || 0),
            };

            try {
                const response = await processIzipayPayment(iziRequest);
                if (response && response.status) {
                    const saleData = response.data || response.sale;
                    const itemsCart = (Array.isArray(cart) && cart.length > 0)
                        ? [...cart]
                        : (Array.isArray(response.sale) ? response.sale : (saleData?.details || []));
                    setSale(itemsCart);
                    setDelivery(saleData?.delivery || envio);
                    setCode(response.orderNumber || saleData?.code);
                    window.history.pushState(null, '', `?code=${response.orderNumber || saleData?.code}`);
                    setCart([]);
                    onContinue();
                }
            } catch (err) {
                console.error("❌ Error en processIzipayPayment:", err);
            } finally {
                setPaymentLoading(false);
            }
            return;
        }

        if (selectedPaymentMethod === 'powerpay') {
            const powerpayRequest = {
                user_id: user?.id || null,
                ...formData,
                fullname: `${formData.name} ${formData.lastname}`,
                country: "Perú",
                document_type: formData.documentType || 'DNI',
                document: formData.document,
                amount: roundToTwoDecimals(finalTotalWithCommission),
                delivery: roundToTwoDecimals(envio),
                seguro_importacion_total: roundToTwoDecimals(seguroImportacionTotal || 0),
                derecho_arancelario_total: roundToTwoDecimals(derechoArancelarioTotal || 0),
                flete_total: roundToTwoDecimals(fleteTotal || 0),
                delivery_type: selectedOption,
                store_id: selectedOption === "store_pickup" ? selectedStore?.id : null,
                cart: cart,
                coupon_id: appliedCoupon?.id || null,
                coupon_code: appliedCoupon?.code || null,
                coupon_discount: roundToTwoDecimals(couponDiscount || 0),
                payment_commission: roundToTwoDecimals(calculatedCommission),
                payment_commission_percentage: roundToTwoDecimals(activeCommissionPct),
                payment_method: 'powerpay',
                applied_promotions: automaticDiscounts || [],
                promotion_discount: roundToTwoDecimals(automaticDiscountTotal || 0),
            };

            try {
                await processPowerpayPayment(powerpayRequest);
            } catch (err) {
                console.error("❌ Error en processPowerpayPayment:", err);
            } finally {
                setPaymentLoading(false);
            }
            return;
        }

        try {
            // ✅ Verificar que Culqi esté habilitado antes de procesar el pago
            if (!Global.CULQI_ENABLED) {
                toast.error("Método de pago no disponible", {
                    description: "El procesamiento de pagos con tarjeta está temporalmente deshabilitado",
                    icon: <XCircle className="h-5 w-5 text-red-500" />,
                    duration: 4000,
                    position: "top-center",
                });
                setPaymentLoading(false);
                return;
            }

            if (!Global.CULQI_PUBLIC_KEY) {
                toast.error("Error de configuración", {
                    description: "El sistema de pagos no está configurado correctamente",
                    icon: <XCircle className="h-5 w-5 text-red-500" />,
                    duration: 4000,
                    position: "top-center",
                });
                setPaymentLoading(false);
                return;
            }

            const request = {
                user_id: user.id,
                ...formData,
                fullname: `${formData.name} ${formData.lastname}`,
                country: "Perú",
                document_type: formData.documentType, // Cambiar a document_type para que coincida con lo que espera el backend
                amount: roundToTwoDecimals(finalTotalWithCommission),
                delivery: roundToTwoDecimals(envio),
                // Campos de importación
                seguro_importacion_total: roundToTwoDecimals(seguroImportacionTotal || 0),
                derecho_arancelario_total: roundToTwoDecimals(derechoArancelarioTotal || 0),
                flete_total: roundToTwoDecimals(fleteTotal || 0),
                delivery_type: selectedOption, // Agregar tipo de entrega
                store_id: selectedOption === "store_pickup" ? selectedStore?.id : null, // ID de tienda si es retiro en tienda
                cart: cart,
                // Información del cupón - todos redondeados a 2 decimales
                coupon_id: appliedCoupon?.id || null,
                coupon_code: appliedCoupon?.code || null,
                coupon_discount: roundToTwoDecimals(couponDiscount || 0),
                // Comisión del método de pago
                payment_commission: roundToTwoDecimals(calculatedCommission),
                payment_commission_percentage: roundToTwoDecimals(culqiCommission),
                // Información de promociones automáticas
                applied_promotions: automaticDiscounts || [],
                promotion_discount: roundToTwoDecimals(automaticDiscountTotal || 0),
            };

       

            const response = await processCulqiPayment(request);


            if (response.status) {
                
                setSale(response.sale);
                setDelivery(response.delivery);
                setCode(response.code);
                
                // Actualizar la URL con el código de compra para mantener la confirmación al recargar
                window.history.pushState(null, '', `?code=${response.code}`);
                
                // Capturar scripts de conversión si están disponibles
                if (response.conversion_scripts) {
                    setConversionScripts(response.conversion_scripts);
                    
                    // Llamar al callback de compra completada si está disponible
                    if (onPurchaseComplete) {
                        try {
                            await onPurchaseComplete(response.sale_id, response.conversion_scripts);
                        } catch (callbackError) {
                            console.error('❌ Error en callback onPurchaseComplete:', callbackError);
                            // No lanzar el error para que continúe el flujo
                        }
                    }
                }
                
                setCart([]);
                onContinue();
            } else {
                toast.error("Error en el pago", {
                    description: response.message || "Pago rechazado",
                    icon: <XOctagonIcon className="h-5 w-5 text-red-500" />,
                    duration: 3000,
                    position: "bottom-center",
                });
            }
        } catch (error) {
            console.error('💥 Error completo en handlePayment:', error);
            
            // No mostrar error si el usuario canceló el pago, cerró el modal,
            // o si culqiPayment.js ya mostró su propio toast de error (alreadyHandled)
            const isCancelled = error === "Pago cancelado por el usuario" || 
                              error?.message === "Pago cancelado por el usuario" || 
                              error?.cancelled === true ||
                              error?.alreadyHandled === true;

            if (!isCancelled) {
                toast.error("Lo sentimos, no puede continuar con la compra", {
                    description: `Ocurrió un error al procesar el pedido: ${error.message || error || "Error desconocido"}`,
                    icon: <XOctagonIcon className="h-5 w-5 text-red-500" />,
                    duration: 5000,
                    position: "bottom-center",
                });
            }
        } finally {
            setPaymentLoading(false);
        }
    };

    const loadOptions = useCallback(
        debounce((inputValue, callback) => {
            if (inputValue.length < 3) {
                callback([]);
                return;
            }

            fetch(`/api/ubigeo/search?q=${encodeURIComponent(inputValue)}`)
                .then((response) => {
                    if (!response.ok) throw new Error("Error en la respuesta");
                    return response.json();
                })
                .then((data) => {
                    const options = data.map((item) => ({
                        value: item.reniec,
                        label: `${item.distrito}, ${item.provincia}, ${item.departamento}`,
                        data: {
                            inei: item.inei,
                            reniec: item.reniec,
                            departamento: item.departamento,
                            provincia: item.provincia,
                            distrito: item.distrito,
                        },
                    }));
                    callback(options);
                })
                .catch((error) => {
                   // console.error("Error:", error);
                    callback([]);
                });
        }, 300),
        []
    );

    useEffect(() => {
        // Limpiar errores cuando los campos son modificados y validar en tiempo real
        setErrors(prev => {
            const newErrors = { ...prev };
            
            // Limpiar errores de campos que ahora tienen valores válidos
            if (formData.name.trim()) delete newErrors.name;
            if (formData.lastname.trim()) delete newErrors.lastname;
            if (formData.documentType.trim()) delete newErrors.documentType;
            if (formData.document.trim()) delete newErrors.document;
            if (formData.email.trim()) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (emailRegex.test(formData.email)) delete newErrors.email;
            }
            if (formData.phone.trim()) {
                const phoneRegex = /^[0-9]{9}$/;
                if (phoneRegex.test(formData.phone.trim())) delete newErrors.phone;
            }
            if (formData.address.trim()) delete newErrors.address;
            if (formData.ubigeo) delete newErrors.ubigeo;
            if (selectedOption) delete newErrors.shipping;
            
            return newErrors;
        });
    }, [formData, selectedOption]);

    const selectStyles = (hasError) => ({
        control: (base) => ({
            ...base,
            border: `1px solid ${hasError ? '#ef4444' : '#e5e7eb'}`, // Added default border color
            boxShadow: 'none',
            minHeight: '50px',
            '&:hover': { borderColor: hasError ? '#ef4444' : '#6b7280' },
            borderRadius: '0.75rem',
            padding: '2px 8px',
        }),
        menu: (base) => ({
            ...base,
            zIndex: 9999,
            marginTop: '4px',
            borderRadius: '8px',
        }),
        option: (base) => ({
            ...base,
            color: '#1f2937',
            backgroundColor: 'white',
            '&:hover': { backgroundColor: '#f3f4f6' },
            padding: '12px 16px',
        }),
    });

    // Función para validar cupón
    const validateCoupon = async () => {
        if (!couponCode.trim()) {
            setCouponError("Ingrese un código de cupón");
            return;
        }

        setCouponLoading(true);
        setCouponError("");

        try {
            // Obtener IDs de categorías y productos del carrito
            const categoryIds = [...new Set(cart.map(item => item.category_id).filter(Boolean))];
            const productIds = cart.map(item => item.id);
            const appliedRuleIds = (automaticDiscounts || [])
                .filter(d => d.id !== 'catalog_offer_discount')
                .map(d => d.id || d.rule_id)
                .filter(Boolean);

            const response = await CouponsRest.validateCoupon({
                code: couponCode.trim(),
                cart_total: subTotal,
                category_ids: categoryIds,
                product_ids: productIds,
                applied_rule_ids: appliedRuleIds,
                currency: activeCurrency,
            });

           

            // Manejar diferentes estructuras de respuesta
            const data = response.data || response; // response.data para nueva estructura, response para estructura anterior
            
            if (data && data.valid) {
                setAppliedCoupon(data.coupon);
                // Redondear el descuento a 2 decimales para evitar problemas de precisión
                const roundedDiscount = Math.round(data.discount * 100) / 100;
                setCouponDiscount(roundedDiscount);
                
                // Actualizar el estado del componente padre
                if (setParentCouponDiscount) {
                    setParentCouponDiscount(roundedDiscount);
                }
                if (setParentCouponCode) {
                    setParentCouponCode(data.coupon?.code || couponCode.trim());
                }
                
                toast.success("Cupón aplicado", {
                    description: data.message || "Cupón aplicado correctamente",
                    duration: 3000,
                    position: "top-center",
                });
            } else {
                const errorMessage = data?.message || "Cupón no válido";
                setCouponError(errorMessage);
                toast.error("Cupón no válido", {
                    description: errorMessage,
                    icon: <XCircle className="h-5 w-5 text-red-500" />,
                    duration: 3000,
                    position: "top-center",
                });
            }
        } catch (error) {
            console.error("Error al validar cupón:", error);
            setCouponError("Error al validar el cupón");
            toast.error("Error", {
                description: error.message || "No se pudo validar el cupón. Intente nuevamente.",
                icon: <XCircle className="h-5 w-5 text-red-500" />,
                duration: 3000,
                position: "top-center",
            });
        } finally {
            setCouponLoading(false);
        }
    };

    // Función para remover cupón
    const removeCoupon = () => {
        setAppliedCoupon(null);
        setCouponDiscount(0);
        setCouponCode("");
        setCouponError("");
        
        // Limpiar el estado del componente padre
        if (setParentCouponDiscount) {
            setParentCouponDiscount(0);
        }
        if (setParentCouponCode) {
            setParentCouponCode("");
        }
        
        toast.success("Cupón removido", {
            description: "El cupón ha sido removido de su pedido",
            duration: 2000,
            position: "top-center",
        });
    };

    // Función auxiliar para redondear valores monetarios con mayor precisión
    const roundToTwoDecimals = (num) => {
        // Convertir a número si es string
        const number = typeof num === 'string' ? parseFloat(num) : num;
        // Usar toFixed para evitar problemas de precisión de punto flotante
        return parseFloat(number.toFixed(2));
    };

    // Calcular el total base antes de cupón (directamente desde totalFinal para consistencia con todos los descuentos e IGV)
    const totalBase = roundToTwoDecimals(totalFinal + (couponDiscount || 0));

    // Calcular el descuento del cupón sobre el total base
    let calculatedCouponDiscount = 0;
    if (appliedCoupon) {
        if (appliedCoupon.type === 'percentage' || appliedCoupon.type === 'percent') {
            calculatedCouponDiscount = (totalBase * Number(appliedCoupon.value)) / 100;
        } else if (appliedCoupon.type === 'fixed') {
            calculatedCouponDiscount = Number(appliedCoupon.value);
        }
    }
    // Sincronizar el estado para mantener compatibilidad visual
    useEffect(() => {
        setCouponDiscount(roundToTwoDecimals(calculatedCouponDiscount));
        if (setParentCouponDiscount) setParentCouponDiscount(roundToTwoDecimals(calculatedCouponDiscount));
    }, [appliedCoupon, subTotal, igv, envio, automaticDiscountTotal]);

    const finalTotalWithCoupon = Math.max(0, roundToTwoDecimals(totalBase - calculatedCouponDiscount));

    // Comisión del método de pago (Culqi / Izipay / Powerpay)
    const culqiCommission = parseFloat(Global.get("checkout_culqi_commission") || 0);
    const izipayCommission = parseFloat(Global.get("checkout_izipay_commission") || Global.IZIPAY_COMMISSION || 0);
    const powerpayCommission = parseFloat(generals?.find(x => x.correlative === 'checkout_powerpay_commission')?.description || 0);
    const activeCommissionPct = selectedPaymentMethod === 'izipay'
        ? izipayCommission
        : (selectedPaymentMethod === 'powerpay' ? powerpayCommission : culqiCommission);
    const calculatedCommission = roundToTwoDecimals(
        finalTotalWithCoupon * (activeCommissionPct / 100)
    );
    const finalTotalWithCommission = roundToTwoDecimals(finalTotalWithCoupon + calculatedCommission);
    const izipayEstimatedTotal = roundToTwoDecimals(
        finalTotalWithCoupon + roundToTwoDecimals(finalTotalWithCoupon * (izipayCommission / 100))
    );
    const izipayMethods = getIzipayPaymentAvailability(isUsd ? 'USD' : 'PEN', izipayEstimatedTotal);
    const totalDiscounts = roundToTwoDecimals((couponDiscount || 0) + (automaticDiscountTotal || 0));

    // Componente Modal de Login
    const LoginModal = () => {
        if (!showLoginModal) return null;

        // Función para cerrar modal al hacer clic en el backdrop
        const handleBackdropClick = (e) => {
            if (e.target === e.currentTarget) {
                setShowLoginModal(false);
            }
        };

        return (
            <div 
                className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                onClick={handleBackdropClick}
            >
                <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl transform transition-all">
                    <div className="text-center">
                        <div className="mb-6">
                            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                                <UserRoundX className="h-8 w-8 customtext-primary" />
                            </div>
                            <h2 className="text-2xl font-bold customtext-neutral-dark mb-3">
                                Acceso requerido
                            </h2>
                            <p className="customtext-neutral-light text-sm leading-relaxed">
                                Para continuar con su compra necesita iniciar sesión o crear una cuenta nueva.
                            </p>
                        </div>
                        
                        <div className="space-y-3">
                            <button
                                onClick={() => {
                                    window.location.href = "/iniciar-sesion";
                                }}
                                className="w-full py-3 px-6 bg-primary text-white font-semibold rounded-lg  focus:outline-none focus:ring-2  focus:ring-offset-2 transition duration-200 transform hover:scale-[1.02]"
                            >
                                Iniciar sesión
                            </button>
                            
                            <button
                                onClick={() => {
                                    window.location.href = "/crear-cuenta";
                                }}
                                className="w-full py-3 px-6 bg-accent text-white font-semibold rounded-lg  focus:outline-none focus:ring-2  focus:ring-offset-2 transition duration-200 transform hover:scale-[1.02]"
                            >
                                Crear cuenta nueva
                            </button>
                            
                            <button
                                onClick={() => setShowLoginModal(false)}
                                className="w-full py-3 px-6 customtext-neutral-light hover:customtext-neutral-dark border border-secondary rounded-lg hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition duration-200"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            {/* Modal de Login */}
            <LoginModal />
            
            <div className="grid grid-cols-1 lg:grid-cols-5 md:gap-8">
            <div className="lg:col-span-3">
                <form className="space-y-4 md:space-y-6 bg-white p-4 md:p-6 rounded-xl shadow-sm" onSubmit={handlePayment}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputForm
                            name="name"
                            label="Nombres"
                            value={formData.name}
                            error={errors.name}
                            onChange={(e) => {
                                setFormData(prev => ({ ...prev, name: e.target.value }));
                                // Limpiar error inmediatamente si el campo ya no está vacío
                                if (e.target.value.trim() && errors.name) {
                                    setErrors(prev => ({ ...prev, name: '' }));
                                }
                            }}
                            required
                            className={`border-gray-200 ${errors.name ? 'border-red-500 bg-red-50' : ''}`}
                        />
                        <InputForm
                            name="lastname"
                            label="Apellidos"
                            value={formData.lastname}
                            error={errors.lastname}
                            onChange={(e) => {
                                setFormData(prev => ({ ...prev, lastname: e.target.value }));
                                if (e.target.value.trim() && errors.lastname) {
                                    setErrors(prev => ({ ...prev, lastname: '' }));
                                }
                            }}
                            required
                            className={`border-gray-200 ${errors.lastname ? 'border-red-500 bg-red-50' : ''}`}
                        />
                    </div>

                    {/* Campos de documento en una fila */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <SelectForm
                                label="Tipo de documento"
                                options={typesDocument}
                                placeholder="Selecciona tu documento"
                                labelClass="block text-sm 2xl:!text-base mb-1 customtext-neutral-dark"
                                value={formData.documentType}
                                error={errors.documentType}
                                onChange={(value) => {
                                    setFormData(prev => ({ ...prev, documentType: value }));
                                    if (value && errors.documentType) {
                                        setErrors(prev => ({ ...prev, documentType: '' }));
                                    }
                                }}
                                required
                            />
                        </div>
                        <InputForm
                            name="document"
                            label="Número de documento"
                            value={formData.document}
                            error={errors.document}
                            onChange={(e) => {
                                setFormData(prev => ({ ...prev, document: e.target.value }));
                                if (e.target.value.trim() && errors.document) {
                                    setErrors(prev => ({ ...prev, document: '' }));
                                }
                            }}
                            placeholder="Ej: 12345678"
                            required
                            className={`border-gray-200 ${errors.document ? 'border-red-500 bg-red-50' : ''}`}
                        />
                    </div>

                    <InputForm
                        name="email"
                        label="Correo electrónico"
                        type="email"
                        value={formData.email}
                        error={errors.email}
                        onChange={(e) => {
                            setFormData(prev => ({ ...prev, email: e.target.value }));
                            if (e.target.value.trim() && errors.email) {
                                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                                if (emailRegex.test(e.target.value)) {
                                    setErrors(prev => ({ ...prev, email: '' }));
                                }
                            }
                        }}
                        required
                        className={`border-gray-200 ${errors.email ? 'border-red-500 bg-red-50' : ''}`}
                    />

                    <InputForm
                        name="phone"
                        label="Teléfono"
                        type="tel"
                        value={formData.phone}
                        error={errors.phone}
                        onChange={(e) => {
                            // Solo permitir números
                            const value = e.target.value.replace(/\D/g, '');
                            setFormData(prev => ({ ...prev, phone: value }));
                            // Validar inmediatamente
                            if (value.length === 9 && errors.phone) {
                                setErrors(prev => ({ ...prev, phone: '' }));
                            }
                        }}
                        maxLength="9"
                        placeholder="Ej: 987654321"
                        required
                        className={`border-gray-200 ${errors.phone ? 'border-red-500 bg-red-50' : ''}`}
                    />

                    <div className="form-group">
                        <label className="block text-sm 2xl:text-base mb-2 font-medium customtext-neutral-dark">
                        Distrito / Provincia / Departamento (Ubicación de entrega)<span className="text-red-500 ml-1">*</span>
                        </label>
                        <AsyncSelect
                            name="ubigeo"
                            cacheOptions
                            value={selectedUbigeo}
                            loadOptions={loadOptions}
                            onChange={(selected) => {
                                setSelectedUbigeo(selected);
                                handleUbigeoChange(selected);
                                setSearchInput(""); // Limpiar input al seleccionar
                            }}
                            inputValue={searchInput}
                            onInputChange={(value, { action }) => {
                                if (action === "input-change") setSearchInput(value);
                            }}
                            onFocus={() => {
                                setSelectedUbigeo(null); // Limpiar selección al enfocar
                                setSearchInput("");      // Limpiar input de búsqueda
                            }}
                            onMenuOpen={() => {
                                if (selectedUbigeo) {
                                    setSelectedUbigeo(null);
                                    setSearchInput("");
                                }
                            }}
                            placeholder="Buscar por Distrito ..."
                            loadingMessage={() => "Buscando ubicaciones..."}
                            noOptionsMessage={({ inputValue }) =>
                                inputValue.length < 3
                                    ? "Buscar por Distrito ..."
                                    : "No se encontraron resultados"
                            }
                            isLoading={loading}
                            styles={selectStyles(!!errors.ubigeo)}
                            formatOptionLabel={({ data }) => (
                                <div className="text-sm py-1">
                                    <div className="font-medium">{data.distrito}</div>
                                    <div className="text-gray-500">
                                        {data.provincia}, {data.departamento}
                                    </div>
                                </div>
                            )}
                            className="w-full rounded-xl transition-all duration-300"
                            menuPortalTarget={document.body}
                            isClearable={true}
                        />
                        {errors.ubigeo && <div className="text-red-500 text-sm mt-1">{errors.ubigeo}</div>}
                    </div>

                    <InputForm
                        name="address"
                        label="Dirección "
                        value={formData.address}
                        error={errors.address}
                        onChange={(e) => {
                            setFormData(prev => ({ ...prev, address: e.target.value }));
                            if (e.target.value.trim() && errors.address) {
                                setErrors(prev => ({ ...prev, address: '' }));
                            }
                        }}
                        required
                        className={`border-gray-200 ${errors.address ? 'border-red-500 bg-red-50' : ''}`}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputForm
                            label="Número"
                            value={formData.number}
                            onChange={(e) => setFormData(prev => ({ ...prev, number: e.target.value }))}
                            className="border-gray-200"
                        />
                        <InputForm
                            label="Referencia"
                            value={formData.reference}
                            onChange={(e) => setFormData(prev => ({ ...prev, reference: e.target.value }))}
                            className="border-gray-200"
                        />
                    </div>

                    {shippingOptions.length > 0 && (
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Método de envío</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {shippingOptions.map((option) => (
                                    <OptionCard
                                        key={option.type}
                                        title={option.deliveryType}
                                        price={option.price}
                                        description={option.description}
                                        selected={selectedOption === option.type}
                                        onSelect={() => {
                                            setSelectedOption(option.type);
                                            setEnvio(option.price);
                                            setErrors(prev => ({ ...prev, shipping: '', store: '' }));
                                            setExpandedCharacteristics(false); // Reset expansion when changing shipping option
                                            
                                            // Reset tienda seleccionada si no es retiro en tienda
                                            if (option.type !== "store_pickup") {
                                                setSelectedStore(null);
                                            }
                                        }}
                                    />
                                ))}
                            </div>
                            {selectedOption && shippingOptions.length > 0 && (
                                <div className="space-y-3 mt-4">
                                    {(() => {
                                        const characteristics = shippingOptions
                                            .find((o) => o.type === selectedOption)
                                            ?.characteristics || [];
                                        
                                        const shouldShowButton = characteristics.length > 1;
                                        const displayedCharacteristics = shouldShowButton && !expandedCharacteristics 
                                            ? characteristics.slice(0, 1) 
                                            : characteristics;

                                        return (
                                            <>
                                                {displayedCharacteristics.map((char, index) => (
                                                    <div key={`char-${index}`} className="flex items-start gap-3 bg-gray-50 p-4 rounded-xl">
                                                        <div className="w-5 flex-shrink-0">
                                                            <InfoIcon className="customtext-primary" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-sm font-medium customtext-neutral-dark">{char}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                                
                                                {shouldShowButton && (
                                                    <div className="flex justify-center mt-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => setExpandedCharacteristics(!expandedCharacteristics)}
                                                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium customtext-primary hover:bg-blue-50 rounded-lg transition-colors duration-200"
                                                        >
                                                            <span>
                                                                {expandedCharacteristics 
                                                                    ? 'Ver menos información' 
                                                                    : `Ver más información (${characteristics.length - 1} más)`}
                                                            </span>
                                                            <svg 
                                                                className={`w-4 h-4 transition-transform duration-200 ${expandedCharacteristics ? 'rotate-180' : ''}`} 
                                                                fill="none" 
                                                                stroke="currentColor" 
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Selector de tienda para retiro en tienda */}
                    {selectedOption === "store_pickup" && showStoreSelector && (
                        <div className="space-y-4 mt-6">
                            <StorePickupSelector 
                                ubigeoCode={formData.ubigeo}
                                onStoreSelect={handleStoreSelect}
                                selectedStore={selectedStore}
                                className="border border-gray-200 rounded-xl p-4"
                            />
                            {errors.store && (
                                <div className="text-red-500 text-sm mt-2 flex items-center gap-2">
                                    <XCircle className="h-4 w-4" />
                                    {errors.store}
                                </div>
                            )}
                        </div>
                    )}

                    {/* 4. Sección de Selección de Pasarela / Método de Pago */}
                    <div className="space-y-4 pt-6 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-neutral-800 flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-primary" />
                                    Método de pago
                                </h3>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                    Elige la pasarela con la que deseas procesar tu compra de forma 100% segura.
                                </p>
                            </div>
                            <div className="hidden sm:flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Encriptación SSL 256-bit</span>
                            </div>
                        </div>

                        {isUsd && (
                            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-blue-900 shadow-sm">
                                <InfoIcon className="w-5 h-5 text-blue-600 shrink-0" />
                                <div>
                                    <span className="font-semibold block">Pago en Dólares Americanos (USD)</span>
                                    <span className="text-xs text-blue-700">Tu compra se procesará de forma segura a través de <strong>Izipay</strong>, la pasarela autorizada para transacciones internacionales y en USD.</span>
                                </div>
                            </div>
                        )}

                        {isAnyPaymentAvailable ? (
                            <div className="grid grid-cols-1 gap-3">
                                {/* Tarjeta Izipay */}
                                {isIzipayAvailable && (
                                    <div
                                        onClick={() => setSelectedPaymentMethod('izipay')}
                                        className={`relative p-4 border-2 rounded-2xl cursor-pointer transition-all duration-200 ${
                                            selectedPaymentMethod === 'izipay'
                                                ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary'
                                                : 'border-gray-200 hover:border-gray-300 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5">
                                                <input
                                                    type="radio"
                                                    name="mainPaymentMethod"
                                                    value="izipay"
                                                    checked={selectedPaymentMethod === 'izipay'}
                                                    onChange={() => setSelectedPaymentMethod('izipay')}
                                                    className="mt-1 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                                                />
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-base font-semibold text-neutral-900">
                                                            {izipayDisplayName}
                                                        </span>
                                                        <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                            Pop-up Oficial
                                                        </span>
                                                        {izipayCommission > 0 && (
                                                            <span className="bg-yellow-100 text-yellow-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                                                +{izipayCommission}% comisión
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-neutral-600 mt-1">
                                                        {izipayMethods.allowPlin
                                                            ? "Paga de forma rápida y segura en ventana emergente sin salir de la tienda con Tarjetas de Crédito / Débito y Billeteras Digitales."
                                                            : "Paga de forma rápida y segura en ventana emergente sin salir de la tienda con Tarjetas de Crédito / Débito."}
                                                    </p>
                                                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Visa</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Mastercard</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Amex</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Diners</span>
                                                        {izipayMethods.allowYape && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-50 text-[11px] font-bold text-purple-700 border border-purple-200 shadow-2xs">Yape</span>
                                                        )}
                                                        {izipayMethods.allowPlin && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-cyan-50 text-[11px] font-bold text-cyan-700 border border-cyan-200 shadow-2xs">Plin</span>
                                                        )}
                                                        {izipayMethods.allowQr && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-[11px] font-bold text-emerald-700 border border-emerald-200 shadow-2xs">QR</span>
                                                        )}
                                                    </div>
                                                    {isUsd ? (
                                                        <p className="text-[11px] text-neutral-500 mt-2">
                                                            Pagos en dólares (USD) habilitados únicamente con tarjetas de crédito o débito.
                                                        </p>
                                                    ) : !izipayMethods.allowPlin ? (
                                                        <p className="text-[11px] text-neutral-500 mt-2">
                                                            Por superar S/ {IZIPAY_PLIN_MAX_PEN.toLocaleString('es-PE')}, solo está disponible el pago con tarjeta.
                                                        </p>
                                                    ) : !izipayMethods.allowYape ? (
                                                        <p className="text-[11px] text-neutral-500 mt-2">
                                                            Yape y QR disponibles hasta S/ {IZIPAY_YAPE_MAX_PEN.toLocaleString('es-PE')}. Puedes pagar con tarjeta o Plin (hasta S/ {IZIPAY_PLIN_MAX_PEN.toLocaleString('es-PE')}).
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'izipay' && (
                                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Tarjeta Culqi */}
                                {isCulqiAvailable && (
                                    <div
                                        onClick={() => setSelectedPaymentMethod('culqi')}
                                        className={`relative p-4 border-2 rounded-2xl cursor-pointer transition-all duration-200 ${
                                            selectedPaymentMethod === 'culqi'
                                                ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary'
                                                : 'border-gray-200 hover:border-gray-300 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5">
                                                <input
                                                    type="radio"
                                                    name="mainPaymentMethod"
                                                    value="culqi"
                                                    checked={selectedPaymentMethod === 'culqi'}
                                                    onChange={() => setSelectedPaymentMethod('culqi')}
                                                    className="mt-1 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                                                />
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-base font-semibold text-neutral-900">
                                                            {culqiDisplayName}
                                                        </span>
                                                        {culqiCommission > 0 && (
                                                            <span className="bg-yellow-100 text-yellow-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                                                +{culqiCommission}% comisión
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-neutral-600 mt-1">
                                                        Paga con tarjeta de débito/crédito, PagoEfectivo o banca por internet a través de la pasarela Culqi.
                                                    </p>
                                                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Tarjetas</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">Banca por Internet</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-50 text-[11px] font-bold text-purple-700 border border-purple-200 shadow-2xs">Yape</span>
                                                    </div>
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'culqi' && (
                                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Tarjeta Powerpay */}
                                {isPowerpayAvailable && (
                                    <div
                                        onClick={() => setSelectedPaymentMethod('powerpay')}
                                        className={`relative p-4 border-2 rounded-2xl cursor-pointer transition-all duration-200 ${
                                            selectedPaymentMethod === 'powerpay'
                                                ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary'
                                                : 'border-gray-200 hover:border-gray-300 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5">
                                                <input
                                                    type="radio"
                                                    name="mainPaymentMethod"
                                                    value="powerpay"
                                                    checked={selectedPaymentMethod === 'powerpay'}
                                                    onChange={() => setSelectedPaymentMethod('powerpay')}
                                                    className="mt-1 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                                                />
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-base font-semibold text-neutral-900">
                                                            {powerpayDisplayName}
                                                        </span>
                                                        <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                            BBVA
                                                        </span>
                                                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                                            Cuotas sin intereses
                                                        </span>
                                                        {powerpayCommission > 0 && (
                                                            <span className="bg-yellow-100 text-yellow-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                                                +{powerpayCommission}% comisión
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-neutral-600 mt-1">
                                                        Paga en hasta 3 cuotas al 0% de interés o cuotas flexibles con tarjeta de crédito sin afectar toda tu línea.
                                                    </p>
                                                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">0% Interés</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-neutral-700 border border-neutral-300 shadow-2xs">3, 6 y 12 Cuotas</span>
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-50 text-[11px] font-bold text-purple-700 border border-purple-200 shadow-2xs">Powerpay</span>
                                                    </div>
                                                </div>
                                            </div>
                                            {selectedPaymentMethod === 'powerpay' && (
                                                <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start gap-3">
                                <InfoIcon className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-yellow-800">
                                        No hay pasarelas de pago configuradas
                                    </p>
                                    <p className="text-xs text-yellow-700 mt-0.5">
                                        El procesamiento de pagos en línea está deshabilitado temporalmente. Por favor active y configure Izipay, Culqi o Powerpay desde el panel de administración.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {!noContinue && (
                        <div className="flex flex-col md:flex-row justify-end gap-3 md:gap-4 mt-6">
                            <ButtonSecondary type="button" onClick={() => window.history.back()} className="w-full md:w-auto">
                                Regresar
                            </ButtonSecondary>
                            <ButtonPrimary type="submit" loading={loading} className="w-full md:w-auto">
                                Continuar
                            </ButtonPrimary>
                        </div>
                    )}
                </form>
            </div>

            {/* Resumen de compra */}
            <div className="bg-[#F7F9FB] rounded-xl shadow-lg p-6 col-span-2 h-max">
                <h3 className="text-2xl font-bold pb-6">Resumen</h3>

                {/* 1. Lista de productos */}
                <div className="space-y-4 border-b-2 pb-6">
                    {cart.map((item) => {
                        const resolved = resolveItemPrices(item, activeCurrency);
                        const regularItemPrice = parseFloat(resolved.price || resolved.finalPrice || 0);
                        const finalItemPrice = parseFloat(resolved.finalPrice ?? resolved.price ?? 0);
                        const hasDiscount = regularItemPrice > finalItemPrice;
                        const qty = item.quantity || 1;

                        return (
                            <div key={item.id} className="flex items-center gap-4">
                                <img
                                    src={item.type === 'combo' ? `/storage/images/combo/${item.image}` : `/storage/images/item/${item.image}`}
                                    alt={item.name}
                                    className="w-16 h-16 object-cover rounded-lg"
                                    onError={(e) =>
                                        (e.target.src =
                                            "/api/cover/thumbnail/null")
                                    }
                                />
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm truncate">{item.name}</h4>
                                    <p className="text-sm customtext-neutral-dark">Cantidad: {qty}</p>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold customtext-neutral-dark">
                                            {CurrencySymbol()}{Number2Currency(roundToTwoDecimals(finalItemPrice * qty))}
                                        </span>
                                        {hasDiscount && (
                                            <span className="text-xs text-gray-400 line-through">
                                                {CurrencySymbol()}{Number2Currency(roundToTwoDecimals(regularItemPrice * qty))}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="space-y-4 mt-6">
                    {/* 2. Cupón de descuento (input) y descuentos automáticos aplicados */}
                    <div className="space-y-4 border-b pb-6">
                        <div className="space-y-3">
                            <label className="block text-sm font-medium customtext-neutral-dark">
                                ¿Tienes un cupón de descuento?
                            </label>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 relative">
                                    <input
                                        type="text"
                                        placeholder="Ingresa tu código de cupón"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        className={`w-full px-4 py-3 border customtext-neutral-dark  border-gray-100 rounded-xl focus:ring-0 focus:outline-0   transition-all duration-300 ${
                                            couponError
                                                ? 'border-red-300 bg-red-50 text-red-900 focus:border-red-500 focus:ring-red-200'
                                                : appliedCoupon
                                                ? 'border-gray-200 bg-white customtext-neutral-dark focus:ring-blue-200'
                                                : ' bg-white border-neutral-light focus:ring-0 focus:outline-0'
                                        } `}
                                        disabled={!!appliedCoupon || couponLoading}
                                    />
                                    {couponLoading && (
                                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                        </div>
                                    )}
                                </div>
                                {!appliedCoupon ? (
                                    <button
                                        type="button"
                                        onClick={validateCoupon}
                                        disabled={couponLoading || !couponCode.trim()}
                                        className="px-6 py-3 bg-primary text-white text-sm font-medium rounded-xl hover:opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 whitespace-nowrap"
                                    >
                                        {couponLoading ? "Validando..." : "Aplicar"}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={removeCoupon}
                                        className="px-4 py-3 bg-gray-200 customtext-neutral-dark text-sm rounded-xl hover:bg-gray-300 transition-colors duration-200"
                                        title="Remover cupón"
                                    >
                                        <XCircle className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            
                            {couponError && (
                                <div className="flex items-center gap-2 text-red-600 text-sm">
                                    <XCircle className="h-4 w-4 flex-shrink-0" />
                                    <span>{couponError}</span>
                                </div>
                            )}
                            
                            {appliedCoupon && (
                                <div className="bg-gray-50 border-2  rounded-xl p-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3 w-8/12">
                                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div>
                                                <p className="customtext-primary font-semibold text-sm">
                                                    Descto. {appliedCoupon.type === 'percentage' 
                                                        ? `${appliedCoupon.value}%` 
                                                        : `${CurrencySymbol()}${Number2Currency(appliedCoupon.value)}`}
                                                </p>
                                                <p className="customtext-primary text-xs mt-1">
                                                    {appliedCoupon.code}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right w-4/12">
                                            <span className="customtext-primary font-bold text-base">
                                                -{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(couponDiscount))}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Descuentos automáticos aplicados */}
                        {automaticDiscounts && automaticDiscounts.length > 0 && (
                            <div className="space-y-3 pt-3">
                                <div className="text-sm font-medium customtext-neutral-dark mb-2">
                                    🎉 Descuentos automáticos aplicados:
                                </div>
                                {automaticDiscounts.map((discount, index) => (
                                    <div key={index} className="border-2 rounded-xl p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3 w-8/12">
                                                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="customtext-neutral-dark font-semibold text-sm">
                                                        {discount.name}
                                                    </p>
                                                    {discount.description && (
                                                        <p className="customtext-neutral-dark text-xs mt-1">
                                                            {discount.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right w-4/12">
                                                <span className="customtext-neutral-dark font-bold text-base">
                                                    -{CurrencySymbol()}{Number2Currency(discount.amount)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* 3. Subtotal */}
                    <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span className="font-semibold">{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(subTotal))}</span>
                    </div>

                    {/* 4. Descuentos totales */}
                    <div className="flex justify-between">
                        <span>Descuentos totales:</span>
                        <span className="font-semibold">
                            {totalDiscounts > 0 ? `-${CurrencySymbol()}${Number2Currency(roundToTwoDecimals(totalDiscounts))}` : `${CurrencySymbol()}0.00`}
                        </span>
                    </div>

                    {/* 5. Envío */}
                    <div className="flex justify-between">
                        <span>Envío:</span>
                        <span className="font-semibold">
                            {selectedOption === "free" || selectedOption === "store_pickup" || envio === 0 ? (
                                <span className="customtext-neutral-dark">Gratis</span>
                            ) : (
                                `${CurrencySymbol()} ${Number2Currency(roundToTwoDecimals(envio))}`
                            )}
                        </span>
                    </div>
                    {
                        Number(generals?.find(x => x.correlative === 'importation_seguro')?.description) > 0 &&
                        <div className="flex justify-between">
                            <span>Seguro ({Number(generals?.find(x => x.correlative === 'importation_seguro')?.description || 0).toFixed(2)}%):</span>
                            <span>{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(seguroImportacionTotal))}</span>
                        </div>
                    }
                    {
                        Number(generals?.find(x => x.correlative === 'importation_derecho_arancelario')?.description) > 0 &&
                        <div className="flex justify-between">
                            <span>
                                Derecho arancelario
                                {
                                    generals?.find(x => x.correlative === 'importation_derecho_arancelario_descripcion')?.description &&
                                    <Tippy content={<p className="whitespace-pre-line">{generals?.find(x => x.correlative === 'importation_derecho_arancelario_descripcion')?.description}</p>} allowHTML>
                                        <i className="mdi mdi-information ms-1"></i>
                                    </Tippy>
                                }
                            </span>
                            <span>{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(derechoArancelarioTotal))}</span>
                        </div>
                    }

                    {/* 6. IGV (18%) */}
                    {(() => {
                        const rawIgv = generals?.find(x => x.correlative === 'igv_checkout')?.description ?? Global?.IGV_CHECKOUT;
                        const igvRate = (rawIgv !== undefined && rawIgv !== null && rawIgv !== '') ? Number(rawIgv) : (Global?.IGV_RATE !== undefined ? Global.IGV_RATE : 18);
                        const igvTypeDesc = generals?.find(x => x.correlative === 'igv_type')?.description ?? Global?.IGV_TYPE;
                        const isAdded = igvTypeDesc === 'added';
                        if (igvRate <= 0) return null;
                        return (
                            <div className="flex justify-between">
                                <span>IGV ({igvRate}%{isAdded ? '' : ' incluido'}):</span>
                                <span className="font-semibold">{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(igv))}</span>
                            </div>
                        );
                    })()}

                    {activeCommissionPct > 0 && (
                        <div className="flex justify-between text-yellow-600 pb-2">
                            <span>Comisión ({activeCommissionPct}%)</span>
                            <span className="font-semibold">
                                +{CurrencySymbol()}{Number2Currency(calculatedCommission)}
                            </span>
                        </div>
                    )}

                    {/* 7. Total */}
                    <div className="pt-4 border-t-2">
                        <div className="flex justify-between font-bold text-lg">
                            <span>Total:</span>
                            <span className="text-xl customtext-primary">{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(finalTotalWithCommission))}</span>
                        </div>
                    </div>

                    {!isAnyPaymentAvailable && (
                        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center">
                                <InfoIcon className="h-5 w-5 text-yellow-600 mr-2" />
                                <span className="text-sm text-yellow-800">
                                    El procesamiento de pagos en línea está temporalmente deshabilitado
                                </span>
                            </div>
                        </div>
                    )}

                    <ButtonPrimary 
                        onClick={handlePayment} 
                        disabled={paymentLoading || !isAnyPaymentAvailable}
                        loading={paymentLoading}
                        className={`w-full mt-6 ${data?.class_button || 'text-white'} ${!isAnyPaymentAvailable ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {paymentLoading ? "Procesando..." : (!isAnyPaymentAvailable) ? "Pago no disponible" : `Pagar con ${selectedPaymentMethod === 'powerpay' ? 'Powerpay' : (selectedPaymentMethod === 'izipay' ? 'Izipay' : 'Culqi')} ${CurrencySymbol()}${Number2Currency(roundToTwoDecimals(finalTotalWithCommission))}`}
                    </ButtonPrimary>

                    <ButtonSecondary 
                        onClick={noContinue} 
                        className="w-full mt-3"
                        disabled={paymentLoading}
                    >
                        Regresar al carrito
                    </ButtonSecondary>

                    <p className="text-xs md:text-sm customtext-neutral-dark">
                            Al realizar tu pedido, aceptas los <a href="#" onClick={() => openModal(1)} className="customtext-primary font-bold">Términos y Condiciones</a>, y que nosotros usaremos sus datos personales de acuerdo con nuestra <a href="#" onClick={() => openModal(0)} className="customtext-primary font-bold">Política de Privacidad</a>.
                        </p>
                </div>
            </div>
        </div>
        {paymentLoading && (
            <div className="fixed inset-0 bg-black/45 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center transition-all duration-300">
                <div className="bg-white border border-gray-100 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl flex flex-col items-center text-center space-y-4">
                    <div className="relative w-16 h-16">
                        <div className="absolute inset-0 rounded-full border-4 border-gray-100"></div>
                        <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                    </div>
                    <h3 className="text-neutral-900 font-bold text-lg">Procesando Pago</h3>
                    <p className="text-neutral-500 text-sm leading-relaxed">
                        Estamos conectando de forma segura. Por favor, no cierres esta ventana ni recargues la página.
                    </p>
                </div>
            </div>
        )}
        </>
    );
}