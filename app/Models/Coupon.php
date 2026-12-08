<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Coupon extends Model
{
    use HasFactory, HasUuids;
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'code',
        'name',
        'description',
        'type',
        'value',
        'minimum_amount',
        'usage_limit',
        'usage_limit_per_user',
        'used_count',
        'starts_at',
        'expires_at',
        'active',
        'applicable_categories',
        'applicable_products',
        'maximum_discount',
        'first_purchase_only',
        'rules_compatibility_type',
        'applicable_discount_rules'
    ];

    protected $casts = [
        'applicable_categories' => 'array',
        'applicable_products' => 'array',
        'applicable_discount_rules' => 'array',
        'starts_at' => 'datetime',
        'expires_at' => 'datetime',
        'active' => 'boolean',
        'first_purchase_only' => 'boolean',
        'value' => 'decimal:2',
        'minimum_amount' => 'decimal:2',
        'maximum_discount' => 'decimal:2'
    ];

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('active', true);
    }

    public function scopeValid($query)
    {
        return $query->where('active', true)
            ->where('starts_at', '<=', now())
            ->where('expires_at', '>=', now());
    }

    public function scopeAvailable($query)
    {
        return $query->valid()
            ->where(function ($q) {
                $q->whereNull('usage_limit')
                    ->orWhereColumn('used_count', '<', 'usage_limit');
            });
    }

    // Accessors
    public function getIsValidAttribute()
    {
        return $this->active &&
            $this->starts_at <= now() &&
            $this->expires_at >= now();
    }

    public function getIsAvailableAttribute()
    {
        return $this->is_valid &&
            (is_null($this->usage_limit) || $this->used_count < $this->usage_limit);
    }

    public function getStatusAttribute()
    {
        if (!$this->active) return 'inactive';
        if ($this->starts_at > now()) return 'pending';
        if ($this->expires_at < now()) return 'expired';
        if ($this->usage_limit && $this->used_count >= $this->usage_limit) return 'exhausted';
        return 'active';
    }

    public function getFormattedValueAttribute()
    {
        return $this->type === 'percentage'
            ? $this->value . '%'
            : 'S/. ' . number_format($this->value, 2);
    }

    // Methods
    public function canBeUsedBy($userId, $cartTotal = 0, $categoryIds = [], $productIds = [], $appliedRuleIds = [], string $currency = 'PEN')
    {
        // Verificar si el cupón está disponible
        if (!$this->is_available) {
            return ['valid' => false, 'message' => 'El cupón no está disponible o ha expirado.'];
        }

        // Verificar monto mínimo adaptado a la moneda
        $currency = strtoupper($currency);
        $minAmount = (float) $this->minimum_amount;
        $currencySymbol = 'S/. ';
        if ($currency === 'USD') {
            $rate = \App\Helpers\PriceHelper::getExchangeRate();
            $minAmount = round($minAmount / $rate, 2);
            $currencySymbol = '$ ';
        }

        if ($cartTotal < $minAmount) {
            return [
                'valid' => false,
                'message' => "El monto mínimo para usar este cupón es {$currencySymbol}" . number_format($minAmount, 2)
            ];
        }

        // Verificar compatibilidad con reglas de descuento
        $appliedRuleIds = array_values(array_filter(array_map('strval', (array) $appliedRuleIds)));
        if (!empty($appliedRuleIds)) {
            $compType = $this->rules_compatibility_type ?? 'all';
            $configuredRules = array_values(array_filter(array_map('strval', (array) ($this->applicable_discount_rules ?? []))));

            if ($compType === 'none') {
                return [
                    'valid' => false,
                    'message' => 'Este cupón no se puede combinar con promociones o reglas de descuento aplicadas.'
                ];
            } elseif ($compType === 'only_specific') {
                // Solo se permite si todas las reglas aplicadas en el carrito están en la lista permitida
                $nonAllowed = array_diff($appliedRuleIds, $configuredRules);
                if (!empty($nonAllowed)) {
                    return [
                        'valid' => false,
                        'message' => 'Este cupón no es combinable con una o más promociones aplicadas en tu carrito.'
                    ];
                }
            } elseif ($compType === 'except_specific') {
                // No se permite si alguna regla aplicada en el carrito está en la lista excluida
                $disallowed = array_intersect($appliedRuleIds, $configuredRules);
                if (!empty($disallowed)) {
                    return [
                        'valid' => false,
                        'message' => 'Este cupón no se puede aplicar junto con las promociones actuales de tu carrito.'
                    ];
                }
            }
        }

        // Verificar límite por usuario (requiere implementar la tabla de usos)
        // Por ahora lo dejamos como válido

        // Verificar categorías aplicables
        if (!empty($this->applicable_categories) && !empty($categoryIds)) {
            $hasValidCategory = array_intersect($this->applicable_categories, $categoryIds);
            if (empty($hasValidCategory)) {
                return ['valid' => false, 'message' => 'Este cupón no es aplicable a los productos en tu carrito.'];
            }
        }

        // Verificar productos aplicables
        if (!empty($this->applicable_products) && !empty($productIds)) {
            $hasValidProduct = array_intersect($this->applicable_products, $productIds);
            if (empty($hasValidProduct)) {
                return ['valid' => false, 'message' => 'Este cupón no es aplicable a los productos en tu carrito.'];
            }
        }

        return ['valid' => true, 'message' => 'Cupón válido.'];
    }

    public function calculateDiscount($amount, string $currency = 'PEN')
    {
        $discount = 0;
        $currency = strtoupper($currency);
        $rate = ($currency === 'USD') ? \App\Helpers\PriceHelper::getExchangeRate() : 1.0;

        if ($this->type === 'percentage') {
            $discount = ($amount * $this->value) / 100;
            // Aplicar descuento máximo si está definido
            if ($this->maximum_discount) {
                $maxDiscount = ($currency === 'USD') ? ($this->maximum_discount / $rate) : $this->maximum_discount;
                if ($discount > $maxDiscount) {
                    $discount = $maxDiscount;
                }
            }
        } else {
            $fixedValue = ($currency === 'USD') ? ($this->value / $rate) : $this->value;
            $discount = min($fixedValue, $amount); // No puede ser mayor al total
        }

        return round($discount, 2);
    }

    public function incrementUsage()
    {
        $this->increment('used_count');
    }

    // Relaciones (para futuras implementaciones)
    public function categories()
    {
        return $this->belongsToMany(Category::class, 'coupon_categories');
    }

    public function products()
    {
        return $this->belongsToMany(Item::class, 'coupon_products');
    }
}
