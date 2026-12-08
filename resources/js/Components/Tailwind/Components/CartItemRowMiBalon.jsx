import React from "react";
import { motion } from "framer-motion";
import Number2Currency, {
    CurrencySymbol,
} from "../../../Utils/Number2Currency";
import { resolveItemPrices } from "../../../Utils/PriceHelper";
import { Minus, Plus, Trash2, Package } from "lucide-react";

const CartItemRowMiBalon = ({ setCart, index, discountData, activeCurrency, ...item }) => {
    const isCombo = item.type === "combo";

    const onDelete = () => {
        setCart((old) =>
            old.filter((x) => x.id !== item.id || x.type !== item.type),
        );
    };

    const updateQuantity = (newQuantity) => {
        if (newQuantity < 1) return onDelete();
        setCart((old) =>
            old.map((x) =>
                x.id === item.id && x.type === item.type
                    ? { ...x, quantity: newQuantity }
                    : x,
            ),
        );
    };

    const hasRuleDiscount = Boolean(discountData?.has_rule_discount);
    const resolved = resolveItemPrices(item, activeCurrency);
    const origUnitPrice = hasRuleDiscount
        ? (discountData.original_unit_price || resolved.price || resolved.finalPrice)
        : (resolved.price || resolved.finalPrice);
    const unitPrice = hasRuleDiscount
        ? discountData.discounted_unit_price
        : (resolved.finalPrice ?? resolved.final_price ?? resolved.price);

    const totalLinePrice = hasRuleDiscount && discountData?.discounted_line_price !== undefined
        ? Number(discountData.discounted_line_price)
        : unitPrice * item.quantity;
    const totalOrigLinePrice = hasRuleDiscount && discountData?.original_line_price !== undefined
        ? Number(discountData.original_line_price)
        : origUnitPrice * item.quantity;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, x: 20 }}
            transition={{ delay: index * 0.05 }}
            className="flex gap-4 p-3 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 relative group"
        >
            {/* Image Container */}
            <div className="flex-shrink-0 relative w-24 h-24 overflow-hidden bg-gray-50 rounded-xl">
                <img
                    src={
                        isCombo
                            ? item.image
                                ? `/storage/images/combo/${item.image}`
                                : `/storage/images/item/${item.image}`
                            : `/storage/images/item/${item.image}`
                    }
                    onError={(e) =>
                        (e.target.src = "/api/cover/thumbnail/null")
                    }
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    alt={item.name}
                />
                {isCombo && (
                    <div className="absolute top-2 left-2 bg-primary text-white p-1.5 rounded-full shadow-md">
                        <Package size={12} />
                    </div>
                )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between py-1 pr-1">
                <div>
                    <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-sm text-neutral-dark leading-tight line-clamp-2 pr-2">
                            {item.name}
                        </h3>
                        <button
                            onClick={onDelete}
                            className="p-2 bg-red-50 text-danger rounded-full hover:bg-danger hover:text-white transition-colors flex-shrink-0"
                            title="Eliminar"
                        >
                            <Trash2 size={16} strokeWidth={2} />
                        </button>
                    </div>
                    {item.sku && (
                        <p className="text-[10px] font-bold tracking-widest text-gray-400 mt-1 uppercase">
                            SKU: {item.sku}
                        </p>
                    )}
                    {hasRuleDiscount && discountData.discount_rule_name && (
                        <p className="text-[11px] font-medium text-emerald-600 mt-0.5">
                            {discountData.discount_rule_name}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between mt-3">
                    {/* Quantity Controls - Pill style */}
                    <div className="flex items-center bg-gray-50 rounded-full p-1 border border-gray-100">
                        <button
                            onClick={() => updateQuantity(item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white rounded-full shadow-sm text-neutral-dark hover:bg-primary hover:text-white transition-colors"
                        >
                            <Minus size={14} strokeWidth={2.5} />
                        </button>
                        <span className="w-8 text-center font-bold text-sm text-neutral-dark">
                            {item.quantity}
                        </span>
                        <button
                            onClick={() => updateQuantity(item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white rounded-full shadow-sm text-neutral-dark hover:bg-primary hover:text-white transition-colors"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                        </button>
                    </div>

                    <div className="text-right">
                        {hasRuleDiscount && (discountData.discount_percentage > 0 || unitPrice < origUnitPrice || unitPrice <= 0) && (
                            <span className="block text-xs text-gray-400 line-through">
                                {CurrencySymbol(activeCurrency)} {Number2Currency(totalOrigLinePrice)}
                            </span>
                        )}
                        {!hasRuleDiscount && origUnitPrice > unitPrice && (
                            <span className="block text-xs text-gray-400 line-through">
                                {CurrencySymbol(activeCurrency)} {Number2Currency(totalOrigLinePrice)}
                            </span>
                        )}
                        <span className={`block font-bold text-lg ${hasRuleDiscount && (discountData.discount_percentage > 0 || unitPrice <= 0) ? 'text-primary' : 'text-neutral-dark'}`}>
                            {CurrencySymbol(activeCurrency)}{" "}
                            {Number2Currency(totalLinePrice)}
                        </span>
                        {hasRuleDiscount && (discountData.discount_percentage > 0 || unitPrice <= 0) && (
                            <span className="inline-block bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5">
                                {discountData.discount_percentage >= 100 || unitPrice <= 0
                                    ? 'GRATIS'
                                    : `-${discountData.discount_percentage}% ${
                                        discountData.discount_rule_type === 'buy_x_get_y'
                                            ? (discountData.is_qualifying_paid_item ? 'OFF' : 'Promo')
                                            : discountData.discount_rule_type === 'bundle_discount'
                                            ? 'Paquete'
                                            : discountData.discount_rule_type === 'tiered_discount'
                                            ? 'Escalonado'
                                            : discountData.discount_rule_type === 'cart_discount'
                                            ? 'Carrito'
                                            : 'OFF'
                                      }`}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default CartItemRowMiBalon;
