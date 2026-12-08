import React, { useState, useEffect } from 'react';
import Number2Currency, { CurrencySymbol } from "../../../../Utils/Number2Currency.jsx";
import { getActiveCurrency, resolveItemPrices } from "../../../../Utils/PriceHelper";
import ButtonPrimary from "./ButtonPrimary";
import ButtonSecondary from "./ButtonSecondary";
import CardItem from "./CardItem";
import DiscountRulesRest from "../../../../Actions/DiscountRulesRest";
import FreeItemsDisplay from "./FreeItemsDisplay";
import PromotionSuggestion from "./PromotionSuggestion";
import PromotionModal from "./PromotionModal";
import Tippy from "@tippyjs/react";

export default function CartStep({ 
    data,
    cart, 
    setCart, 
    onContinue, 
    subTotal, 
    envio, 
    igv, 
    fleteTotal,
    seguroImportacionTotal,
    derechoArancelarioTotal,
    totalFinal, 
    openModal,
    categorias,
    automaticDiscounts,
    setAutomaticDiscounts,
    automaticDiscountTotal,
    setAutomaticDiscountTotal,
    setCartDiscountDetails,
    totalWithoutDiscounts,
    generals
}) {
    const [appliedDiscounts, setAppliedDiscounts] = useState(automaticDiscounts || []);
    const [totalDiscount, setTotalDiscount] = useState(automaticDiscountTotal || 0);
    const [isLoadingDiscounts, setIsLoadingDiscounts] = useState(false);
    const [freeItems, setFreeItems] = useState([]);
    const [promotionSuggestions, setPromotionSuggestions] = useState([]);
    const [showPromotionModal, setShowPromotionModal] = useState(false);
    const [selectedPromotion, setSelectedPromotion] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [cartItemsMap, setCartItemsMap] = useState({});
    
    const isCartEmpty = cart.length === 0;

    const roundToTwoDecimals = (num) => {
        const number = typeof num === 'string' ? parseFloat(num) : num;
        return parseFloat((number || 0).toFixed(2));
    };

    const displayDiscounts = (automaticDiscounts && automaticDiscounts.length > 0)
        ? automaticDiscounts
        : appliedDiscounts;

    const effectiveDiscountTotal = (automaticDiscountTotal !== undefined && automaticDiscountTotal !== null && automaticDiscountTotal > 0)
        ? automaticDiscountTotal
        : (totalDiscount || 0);
    
    // Apply discount rules when cart changes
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

    useEffect(() => {
        const combosInCart = cart.filter(item => item.type === 'combo');
        
        if (cart.length > 0 && subTotal > 0) {
            applyDiscountRules();
        } else {
            // Reset discounts if cart is empty
            const emptyDiscounts = [];
            const zeroDiscount = 0;
            setAppliedDiscounts(emptyDiscounts);
            setTotalDiscount(zeroDiscount);
            setFreeItems([]);
            setPromotionSuggestions([]);
            if (setAutomaticDiscounts) setAutomaticDiscounts(emptyDiscounts);
            if (setAutomaticDiscountTotal) setAutomaticDiscountTotal(zeroDiscount);
        }
    }, [cart, subTotal, activeCurrency]);

    const applyDiscountRules = async () => {
        setIsLoadingDiscounts(true);
        try {
            // Debug: Log información detallada del carrito antes de enviar
            const totalQuantity = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
            const combosInCart = cart.filter(item => item.type === 'combo');
            
            // El descuento se calcula sobre el subtotal de productos, NUNCA incluyendo el costo de envío
            const regularTotal = cart.reduce((sum, item) => {
                const prices = resolveItemPrices(item, activeCurrency);
                return sum + (prices.price * (item.quantity || 1));
            }, 0);
            const result = await DiscountRulesRest.applyToCart(cart, regularTotal || subTotal, null, activeCurrency);
            
            if (result.success && result.data) {
                const discounts = DiscountRulesRest.formatDiscounts(result.data.applied_discounts);
                const discountAmount = result.data.total_discount || 0;
                const freeItemsData = DiscountRulesRest.getFreeItems(result.data.applied_discounts);
                
                // Mapear cada item con sus descuentos correspondientes
                const map = {};
                (result.data.cart_items || []).forEach(ci => {
                    const id = String(ci.item_id || ci.id);
                    map[id] = ci;
                });
                setCartItemsMap(map);

                // Extract promotion suggestions from applied discounts
                const suggestions = [];
                result.data.applied_discounts.forEach(discount => {
                    if (discount.suggested_items && Array.isArray(discount.suggested_items)) {
                        suggestions.push(...discount.suggested_items);
                    }
                });
                
                setAppliedDiscounts(discounts);
                setTotalDiscount(discountAmount);
                setFreeItems(freeItemsData);
                setPromotionSuggestions(suggestions);
                
                // Update parent component state
                if (setAutomaticDiscounts) setAutomaticDiscounts(discounts);
                if (setAutomaticDiscountTotal) setAutomaticDiscountTotal(discountAmount);
                if (setCartDiscountDetails) setCartDiscountDetails(result.data);
                
            } else {
                setCartItemsMap({});
                // No discounts applied or error
                const emptyDiscounts = [];
                const zeroDiscount = 0;
                setAppliedDiscounts(emptyDiscounts);
                setTotalDiscount(zeroDiscount);
                setFreeItems([]);
                setPromotionSuggestions([]);
                if (setAutomaticDiscounts) setAutomaticDiscounts(emptyDiscounts);
                if (setAutomaticDiscountTotal) setAutomaticDiscountTotal(zeroDiscount);
                if (setCartDiscountDetails) setCartDiscountDetails(null);
            }
        } catch (error) {
            console.error('Error applying discount rules:', error);
            setCartItemsMap({});
            const emptyDiscounts = [];
            const zeroDiscount = 0;
            setAppliedDiscounts(emptyDiscounts);
            setTotalDiscount(zeroDiscount);
            setFreeItems([]);
            setPromotionSuggestions([]);
            if (setAutomaticDiscounts) setAutomaticDiscounts(emptyDiscounts);
            if (setAutomaticDiscountTotal) setAutomaticDiscountTotal(zeroDiscount);
        } finally {
            setIsLoadingDiscounts(false);
        }
    };

    // Check if a product has available promotions
    const hasPromotionAvailable = (productId) => {
        return promotionSuggestions.some(suggestion => 
            suggestion.item_id === productId || 
            suggestion.triggering_item_id === productId
        );
    };

    // Get promotion for a specific product
    const getPromotionForProduct = (productId) => {
        return promotionSuggestions.find(suggestion => 
            suggestion.item_id === productId || 
            suggestion.triggering_item_id === productId
        );
    };

    // Handle promotion click
    const handlePromotionClick = (product) => {
        const promotion = getPromotionForProduct(product.id);
        if (promotion) {
            setSelectedPromotion(promotion);
            setSelectedProduct(product);
            setShowPromotionModal(true);
        }
    };

    // Handle adding promotional item from modal
    const handleAddPromotionalItem = async (suggestion) => {
        try {
         
            
            // Buscar el item existente en el carrito y agregar la cantidad sugerida
            setCart(old => {
                const existingItemIndex = old.findIndex(item => 
                    (item.item_id || item.id) === suggestion.item_id
                );
                
                
                if (existingItemIndex !== -1) {
                    // Actualizar cantidad existente
                    const updatedCart = [...old];
                    const quantityToAdd = suggestion.quantity || suggestion.suggested_quantity || 1;
                    updatedCart[existingItemIndex].quantity += quantityToAdd;
                    return updatedCart;
                } else {
                    // Si no existe, crear un nuevo producto (caso menos común)
                    const newProduct = {
                        id: suggestion.item_id,
                        name: suggestion.item_name,
                        quantity: suggestion.quantity || suggestion.suggested_quantity || 1,
                        price: suggestion.value || 0,
                        final_price: suggestion.value || 0,
                        image: suggestion.item_image || 'default.jpg',
                        brand: { name: suggestion.item_brand || 'N/A' },
                        sku: suggestion.item_sku || 'PROMO',
                        stock: 999
                    };
                    return [...old, newProduct];
                }
            });

            // Reapply discounts after adding the item
            setTimeout(() => {
                applyDiscountRules();
            }, 100);
            
        } catch (error) {
            console.error('Error adding promotional item:', error);
        }
    };

    return (
        <div className="grid lg:grid-cols-5 gap-4 md:gap-8">
            {/* Product List */}
            <div className="lg:col-span-3 space-y-4 md:space-y-6">
                {/* Promotion Suggestions {promotionSuggestions.length > 0 && (
                    <div className="space-y-4">
                        {promotionSuggestions.map((suggestion, index) => (
                            <PromotionSuggestion
                                key={`suggestion-${suggestion.item_id}-${index}`}
                                suggestion={suggestion}
                                cart={cart}
                                setCart={setCart}
                                onAddToCart={applyDiscountRules}
                            />
                        ))}
                    </div>
                )}*/}
                
                
                {isCartEmpty ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                        <svg className="w-24 h-24 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                        <h3 className="text-xl font-semibold text-gray-600 mb-2">Tu carrito está vacío</h3>
                        <p className="text-gray-500">¡Explora nuestros productos y encuentra algo especial!</p>
                    </div>
                ) : (
                    cart.map((item, index) => (
                        <CardItem 
                            key={index} 
                            {...item} 
                            discountData={cartItemsMap[String(item.item_id || item.id)]}
                            setCart={setCart}
                            categorias={categorias}
                            hasPromotion={hasPromotionAvailable(item.id)}
                            onPromotionClick={handlePromotionClick}
                        />
                    ))
                )}
            </div>

            {/* Checkout Summary */}
            <div className="lg:col-span-2 bg-[#F7F9FB] rounded-xl shadow-lg p-4 md:p-6 h-max mt-4 md:mt-0">
                <h3 className="text-xl md:text-2xl font-bold pb-4 md:pb-6">Resumen</h3>
                <div className="space-y-4">
                    {/* Descuentos automáticos aplicados */}
                    {isLoadingDiscounts && (
                        <div className="flex justify-between items-center py-2">
                            <span className="customtext-neutral-dark text-sm">Verificando descuentos...</span>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                        </div>
                    )}

                    {!isLoadingDiscounts && displayDiscounts && displayDiscounts.length > 0 && (
                        <div className="space-y-4 border-b pb-6">
                            <div className="space-y-3">
                                <div className="text-sm font-medium customtext-neutral-dark mb-2">
                                    🎉 Descuentos automáticos aplicados:
                                </div>
                                {displayDiscounts.map((discount, index) => (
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
                        </div>
                    )}

                    {/* Subtotal */}
                    <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span className="font-semibold">{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(subTotal))}</span>
                    </div>

                    {/* Descuentos totales */}
                    <div className="flex justify-between">
                        <span>Descuentos totales:</span>
                        <span className="font-semibold">
                            {effectiveDiscountTotal > 0 ? `-${CurrencySymbol()}${Number2Currency(roundToTwoDecimals(effectiveDiscountTotal))}` : `${CurrencySymbol()}0.00`}
                        </span>
                    </div>

                    {/* Envío */}
                    <div className="flex justify-between">
                        <span>Envío:</span>
                        <span className="font-semibold">
                            {envio === 0 ? (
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

                    {/* IGV */}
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

                    {/* Total */}
                    <div className="pt-4 border-t-2">
                        <div className="flex justify-between font-bold text-lg md:text-[20px] items-center">
                            <span>Total:</span>
                            <span className="text-xl customtext-primary">{CurrencySymbol()}{Number2Currency(roundToTwoDecimals(totalFinal))}</span>
                        </div>
                    </div>

                    <div className="space-y-2 pt-3 md:pt-4">
                        <ButtonPrimary 
                            onClick={onContinue} 
                            disabled={isCartEmpty}
                            className={`w-full ${data?.class_button || 'text-white'}`}
                        >
                            {isCartEmpty ? 'Carrito Vacío' : 'Continuar Compra'}
                        </ButtonPrimary>
                        <ButtonSecondary href="/" className="w-full">
                            {isCartEmpty ? 'Ir a Comprar' : 'Cancelar'}
                        </ButtonSecondary>
                    </div>
                    <div>
                        <p className="text-xs md:text-sm customtext-neutral-dark">
                            Al realizar tu pedido, aceptas los <a href="#" onClick={() => openModal(1)} className="customtext-primary font-bold">Términos y Condiciones</a>, y que nosotros usaremos sus datos personales de acuerdo con nuestra <a href="#" onClick={() => openModal(0)} className="customtext-primary font-bold">Política de Privacidad</a>.
                        </p>
                    </div>
                </div>
            </div>

            {/* Promotion Modal */}
            <PromotionModal 
                isOpen={showPromotionModal}
                onClose={() => setShowPromotionModal(false)}
                suggestion={selectedPromotion}
                onAddToCart={handleAddPromotionalItem}
                productName={selectedProduct?.name || ''}
            />
        </div>
    );
}