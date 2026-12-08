import Number2Currency, { CurrencySymbol } from "../../../../Utils/Number2Currency";
import { getActiveCurrency, resolveItemPrices } from "../../../../Utils/PriceHelper";
import ButtonPrimary from "./ButtonPrimary";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Global from "../../../../Utils/Global";
import { Check, ShoppingBag, Printer, Tag, ShieldCheck } from "lucide-react";

export default function ConfirmationStep({ 
    cart, 
    code, 
    delivery, 
    envio,
    subTotal,
    igv,
    fleteTotal = 0,
    seguroImportacionTotal = 0,
    derechoArancelarioTotal = 0,
    totalFinal,
    couponDiscount = 0, 
    couponCode = null, 
    conversionScripts = null, 
    automaticDiscounts = [], 
    automaticDiscountTotal = 0,
    generals
}) {
    const [orderData, setOrderData] = useState(null);
    const [loadingOrder, setLoadingOrder] = useState(false);

    // Obtener código de pedido limpio
    const cleanCode = typeof code === 'string' && code.trim() !== '' 
        ? code 
        : (code?.code || (Array.isArray(code) && code[0] ? code[0] : (new URLSearchParams(window.location.search).get("code") || '')));

    // Cargar detalle del pedido de la BD si tenemos código de orden
    useEffect(() => {
        if (cleanCode) {
            setLoadingOrder(true);
            fetch(`/api/sales/by-code/${cleanCode}`)
                .then(res => res.json())
                .then(data => {
                    const saleObj = data?.data || data?.sale || (data?.id ? data : null);
                    if (saleObj) {
                        setOrderData(saleObj);
                    }
                })
                .catch(err => {
                    console.error("Error al obtener detalle del pedido:", err);
                })
                .finally(() => {
                    setLoadingOrder(false);
                });
        }
    }, [cleanCode]);

    // Ejecutar scripts de conversión cuando el componente se monta
    useEffect(() => {
        if (conversionScripts) {
            try {
                if (conversionScripts.head) {
                    const headScript = document.createElement('script');
                    headScript.innerHTML = conversionScripts.head;
                    document.head.appendChild(headScript);
                }
                if (conversionScripts.body) {
                    const bodyScript = document.createElement('script');
                    bodyScript.innerHTML = conversionScripts.body;
                    document.body.appendChild(bodyScript);
                }
            } catch (error) {
                console.error('Error executing conversion scripts:', error);
            }
        }
    }, [conversionScripts]);

    // Obtener la lista de productos de orderData (DB) o del carrito/props
    const getItems = () => {
        if (orderData && Array.isArray(orderData.details) && orderData.details.length > 0) {
            return orderData.details;
        }
        if (Array.isArray(cart) && cart.length > 0) return cart;
        if (Array.isArray(cart?.details) && cart.details.length > 0) return cart.details;
        if (Array.isArray(cart?.items) && cart.items.length > 0) return cart.items;
        if (Array.isArray(cart?.sale_details) && cart.sale_details.length > 0) return cart.sale_details;
        return [];
    };

    const itemsList = getItems();

    const orderCurrency = String(orderData?.currency || getActiveCurrency()).toLowerCase();

    // Helpers seguros de precios por producto
    const getItemRegularPrice = (item) => {
        if (item?.sale_id) {
            return parseFloat(item.price || item.final_price || 0);
        }
        const resolved = resolveItemPrices(item, orderCurrency);
        return parseFloat(resolved.price || resolved.finalPrice || 0);
    };

    const getItemFinalPrice = (item) => {
        if (item?.sale_id) {
            return parseFloat(item.final_price || item.price || 0);
        }
        const resolved = resolveItemPrices(item, orderCurrency);
        return parseFloat(resolved.finalPrice ?? resolved.price ?? 0);
    };

    // Cupones
    const effectiveCouponCode = orderData?.coupon_code || couponCode || null;
    const effectiveCouponDiscount = parseFloat(orderData?.coupon_discount ?? couponDiscount ?? 0);

    // Descuentos automáticos / Reglas aplicadas
    const rawPromotions = orderData?.applied_promotions;
    let orderPromotions = [];
    if (Array.isArray(rawPromotions)) {
        orderPromotions = rawPromotions;
    } else if (typeof rawPromotions === 'string') {
        try {
            orderPromotions = JSON.parse(rawPromotions);
        } catch (e) {
            orderPromotions = [];
        }
    }

    const effectiveAutomaticDiscounts = (orderPromotions && orderPromotions.length > 0)
        ? orderPromotions
        : (Array.isArray(automaticDiscounts) ? automaticDiscounts : []);

    const effectiveAutomaticDiscountTotal = parseFloat(
        orderData?.promotion_discount ?? automaticDiscountTotal ?? 0
    );

    const totalDiscounts = effectiveCouponDiscount + effectiveAutomaticDiscountTotal;

    // Subtotal de los productos
    const calculatedItemsSubtotal = itemsList.reduce((acc, item) => {
        const p = getItemFinalPrice(item);
        const q = parseFloat(item.quantity) || 1;
        return acc + (p * q);
    }, 0);

    const effectiveSubTotal = (subTotal && parseFloat(subTotal) > 0)
        ? parseFloat(subTotal)
        : (orderData?.amount && parseFloat(orderData.amount) > 0 && !orderData?.total_amount
            ? parseFloat(orderData.amount)
            : calculatedItemsSubtotal);

    // Envío
    const rawDelivery = orderData?.delivery !== undefined && orderData?.delivery !== null
        ? orderData.delivery
        : (delivery !== undefined && !Array.isArray(delivery) && delivery !== null
            ? delivery
            : (envio || 0));
    const effectiveDelivery = parseFloat(rawDelivery) || 0;

    // Costos de importación
    const costoxpeso = Number(generals?.find(x => x.correlative === 'importation_flete')?.description) || 0;
    const pesoTotal = itemsList.reduce((acc, item) => {
        const weight = parseFloat(item.weight) || 0;
        const qty = parseFloat(item.quantity) || 1;
        return acc + weight * qty;
    }, 0);
    const calcFlete = costoxpeso > 0 ? pesoTotal * costoxpeso : 0;
    const effectiveFlete = parseFloat(orderData?.flete_total ?? (fleteTotal > 0 ? fleteTotal : calcFlete));

    const seguroImportacionPct = (Number(generals?.find(x => x.correlative === 'importation_seguro')?.description) || 0) / 100;
    const calcSeguro = effectiveSubTotal * seguroImportacionPct;
    const effectiveSeguro = parseFloat(orderData?.seguro_importacion_total ?? (seguroImportacionTotal > 0 ? seguroImportacionTotal : calcSeguro));

    const CIF = effectiveSubTotal + effectiveFlete + effectiveSeguro;
    const derechoArancelarioPct = (Number(generals?.find(x => x.correlative === 'importation_derecho_arancelario')?.description) || 0) / 100;
    const calcArancel = CIF * derechoArancelarioPct;
    const effectiveArancel = parseFloat(orderData?.derecho_arancelario_total ?? (derechoArancelarioTotal > 0 ? derechoArancelarioTotal : calcArancel));

    // Configuración dinámica de IGV
    const igvCheckoutDesc = generals?.find(x => x.correlative === 'igv_checkout')?.description ?? Global?.IGV_CHECKOUT;
    const igvTypeDesc = generals?.find(x => x.correlative === 'igv_type')?.description ?? Global?.IGV_TYPE;
    const igvRate = (igvCheckoutDesc !== undefined && igvCheckoutDesc !== null && igvCheckoutDesc !== '')
        ? parseFloat(igvCheckoutDesc)
        : (Global?.IGV_RATE !== undefined ? Global.IGV_RATE : 18);
    const igvType = igvTypeDesc === 'added' ? 'added' : 'included';
    const isAdded = igvType === 'added';

    let calculatedIgv = 0;
    if (orderData?.igv_amount !== undefined && orderData?.igv_amount !== null && parseFloat(orderData.igv_amount) > 0) {
        calculatedIgv = parseFloat(orderData.igv_amount);
    } else if (igv !== undefined && igv !== null && parseFloat(igv) > 0) {
        calculatedIgv = parseFloat(igv);
    } else if (igvRate > 0) {
        const baseAfterDiscounts = Math.max(0, effectiveSubTotal - totalDiscounts);
        const taxableBase = baseAfterDiscounts + effectiveDelivery + effectiveSeguro + effectiveArancel;
        if (isAdded) {
            calculatedIgv = parseFloat((taxableBase * (igvRate / 100)).toFixed(2));
        } else {
            const netBase = parseFloat((taxableBase / (1 + (igvRate / 100))).toFixed(2));
            calculatedIgv = parseFloat((taxableBase - netBase).toFixed(2));
        }
    }

    // Total Final
    let effectiveTotalFinal = 0;
    if (orderData?.total_amount && parseFloat(orderData.total_amount) > 0) {
        effectiveTotalFinal = parseFloat(orderData.total_amount);
    } else if (orderData?.amount && parseFloat(orderData.amount) > 0) {
        effectiveTotalFinal = parseFloat(orderData.amount);
    } else if (totalFinal && parseFloat(totalFinal) > 0) {
        effectiveTotalFinal = parseFloat(totalFinal);
    } else {
        const addedIgv = isAdded ? calculatedIgv : 0;
        effectiveTotalFinal = Math.max(0, 
            effectiveSubTotal 
            - totalDiscounts 
            + addedIgv 
            + effectiveDelivery 
            + effectiveSeguro 
            + effectiveArancel
        );
    }

    // Nombre amigable de la pasarela de pago
    const paymentMethod = orderData?.payment_method;
    const paymentMethodName = paymentMethod === 'izipay'
        ? (generals?.find(x => x.correlative === 'checkout_izipay_display_name')?.description || generals?.find(x => x.correlative === 'checkout_izipay_name')?.description || 'Izipay')
        : (paymentMethod === 'powerpay'
            ? (generals?.find(x => x.correlative === 'checkout_powerpay_name')?.description || 'Powerpay (BBVA)')
            : (paymentMethod === 'culqi'
                ? (generals?.find(x => x.correlative === 'checkout_culqi_display_name')?.description || generals?.find(x => x.correlative === 'checkout_culqi_name')?.description || 'Culqi')
                : (paymentMethod === 'transfer' ? 'Transferencia Bancaria' : (paymentMethod || null))));

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-2xl px-4 sm:px-6 py-8"
        >
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                {/* Cabecera de Confirmación */}
                <div className="p-6 sm:p-8 text-center space-y-4 bg-gradient-to-b from-gray-50/50 to-white border-b border-gray-100">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.2 }}
                        className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center shadow-inner"
                    >
                        <Check className="w-8 h-8 stroke-[2.5]" />
                    </motion.div>

                    <div className="space-y-1.5">
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-800">
                            ¡Gracias por tu compra! 🎉
                        </h2>
                        <p className="text-neutral-500 text-sm sm:text-base">
                            Tu orden ha sido recibida y confirmada exitosamente.
                        </p>
                    </div>

                    {cleanCode && (
                        <div className="inline-flex items-center gap-2.5 py-2 px-5 bg-neutral-50 border border-neutral-200 rounded-xl shadow-sm">
                            <span className="text-neutral-500 text-xs sm:text-sm font-medium">Código de pedido:</span>
                            <span className="text-neutral-900 text-base sm:text-lg font-bold tracking-wide">#{cleanCode}</span>
                        </div>
                    )}
                </div>

                {/* Resumen de compra (Guiado por ShippingStep.jsx) */}
                <div className="p-5 sm:p-8 space-y-6 bg-[#F7F9FB]">
                    <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                        <div>
                            <h3 className="text-lg sm:text-xl font-bold text-neutral-900">Resumen de compra</h3>
                            <p className="text-xs text-neutral-500 mt-0.5">
                                Revisa los productos y el desglose de tu pedido
                            </p>
                        </div>
                        {itemsList.length > 0 && (
                            <span className="bg-neutral-200/70 text-neutral-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                                {itemsList.length} producto{itemsList.length !== 1 ? 's' : ''}
                            </span>
                        )}
                    </div>

                    {/* 1. Lista de productos comprados */}
                    {itemsList.length > 0 ? (
                        <div className="space-y-4 border-b-2 border-gray-200 pb-6 divide-y divide-gray-100">
                            {itemsList.map((item, index) => {
                                const regularItemPrice = getItemRegularPrice(item);
                                const finalItemPrice = getItemFinalPrice(item);
                                const hasDiscount = regularItemPrice > finalItemPrice;
                                const qty = parseFloat(item.quantity) || 1;

                                const imgSrc = item.image 
                                    ? (item.image.startsWith('http') || item.image.startsWith('/storage') 
                                        ? item.image 
                                        : (item.type === 'combo' ? `/storage/images/combo/${item.image}` : `/storage/images/item/${item.image}`))
                                    : '/api/cover/thumbnail/null';

                                return (
                                    <div key={item.id || index} className="pt-4 first:pt-0 flex items-start sm:items-center gap-4">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-xl border border-gray-200/80 p-1 flex-shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
                                            <img
                                                src={imgSrc}
                                                alt={item.name}
                                                className="w-full h-full object-cover rounded-lg"
                                                onError={(e) => { e.target.src = "/api/cover/thumbnail/null"; }}
                                                loading="lazy"
                                            />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-semibold text-sm sm:text-base text-neutral-900 line-clamp-2">
                                                {item.name}
                                            </h4>
                                            
                                            {/* Si es combo */}
                                            {item.type === 'combo' && (
                                                <div className="mt-1">
                                                    <span className="inline-block bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                        Combo
                                                    </span>
                                                    {Array.isArray(item.combo_items) && item.combo_items.length > 0 && (
                                                        <div className="mt-1 text-xs text-gray-500 space-y-0.5">
                                                            {item.combo_items.map((ci, idx) => (
                                                                <div key={idx}>• {ci.quantity || 1}x {ci.name}</div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-neutral-500">
                                                {item?.brand?.name && (
                                                    <span>Marca: <strong className="text-neutral-700">{item.brand.name}</strong></span>
                                                )}
                                                {item?.sku && (
                                                    <span>SKU: <strong className="text-neutral-700">{item.sku}</strong></span>
                                                )}
                                                <span>Cantidad: <strong className="text-neutral-700">{qty}</strong></span>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0 self-center">
                                            <div className="text-base sm:text-lg font-bold text-neutral-900">
                                                {CurrencySymbol(orderCurrency)}{Number2Currency(finalItemPrice * qty)}
                                            </div>
                                            {hasDiscount && (
                                                <div className="text-xs text-gray-400 line-through">
                                                    {CurrencySymbol(orderCurrency)}{Number2Currency(regularItemPrice * qty)}
                                                </div>
                                            )}
                                            {qty > 1 && (
                                                <div className="text-[11px] text-gray-400">
                                                    ({CurrencySymbol(orderCurrency)}{Number2Currency(finalItemPrice)} c/u)
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-6 text-center text-neutral-500 text-sm">
                            {loadingOrder ? "Cargando resumen de productos..." : "Detalle de productos completado"}
                        </div>
                    )}

                    {/* 2. Cupones y Descuentos aplicados */}
                    {(effectiveCouponDiscount > 0 || effectiveAutomaticDiscounts.length > 0) && (
                        <div className="space-y-3 border-b-2 border-gray-200 pb-6">
                            {/* Cupón aplicado */}
                            {effectiveCouponDiscount > 0 && (
                                <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-emerald-500 text-white rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
                                            <Tag className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <p className="text-emerald-900 font-bold text-sm">Cupón de descuento</p>
                                            <p className="text-emerald-700 text-xs font-medium">
                                                Código: <span className="font-mono uppercase font-bold">{effectiveCouponCode || 'APLICADO'}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-emerald-700 font-extrabold text-base sm:text-lg">
                                            -{CurrencySymbol(orderCurrency)}{Number2Currency(effectiveCouponDiscount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Descuentos automáticos / Reglas aplicadas */}
                            {effectiveAutomaticDiscounts.length > 0 && (
                                <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3 shadow-sm">
                                    <div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                                        <span>🎉</span> Descuentos automáticos aplicados:
                                    </div>
                                    <div className="space-y-2 divide-y divide-gray-50">
                                        {effectiveAutomaticDiscounts.map((discount, idx) => (
                                            <div key={idx} className="flex justify-between items-center text-xs sm:text-sm pt-2 first:pt-0">
                                                <div className="text-neutral-700">
                                                    <span className="font-semibold">{discount.name}</span>
                                                    {discount.description && (
                                                        <span className="text-xs text-neutral-500 block">{discount.description}</span>
                                                    )}
                                                </div>
                                                <span className="font-bold text-neutral-900 whitespace-nowrap">
                                                    -{CurrencySymbol(orderCurrency)}{Number2Currency(parseFloat(discount.amount) || 0)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* 3. Desglose Financiero (Subtotal, Envío, IGV, Totales) */}
                    <div className="space-y-3 text-sm md:text-base">
                        <div className="flex justify-between items-center py-1">
                            <span className="text-neutral-600">Subtotal:</span>
                            <span className="font-semibold text-neutral-900">
                                {CurrencySymbol(orderCurrency)}{Number2Currency(effectiveSubTotal)}
                            </span>
                        </div>

                        {totalDiscounts > 0 && (
                            <div className="flex justify-between items-center py-1 text-emerald-600 font-semibold">
                                <span>Descuentos totales:</span>
                                <span>-{CurrencySymbol(orderCurrency)}{Number2Currency(totalDiscounts)}</span>
                            </div>
                        )}

                        <div className="flex justify-between items-center py-1">
                            <span className="text-neutral-600">Envío:</span>
                            <span className="font-semibold">
                                {effectiveDelivery === 0 ? (
                                    <span className="text-emerald-600 font-semibold">Gratis</span>
                                ) : (
                                    `${CurrencySymbol(orderCurrency)} ${Number2Currency(effectiveDelivery)}`
                                )}
                            </span>
                        </div>

                        {effectiveSeguro > 0 && (
                            <div className="flex justify-between items-center py-1 text-neutral-600">
                                <span>Seguro de importación:</span>
                                <span className="font-semibold text-neutral-900">
                                    {CurrencySymbol(orderCurrency)}{Number2Currency(effectiveSeguro)}
                                </span>
                            </div>
                        )}

                        {effectiveArancel > 0 && (
                            <div className="flex justify-between items-center py-1 text-neutral-600">
                                <span>Derecho arancelario:</span>
                                <span className="font-semibold text-neutral-900">
                                    {CurrencySymbol(orderCurrency)}{Number2Currency(effectiveArancel)}
                                </span>
                            </div>
                        )}

                        {/* IGV */}
                        {igvRate > 0 && (
                            <div className="flex justify-between items-center py-1">
                                <span className="text-neutral-600">
                                    IGV ({igvRate}%{isAdded ? '' : ' incluido'}):
                                </span>
                                <span className="font-semibold text-neutral-900">
                                    {CurrencySymbol(orderCurrency)}{Number2Currency(calculatedIgv)}
                                </span>
                            </div>
                        )}

                        {/* Pasarela de pago */}
                        {paymentMethodName && (
                            <div className="flex justify-between items-center text-xs text-neutral-500 pt-2 border-t border-gray-200">
                                <span>Método de pago:</span>
                                <span className="font-semibold text-neutral-800 bg-white px-2.5 py-1 rounded-md border border-gray-200 flex items-center gap-1.5 shadow-sm">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                    {paymentMethodName}
                                </span>
                            </div>
                        )}

                        {/* 4. Total Final */}
                        <div className="pt-4 border-t-2 border-gray-300">
                            <div className="flex justify-between font-bold text-xl md:text-2xl items-center">
                                <span className="text-neutral-900">Total:</span>
                                <span className="customtext-primary text-2xl md:text-3xl">
                                    {CurrencySymbol(orderCurrency)}{Number2Currency(effectiveTotalFinal)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="pt-6 flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <ButtonPrimary 
                            href="/catalogo" 
                            className="w-full sm:w-auto px-8 py-3.5 text-white font-semibold flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all"
                        >
                            <ShoppingBag className="w-5 h-5" />
                            Seguir Comprando
                        </ButtonPrimary>

                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-gray-50 border border-gray-300 text-neutral-700 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
                        >
                            <Printer className="w-5 h-5 text-neutral-500" />
                            Imprimir Comprobante
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
