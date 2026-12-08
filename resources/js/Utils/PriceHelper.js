import General from './General';

/**
 * Obtiene la moneda actualmente seleccionada por el usuario o configurada en Generals
 * @returns {'pen' | 'usd'}
 */
export const getActiveCurrency = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem('app_currency');
        if (stored === 'usd' || stored === 'pen') {
            return stored;
        }
    }
    const generalCurrency = (General.get('currency') || 'pen').toLowerCase();
    return generalCurrency === 'usd' ? 'usd' : 'pen';
};

/**
 * Guarda la moneda seleccionada por el usuario y emite un evento global
 * @param {'pen' | 'usd'} currency 
 */
export const setActiveCurrency = (currency) => {
    const clean = String(currency).toLowerCase() === 'usd' ? 'usd' : 'pen';
    if (typeof window !== 'undefined') {
        if (window.localStorage) {
            window.localStorage.setItem('app_currency', clean);
        }
        window.dispatchEvent(new CustomEvent('currency-changed', {
            detail: { currency: clean }
        }));
    }
    return clean;
};

/**
 * Obtiene el tipo de cambio USD -> PEN (por defecto 3.75)
 * @param {Array} [generals] Lista opcional de generales
 * @returns {number}
 */
export const getExchangeRate = (generals = null) => {
    let rate = null;
    if (Array.isArray(generals)) {
        const found = generals.find(g => g.correlative === 'exchange_rate_usd_pen');
        if (found?.description) rate = parseFloat(found.description);
    }
    if (!rate || isNaN(rate) || rate <= 0) {
        const genRate = General.get('exchange_rate_usd_pen');
        if (genRate) rate = parseFloat(genRate);
    }
    return (rate && !isNaN(rate) && rate > 0) ? rate : 3.75;
};

/**
 * Obtiene el símbolo monetario de la moneda activa
 * @param {string} [currency] Moneda opcional ('pen' | 'usd')
 * @returns {'$' | 'S/'}
 */
export const getCurrencySymbol = (currency = null) => {
    const cur = String(currency || getActiveCurrency()).trim().toLowerCase();
    return cur === 'usd' ? '$' : 'S/';
};

/**
 * Resuelve los precios de un producto (Item) según la moneda activa y la jerarquía de prioridad:
 * - Si moneda == 'pen': toma price y final_price en Soles.
 * - Si moneda == 'usd':
 *   - Prioridad 1: Si tiene price_usd > 0, usa price_usd y final_price_usd.
 *   - Prioridad 2: Si no tiene precios en USD, divide price y final_price entre el tipo de cambio.
 * 
 * @param {Object} item Objeto del producto
 * @param {string} [currency] 'pen' | 'usd' (por defecto getActiveCurrency())
 * @param {number} [exchangeRate] Tipo de cambio opcional
 * @returns {{ price: number, finalPrice: number, discount: number, hasDiscount: boolean }}
 */
export const resolveItemPrices = (item, currency = null, exchangeRate = null) => {
    if (!item) {
        return { price: 0, finalPrice: 0, final_price: 0, discount: 0, hasDiscount: false };
    }

    const cur = String(currency || getActiveCurrency()).toLowerCase();
    const rate = exchangeRate || getExchangeRate();

    const pricePen = Number(item.original_price ?? item.base_price ?? item.price) || 0;
    const discountPen = Number(item.original_discount ?? item.base_discount ?? item.discount) || 0;
    const rawFinalPen = Number(item.original_final_price ?? item.base_final_price ?? item.final_price) || 0;

    let finalPricePen = pricePen;
    if (rawFinalPen > 0 && rawFinalPen < pricePen) {
        finalPricePen = rawFinalPen;
    } else if (discountPen > 0 && discountPen < pricePen) {
        finalPricePen = discountPen;
    } else if (rawFinalPen > 0) {
        finalPricePen = rawFinalPen;
    }

    if (cur === 'pen') {
        const rPrice = Math.round(pricePen * 100) / 100;
        const rFinal = Math.round(finalPricePen * 100) / 100;
        const hasDiscount = rFinal > 0 && rFinal < rPrice;
        return {
            price: rPrice,
            finalPrice: rFinal,
            final_price: rFinal,
            discount: hasDiscount ? rFinal : 0,
            hasDiscount
        };
    }

    // Modo USD:
    const priceUsd = Number(item.price_usd) || 0;
    const finalPriceUsd = Number(item.final_price_usd) || 0;

    // Prioridad 1: Precios específicos en dólares completados en el producto
    if (priceUsd > 0 || finalPriceUsd > 0) {
        const baseUsd = priceUsd > 0 ? priceUsd : (rate > 0 && pricePen > 0 ? pricePen / rate : finalPriceUsd);
        const resolvedFinalUsd = (finalPriceUsd > 0 && finalPriceUsd < baseUsd)
            ? finalPriceUsd
            : (finalPriceUsd > 0 && priceUsd <= 0 ? finalPriceUsd : baseUsd);
        const rPrice = Math.round(baseUsd * 100) / 100;
        const rFinal = Math.round(resolvedFinalUsd * 100) / 100;
        const hasDiscount = rFinal < rPrice;
        return {
            price: rPrice,
            finalPrice: rFinal,
            final_price: rFinal,
            discount: hasDiscount ? rFinal : 0,
            hasDiscount
        };
    }

    // Prioridad 2: Conversión dinámica por tipo de cambio
    const convertedPrice = rate > 0 ? pricePen / rate : pricePen;
    const convertedFinal = rate > 0 ? finalPricePen / rate : finalPricePen;
    const rPrice = Math.round(convertedPrice * 100) / 100;
    const rFinal = Math.round(convertedFinal * 100) / 100;
    const hasDiscount = rFinal < rPrice;

    return {
        price: rPrice,
        finalPrice: rFinal,
        final_price: rFinal,
        discount: hasDiscount ? rFinal : 0,
        hasDiscount
    };
};

/**
 * Convierte un monto en Soles a la moneda activa (dividiendo por TC si es USD)
 * @param {number} amountPen 
 * @param {string} [currency] 
 * @param {number} [exchangeRate] 
 * @returns {number}
 */
export const convertPenToActiveCurrency = (amountPen, currency = null, exchangeRate = null) => {
    const cur = currency || getActiveCurrency();
    const num = Number(amountPen) || 0;
    if (cur === 'pen') return Math.round(num * 100) / 100;
    const rate = exchangeRate || getExchangeRate();
    return Math.round((num / rate) * 100) / 100;
};
