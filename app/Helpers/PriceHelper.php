<?php

namespace App\Helpers;

use App\Models\General;
use App\Models\Item;

class PriceHelper
{
    /**
     * Obtiene el tipo de cambio USD -> PEN configurado
     */
    public static function getExchangeRate(): float
    {
        $gen = General::where('correlative', 'exchange_rate_usd_pen')->first();
        if ($gen && !empty($gen->description) && is_numeric($gen->description)) {
            $val = (float) $gen->description;
            if ($val > 0) return $val;
        }
        return 3.75;
    }

    /**
     * Resuelve los precios de un ítem según la moneda solicitada y la jerarquía de prioridad:
     * - PEN: price y final_price
     * - USD:
     *   - Prioridad 1: price_usd y final_price_usd (si price_usd > 0)
     *   - Prioridad 2: price / TC y final_price / TC
     */
    public static function resolveItemPrices($item, string $currency = 'PEN', ?float $exchangeRate = null): array
    {
        $currency = strtoupper($currency);
        $rate = $exchangeRate ?? self::getExchangeRate();

        $pricePen = (float) ($item->price ?? 0);
        $finalPricePen = (float) ($item->final_price ?? $item->price ?? 0);

        if ($currency === 'PEN') {
            return [
                'price' => round($pricePen, 2),
                'final_price' => round($finalPricePen, 2),
                'currency' => 'PEN',
                'is_direct_usd' => false
            ];
        }

        // Modo USD:
        $priceUsd = isset($item->price_usd) && $item->price_usd !== null ? (float) $item->price_usd : 0;
        $finalPriceUsd = isset($item->final_price_usd) && $item->final_price_usd !== null ? (float) $item->final_price_usd : 0;

        // Prioridad 1: Precios específicos en dólares asignados al ítem
        if ($priceUsd > 0) {
            $resolvedFinalUsd = ($finalPriceUsd > 0) ? $finalPriceUsd : $priceUsd;
            return [
                'price' => round($priceUsd, 2),
                'final_price' => round($resolvedFinalUsd, 2),
                'currency' => 'USD',
                'is_direct_usd' => true
            ];
        }

        // Prioridad 2: Conversión por tipo de cambio
        $rate = $rate > 0 ? $rate : 3.75;
        return [
            'price' => round($pricePen / $rate, 2),
            'final_price' => round($finalPricePen / $rate, 2),
            'currency' => 'USD',
            'is_direct_usd' => false
        ];
    }

    /**
     * Convierte un monto en PEN a la moneda especificada
     */
    public static function convertPenToCurrency(float $amountPen, string $currency = 'PEN', ?float $exchangeRate = null): float
    {
        if (strtoupper($currency) === 'PEN') {
            return round($amountPen, 2);
        }
        $rate = ($exchangeRate && $exchangeRate > 0) ? $exchangeRate : self::getExchangeRate();
        return round($amountPen / $rate, 2);
    }
}
