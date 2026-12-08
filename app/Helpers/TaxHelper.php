<?php

namespace App\Helpers;

use App\Models\Item;
use App\Models\Combo;
use App\Models\Packaging;

class TaxHelper
{
    /**
     * Calcula IGV y Percepción para un conjunto de items/combos.
     * 
     * @param array $details Colección de items con 'id', 'type' (item/combo), 'quantity'
     * @param string|null $packagingId ID del empaque seleccionado
     * @param float $shipping Costo de envío
     * @param float $discount Total de descuentos aplicados
     * @return array breakdown con subtotal, igv, percepcion, empaque y total
     */
    public static function calculate(array $details, $packagingId = null, $shipping = 0, $discount = 0)
    {
        $breakdown = [
            'subtotal' => 0,
            'igv_amount' => 0,
            'perception_amount' => 0,
            'packaging_amount' => 0,
            'total' => 0,
            'taxable_amount' => 0,
            'perception_base_amount' => 0
        ];

        $potentialPerception = 0;

        // 1. Calcular Subtotales y Bases Imponibles
        foreach ($details as $detail) {
            $id = $detail['id'];
            $type = $detail['type'] ?? 'item';
            $quantity = $detail['quantity'];

            if ($type === 'combo') {
                $combo = Combo::with('items.category')->find($id);
                if (!$combo) continue;

                $price = $detail['price'] ?? ($combo->final_price > 0 ? $combo->final_price : $combo->price);
                $lineTotal = $price * $quantity;
                $breakdown['subtotal'] += $lineTotal;

                $isComboTaxable = false;
                $isComboPerceptionable = false;
                $maxPerceptionRate = 0;

                foreach ($combo->items as $item) {
                    if ($item->is_taxable) $isComboTaxable = true;
                    if ($item->category && $item->category->is_perception_taxable) {
                        $isComboPerceptionable = true;
                        $rate = floatval($item->category->perception_percentage ?? 2);
                        if ($rate > $maxPerceptionRate) $maxPerceptionRate = $rate;
                    }
                }

                if ($isComboTaxable) {
                    $breakdown['taxable_amount'] += $lineTotal;
                }

                if ($isComboPerceptionable) {
                    $breakdown['perception_base_amount'] += $lineTotal;
                    $potentialPerception += $lineTotal * ($maxPerceptionRate / 100);
                }
            } else {
                $item = Item::with('category')->find($id);
                if (!$item) continue;

                $price = $detail['price'] ?? ($item->final_price > 0 ? $item->final_price : $item->price);
                $lineTotal = $price * $quantity;
                $breakdown['subtotal'] += $lineTotal;

                if ($item->is_taxable) {
                    $breakdown['taxable_amount'] += $lineTotal;
                }

                if ($item->category && $item->category->is_perception_taxable) {
                    $breakdown['perception_base_amount'] += $lineTotal;
                    $rate = floatval($item->category->perception_percentage ?? 2);
                    $potentialPerception += $lineTotal * ($rate / 100);
                }
            }
        }

        // 2. Calcular IGV - Lógica Inclusiva o Agregada sobre el total luego de descuentos y envío
        $igvGeneral = \App\Models\General::get('igv_checkout');
        $igvRate = ($igvGeneral !== null && $igvGeneral !== '') ? floatval($igvGeneral) : 18;
        $igvType = \App\Models\General::get('igv_type') ?: 'included';
        
        $taxableAmount = max(0, $breakdown['taxable_amount'] - floatval($discount)) + floatval($shipping);

        if ($igvRate <= 0) {
            $breakdown['igv_amount'] = 0;
        } elseif ($igvType === 'added') {
            // Modalidad Exclusiva: Precios sin IGV, se calcula sobre el total luego de descuentos y envío
            $breakdown['igv_amount'] = $taxableAmount * ($igvRate / 100);
        } else {
            // Modalidad Inclusiva: Precios ya incluyen IGV, se desglosa del total luego de descuentos y envío
            $breakdown['igv_amount'] = $taxableAmount - ($taxableAmount / (1 + ($igvRate / 100)));
        }

        // 3. Calcular Percepción
        // Solo si la base de percepción supera S/ 100
        $breakdown['perception_amount'] = 0;
        if ($breakdown['perception_base_amount'] > 100) {
            $breakdown['perception_amount'] = $potentialPerception;
        }

        // 4. Calcular Empaque
        if ($packagingId) {
            $packaging = Packaging::find($packagingId);
            if ($packaging) {
                $breakdown['packaging_amount'] = $packaging->price;
            }
        }

        // 5. Total Final
        $addedIgv = ($igvRate > 0 && $igvType === 'added') ? $breakdown['igv_amount'] : 0;
        $netSubtotal = max(0, $breakdown['subtotal'] - floatval($discount));
        $breakdown['total'] = $netSubtotal + $addedIgv + floatval($shipping) + $breakdown['perception_amount'] + $breakdown['packaging_amount'];

        return $breakdown;
    }
}
