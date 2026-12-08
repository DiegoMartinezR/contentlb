<?php

namespace App\Services;

use App\Models\DiscountRule;
use App\Models\DiscountRuleUsage;
use App\Models\Item;
use App\Models\Category;
use Illuminate\Support\Collection;

class DiscountRuleService
{
    protected string $currency = 'PEN';

    /**
     * Evalúa y aplica reglas de descuento a un carrito
     */
    public function evaluateCart($cartItems, $customerEmail = null, $totalAmount = 0, $rules = null, string $currency = 'PEN')
    {
        $this->currency = strtoupper($currency);
        $appliedDiscounts = [];
        $totalDiscount = 0;
        $modifiedCart = collect($cartItems);
        $freeItems = [];
        $hasNonCombinableApplied = false;

        // Obtener reglas válidas ordenadas por prioridad (mayor número = mayor prioridad)
        $rules = $rules ?? DiscountRule::valid()
            ->byPriority()
            ->get();

        \Log::info('🔄 Starting discount evaluation', [
            'valid_rules_count' => $rules->count(),
            'cart_items_count' => count($cartItems),
            'total_amount' => $totalAmount,
            'customer_email' => $customerEmail
        ]);

        foreach ($rules as $rule) {
            \Log::info('🔍 Evaluating rule', [
                'rule_id' => $rule->id,
                'rule_name' => $rule->name,
                'priority' => $rule->priority,
                'stop_further_rules' => $rule->stop_further_rules,
                'combinable' => $rule->combinable,
                'rule_type' => $rule->rule_type,
                'conditions' => $rule->conditions,
                'actions' => $rule->actions
            ]);

            // Verificar si la regla sigue siendo válida (límite de uso total o vigencia)
            if (!$rule->isValid()) {
                \Log::info('❌ Rule is not valid (usage limit reached or inactive)', ['rule_id' => $rule->id]);
                continue;
            }

            // Verificar si la regla puede ser usada por el cliente
            if ($customerEmail && !$rule->canBeUsedByCustomer($customerEmail)) {
                \Log::info('❌ Customer cannot use rule', ['rule_id' => $rule->id]);
                continue;
            }

            // Si ya se aplicó una regla previa no combinable, no evaluar más reglas
            if (!empty($appliedDiscounts) && $hasNonCombinableApplied) {
                \Log::info('❌ A previously applied rule is non-combinable, skipping further rules', ['rule_id' => $rule->id]);
                break;
            }

            // Si ya hay descuentos aplicados y la regla actual NO es combinable, omitirla
            if (!empty($appliedDiscounts) && !$rule->combinable) {
                \Log::info('❌ Rule is not combinable with already applied discounts', ['rule_id' => $rule->id]);
                continue;
            }

            // Recopilar IDs de items que ya tienen descuento aplicado por reglas previas
            $alreadyDiscountedItemIds = [];
            foreach ($appliedDiscounts as $appliedDisc) {
                foreach (($appliedDisc['applied_items'] ?? []) as $appItem) {
                    $appId = (string) ($appItem['item_id'] ?? '');
                    if ($appId !== '') {
                        $alreadyDiscountedItemIds[] = $appId;
                    }
                }
            }
            $alreadyDiscountedItemIds = array_values(array_unique($alreadyDiscountedItemIds));

            // El descuento se calcula estrictamente sobre el subtotal de productos, nunca sobre gastos de envío
            $productsSubtotal = $modifiedCart->sum(function ($item) {
                $p = (float) ($item['price'] ?? $item['final_price'] ?? 0);
                $q = (int) ($item['quantity'] ?? 1);
                return $p * $q;
            });
            $discountableBase = ($totalAmount > 0 && $totalAmount <= $productsSubtotal)
                ? (float) $totalAmount
                : $productsSubtotal;

            // Evaluar si la regla aplica al carrito
            $conditionsResult = $this->evaluateRuleConditions($rule, $modifiedCart, $discountableBase, $customerEmail, $alreadyDiscountedItemIds);
            \Log::info('📋 Rule conditions evaluation', [
                'rule_id' => $rule->id,
                'conditions_met' => $conditionsResult
            ]);

            if ($conditionsResult) {
                // Aplicar la regla
                $discount = $this->applyRule($rule, $modifiedCart, $discountableBase, $alreadyDiscountedItemIds);
                $hasAppliedDiscount = ($discount['amount'] > 0 || !empty($discount['free_items']));
                $hasSuggestion = !empty($discount['suggested_items']);

                if ($hasAppliedDiscount || $hasSuggestion) {
                    $appliedDiscounts[] = [
                        'rule_id' => $rule->id,
                        'rule_name' => $rule->name,
                        'rule_type' => $rule->rule_type,
                        'discount_amount' => $discount['amount'],
                        'applied_items' => $discount['applied_items'] ?? [],
                        'suggested_items' => $discount['suggested_items'] ?? [],
                        'description' => $discount['description'] ?? $rule->getReadableDescription(),
                        'promotion_type' => $discount['promotion_type'] ?? null,
                        'free_items' => $discount['free_items'] ?? []
                    ];

                    $totalDiscount += $discount['amount'];

                    // Agregar items gratuitos si existen
                    if (isset($discount['free_items']) && !empty($discount['free_items'])) {
                        $freeItems = array_merge($freeItems, $discount['free_items']);
                    }

                    // Si la regla modifica el carrito (productos gratis, etc.)
                    if (isset($discount['modified_cart'])) {
                        $modifiedCart = collect($discount['modified_cart']);
                    }

                    if ($hasAppliedDiscount) {
                        if (!$rule->combinable) {
                            $hasNonCombinableApplied = true;
                        }

                        // Si la regla dice que pare la evaluación de otras reglas
                        if ($rule->stop_further_rules) {
                            \Log::info('🛑 Stopping further rules evaluation due to stop_further_rules on rule', [
                                'rule_id' => $rule->id,
                                'rule_name' => $rule->name,
                                'priority' => $rule->priority
                            ]);
                            break;
                        }
                    }
                }
            }
        }

        // Decorar cada item del carrito con información de descuentos aplicados
        $decoratedCart = $this->decorateCartItemsWithDiscounts($modifiedCart, $appliedDiscounts);

        // Calcular original_total y final_total considerando descuentos por reglas y productos sin descuento
        $originalTotal = 0;
        $finalTotal = 0;

        foreach ($decoratedCart as $item) {
            $qty = (int) ($item['quantity'] ?? 1);
            if (!empty($item['has_rule_discount'])) {
                $origLine = isset($item['original_line_price'])
                    ? (float) $item['original_line_price']
                    : (float) (($item['original_unit_price'] ?? $item['price'] ?? $item['final_price'] ?? 0) * $qty);
                $discLine = isset($item['discounted_line_price'])
                    ? (float) $item['discounted_line_price']
                    : (float) (($item['discounted_unit_price'] ?? max(0, ($origLine / $qty) - ($item['unit_discount'] ?? 0))) * $qty);
                $originalTotal += $origLine;
                $finalTotal += $discLine;
            } else {
                $origUnit = (float) ($item['price'] ?? $item['final_price'] ?? 0);
                $finalUnit = (float) ($item['final_price'] ?? $item['price'] ?? 0);
                $originalTotal += ($origUnit * $qty);
                $finalTotal += ($finalUnit * $qty);
            }
        }

        if (!empty($appliedDiscounts) && $originalTotal > $finalTotal) {
            $totalDiscount = round($originalTotal - $finalTotal, 2);
        } else {
            $totalDiscount = round(min($originalTotal > 0 ? $originalTotal : (float) $totalAmount, $totalDiscount), 2);
        }

        return [
            'applied_discounts' => $appliedDiscounts,
            'total_discount' => round($totalDiscount, 2),
            'original_total' => round($originalTotal, 2),
            'final_total' => round($finalTotal, 2),
            'modified_cart' => $modifiedCart->toArray(),
            'free_items' => $freeItems,
            'cart_items' => $decoratedCart
        ];
    }

    /**
     * Evalúa si una regla aplica al carrito actual
     */
    private function evaluateRuleConditions(DiscountRule $rule, Collection $cartItems, $totalAmount, $customerEmail, array $alreadyDiscountedItemIds = [])
    {
        $conditions = $rule->conditions;

        \Log::info('🔍 Evaluating rule conditions', [
            'rule_id' => $rule->id,
            'rule_type' => $rule->rule_type,
            'conditions' => $conditions,
            'cart_items_count' => count($cartItems),
            'total_amount' => $totalAmount
        ]);

        // Evaluación para descuento por carrito (cart_discount)
        if ($rule->rule_type === 'cart_discount') {
            $applyOnDiscounted = $conditions['apply_on_discounted'] ?? 'include';
            if ($applyOnDiscounted === 'exclude') {
                $eligibleItems = $cartItems->filter(fn($item) => $this->isItemWithoutPreviousDiscount((array) $item, $alreadyDiscountedItemIds));
                if ($eligibleItems->isEmpty()) {
                    \Log::info('❌ cart_discount (exclude) has no items without previous discount in cart', ['rule_id' => $rule->id]);
                    return false;
                }
                $eligibleSubtotal = $eligibleItems->sum(function ($item) {
                    $p = (float) ($item['price'] ?? $item['final_price'] ?? 0);
                    $q = (int) ($item['quantity'] ?? 1);
                    return $p * $q;
                });
                $minAmount = (float) ($conditions['min_amount'] ?? 0);
                if ($this->currency === 'USD' && $minAmount > 0) {
                    $rate = \App\Helpers\PriceHelper::getExchangeRate();
                    $minAmount = round($minAmount / $rate, 2);
                }
                \Log::info('📊 Checking cart_discount (exclude) condition', [
                    'rule_id' => $rule->id,
                    'min_amount' => $minAmount,
                    'eligible_subtotal' => $eligibleSubtotal,
                    'condition_met' => ($minAmount <= 0 || $eligibleSubtotal >= $minAmount)
                ]);
                return ($minAmount <= 0 || $eligibleSubtotal >= $minAmount);
            }
        }

        // Evaluación unificada para descuento por cantidad (productos masters/simples, categorías y subcategorías)
        if ($rule->rule_type === 'quantity_discount') {
            $applicableItems = $this->getApplicableItemsForQuantityDiscount($cartItems, $conditions);
            $totalApplicableQuantity = $applicableItems->sum('quantity');
            $minQuantity = $conditions['min_quantity'] ?? 1;

            \Log::info('📊 Checking quantity_discount condition', [
                'rule_id' => $rule->id,
                'min_quantity_required' => $minQuantity,
                'total_applicable_quantity' => $totalApplicableQuantity,
                'condition_met' => $totalApplicableQuantity >= $minQuantity
            ]);

            return $totalApplicableQuantity >= $minQuantity;
        }

        // Evaluación para descuento escalonado (evaluación independiente por producto)
        if ($rule->rule_type === 'tiered_discount') {
            $tiers = $this->resolveTieredDiscountTiers($rule);
            if (empty($tiers)) {
                \Log::info('❌ tiered_discount has no tiers configured', ['rule_id' => $rule->id]);
                return false;
            }

            $applicableItems = $this->getApplicableItemsForQuantityDiscount($cartItems, (array) ($conditions ?? []));
            if ($applicableItems->isEmpty()) {
                \Log::info('❌ tiered_discount has no applicable items in cart', ['rule_id' => $rule->id]);
                return false;
            }

            // Agrupar items aplicables por producto (master agrupador o item_id)
            $applicableItemIds = $applicableItems->pluck('item_id')->filter()->unique()->toArray();
            $dbItems = Item::select(['id', 'name', 'is_master', 'agrupador'])->whereIn('id', $applicableItemIds)->get()->keyBy('id');

            $productQuantities = [];
            foreach ($applicableItems as $item) {
                $itemId = $item['item_id'] ?? $item['id'] ?? null;
                $dbItem = $dbItems->get($itemId);
                $groupKey = (!empty($dbItem?->agrupador)) ? 'agrupador:' . $dbItem->agrupador : 'item:' . $itemId;
                $productQuantities[$groupKey] = ($productQuantities[$groupKey] ?? 0) + (int) ($item['quantity'] ?? 1);
            }

            // Verificar si al menos un producto alcanza algún nivel de descuento
            $hasQualifyingProduct = false;
            foreach ($productQuantities as $gKey => $qty) {
                if ($this->findMatchingTier($tiers, $qty) !== null) {
                    $hasQualifyingProduct = true;
                    break;
                }
            }

            \Log::info('📊 Checking tiered_discount condition', [
                'rule_id' => $rule->id,
                'product_quantities' => $productQuantities,
                'condition_met' => $hasQualifyingProduct
            ]);

            return $hasQualifyingProduct;
        }

        // Verificar cantidad mínima (otras reglas)
        if (isset($conditions['min_quantity'])) {
            $totalQuantity = $cartItems->sum('quantity');
            \Log::info('📊 Checking min_quantity condition', [
                'required_min_quantity' => $conditions['min_quantity'],
                'actual_total_quantity' => $totalQuantity,
                'condition_met' => $totalQuantity >= $conditions['min_quantity']
            ]);

            if ($totalQuantity < $conditions['min_quantity']) {
                \Log::info('❌ min_quantity condition failed');
                return false;
            }
        }

        // Verificar monto mínimo adaptado a la moneda
        if (isset($conditions['min_amount'])) {
            $requiredMin = (float) $conditions['min_amount'];
            if ($this->currency === 'USD' && $requiredMin > 0) {
                $rate = \App\Helpers\PriceHelper::getExchangeRate();
                $requiredMin = round($requiredMin / $rate, 2);
            }

            \Log::info('💰 Checking min_amount condition', [
                'required_min_amount' => $requiredMin,
                'actual_total_amount' => $totalAmount,
                'condition_met' => $totalAmount >= $requiredMin
            ]);

            if ($totalAmount < $requiredMin) {
                \Log::info('❌ min_amount condition failed');
                return false;
            }
        }

        // Verificar productos específicos
        if (isset($conditions['products']) || isset($conditions['product_ids'])) {
            $requiredProducts = $conditions['products'] ?? $conditions['product_ids'] ?? [];
            $cartProductIds = $cartItems->pluck('item_id')->unique()->toArray();
            // Si requiredProducts está vacío, no filtrar por productos (aplica a todos)
            if (is_array($requiredProducts) && count($requiredProducts) > 0) {
                if (!array_intersect($requiredProducts, $cartProductIds)) {
                    return false;
                }
            }
        }

        // Verificar categorías específicas
        if (isset($conditions['categories']) || isset($conditions['category_ids'])) {
            $requiredCategories = $conditions['categories'] ?? $conditions['category_ids'] ?? [];
            $cartCategoryIds = [];
            foreach ($cartItems as $item) {
                $product = Item::find($item['item_id']);
                if ($product && $product->category_id) {
                    $cartCategoryIds[] = $product->category_id;
                }
            }
            // Si requiredCategories está vacío, no filtrar por categorías (aplica a todas)
            if (is_array($requiredCategories) && count($requiredCategories) > 0) {
                if (!array_intersect($requiredCategories, array_unique($cartCategoryIds))) {
                    return false;
                }
            }
        }

        // Verificar que tenga productos para compra X lleva Y (BXGY estilo Shopify)
        if ($rule->rule_type === 'buy_x_get_y') {
            if (!$this->evaluateBuyXGetYConditions($rule, $cartItems)) {
                return false;
            }
        }

        // Verificar productos requeridos para bundle_discount (soporta productos maestros y simples)
        if ($rule->rule_type === 'bundle_discount') {
            $groups = $this->getBundleProductGroups($rule);
            if (empty($groups) || count($groups) < 2) {
                \Log::info('❌ bundle_discount requires at least 2 product groups', ['rule_id' => $rule->id]);
                return false;
            }

            $minQuantityEach = max(1, (int) ($conditions['min_quantity_each'] ?? 1));

            foreach ($groups as $group) {
                $matchingIds = array_map('strval', $group['matching_ids'] ?? [$group['item_id'] ?? '']);
                $groupItems = $cartItems->filter(fn($ci) => in_array((string)($ci['item_id'] ?? ''), $matchingIds));
                $groupQty = $groupItems->sum('quantity');

                if ($groupQty < $minQuantityEach) {
                    \Log::info('❌ bundle_discount missing or insufficient quantity for group', [
                        'rule_id' => $rule->id,
                        'group' => $group['name'] ?? $group['item_id'],
                        'found_qty' => $groupQty,
                        'min_required' => $minQuantityEach
                    ]);
                    return false;
                }
            }
        }

        \Log::info('✅ All rule conditions passed', ['rule_id' => $rule->id]);
        return true;
    }

    /**
     * Aplica una regla específica al carrito
     */
    private function applyRule(DiscountRule $rule, Collection $cartItems, $totalAmount, array $alreadyDiscountedItemIds = [])
    {
        $actions = $rule->actions;
        $conditions = $rule->conditions;

        switch ($rule->rule_type) {
            case 'quantity_discount':
                return $this->applyQuantityDiscount($rule, $cartItems, $actions, $conditions);

            case 'cart_discount':
                return $this->applyCartDiscount($rule, $cartItems, $totalAmount, $actions, $conditions, $alreadyDiscountedItemIds);

            case 'buy_x_get_y':
                return $this->applyBuyXGetY($rule, $cartItems, $actions, $conditions, $alreadyDiscountedItemIds);

            case 'tiered_discount':
                return $this->applyTieredDiscount($rule, $cartItems, $actions, $conditions);

            case 'bundle_discount':
                return $this->applyBundleDiscount($rule, $cartItems, $actions, $conditions);

            default:
                return ['amount' => 0, 'applied_items' => []];
        }
    }

    /**
     * Obtiene los items del carrito que califican para una regla de descuento por cantidad.
     * Soporta productos específicos (masters con variaciones y simples), categorías y subcategorías.
     */
    public function getApplicableItemsForQuantityDiscount(Collection $cartItems, array $conditions): Collection
    {
        $selectedProductIds = (array) ($conditions['product_ids'] ?? $conditions['products'] ?? []);
        $selectedCategoryIds = (array) ($conditions['category_ids'] ?? $conditions['categories'] ?? []);
        $selectedSubcategoryIds = (array) ($conditions['subcategory_ids'] ?? $conditions['subcategories'] ?? []);

        // Filtrar elementos vacíos o nulos
        $selectedProductIds = array_values(array_filter($selectedProductIds));
        $selectedCategoryIds = array_values(array_filter($selectedCategoryIds));
        $selectedSubcategoryIds = array_values(array_filter($selectedSubcategoryIds));

        $hasProductFilter = !empty($selectedProductIds);
        $hasCategoryFilter = !empty($selectedCategoryIds);
        $hasSubcategoryFilter = !empty($selectedSubcategoryIds);

        // Si no hay ningún filtro de producto, categoría o subcategoría, aplican todos los productos del carrito
        if (!$hasProductFilter && !$hasCategoryFilter && !$hasSubcategoryFilter) {
            return $cartItems;
        }

        // Expandir los IDs de productos seleccionados con variaciones de masters
        $allEligibleProductIds = $selectedProductIds;
        $masterAgrupadores = [];
        if ($hasProductFilter) {
            $selectedItems = Item::select(['id', 'is_master', 'agrupador'])->whereIn('id', $selectedProductIds)->get();
            $masterAgrupadores = $selectedItems
                ->filter(fn($it) => $it->is_master && !empty($it->agrupador))
                ->pluck('agrupador')
                ->unique()
                ->toArray();

            if (!empty($masterAgrupadores)) {
                $variantIds = Item::whereIn('agrupador', $masterAgrupadores)->pluck('id')->toArray();
                $allEligibleProductIds = array_values(array_unique(array_merge($selectedProductIds, $variantIds)));
            }
        }

        // Determinar qué categorías tienen subcategorías seleccionadas explícitamente
        $categoriesWithSelectedSubcategories = [];
        if ($hasCategoryFilter && $hasSubcategoryFilter) {
            $categoriesWithSelectedSubcategories = \Illuminate\Support\Facades\DB::table('category_sub_category')
                ->whereIn('category_id', $selectedCategoryIds)
                ->whereIn('subcategory_id', $selectedSubcategoryIds)
                ->pluck('category_id')
                ->unique()
                ->toArray();
        }

        $applicableItems = collect();

        foreach ($cartItems as $item) {
            $itemId = $item['item_id'] ?? $item['id'] ?? null;
            if (!$itemId) {
                continue;
            }

            $product = Item::find($itemId);
            if (!$product) {
                continue;
            }

            $isEligible = false;

            // 1. Coincide por Producto específico (o variación de master)
            if ($hasProductFilter) {
                if (in_array((string) $itemId, array_map('strval', $allEligibleProductIds))) {
                    $isEligible = true;
                } elseif (!empty($product->agrupador) && !empty($masterAgrupadores)) {
                    if (in_array($product->agrupador, $masterAgrupadores)) {
                        $isEligible = true;
                    }
                }
            }

            // 2. Coincide por Subcategoría o Categoría
            if (!$isEligible) {
                $itemCategoryId = (string) ($product->category_id ?? '');
                $itemSubcategoryId = (string) ($product->subcategory_id ?? '');

                // Verificar coincidencia directa por subcategoría seleccionada
                if ($hasSubcategoryFilter && $itemSubcategoryId && in_array($itemSubcategoryId, array_map('strval', $selectedSubcategoryIds))) {
                    $isEligible = true;
                }

                // Verificar coincidencia por categoría seleccionada
                if (!$isEligible && $hasCategoryFilter && $itemCategoryId && in_array($itemCategoryId, array_map('strval', $selectedCategoryIds))) {
                    // Si esta categoría tiene subcategorías seleccionadas, el producto debe pertenecer a una de esas subcategorías
                    if (in_array($itemCategoryId, array_map('strval', $categoriesWithSelectedSubcategories))) {
                        if ($itemSubcategoryId && in_array($itemSubcategoryId, array_map('strval', $selectedSubcategoryIds))) {
                            $isEligible = true;
                        }
                    } else {
                        // La categoría no tiene subcategorías específicas seleccionadas, por lo que aplica a toda la categoría
                        $isEligible = true;
                    }
                }
            }

            if ($isEligible) {
                $applicableItems->push($item);
            }
        }

        return $applicableItems;
    }

    /**
     * Aplica descuento por cantidad
     */
    private function applyQuantityDiscount(DiscountRule $rule, Collection $cartItems, $actions, $conditions)
    {
        $discountAmount = 0;
        $appliedItems = [];
        $minQuantity = $conditions['min_quantity'] ?? 1;

        $applicableItems = $this->getApplicableItemsForQuantityDiscount($cartItems, $conditions);
        $totalApplicableQuantity = $applicableItems->sum('quantity');

        \Log::info('📊 Quantity discount parameters', [
            'rule_id' => $rule->id,
            'min_quantity' => $minQuantity,
            'total_applicable_quantity' => $totalApplicableQuantity,
            'applicable_items_count' => $applicableItems->count(),
            'meets_requirement' => $totalApplicableQuantity >= $minQuantity
        ]);

        if ($totalApplicableQuantity < $minQuantity || $applicableItems->isEmpty()) {
            \Log::info('❌ Quantity discount not applied - insufficient quantity');
            return ['amount' => 0, 'applied_items' => []];
        }

        foreach ($applicableItems as $item) {
            $itemDiscount = 0;
            $itemQty = (int) ($item['quantity'] ?? 1);
            $itemPrice = $this->getItemBasePrice((array) $item, $rule);

            if ($actions['discount_type'] === 'percentage') {
                $itemDiscount = ($itemPrice * $itemQty) * ($actions['discount_value'] / 100);
            } else if ($actions['discount_type'] === 'fixed') {
                $itemDiscount = $actions['discount_value'] * $itemQty;
            }

            // Aplicar límite máximo si existe
            if (isset($actions['max_discount'])) {
                $itemDiscount = min($itemDiscount, $actions['max_discount']);
            }

            $itemDiscount = round($itemDiscount, 2);
            $discountAmount += $itemDiscount;
            $unitDiscount = $itemQty > 0 ? round($itemDiscount / $itemQty, 2) : 0;

            $appliedItems[] = [
                'item_id' => $item['item_id'] ?? $item['id'] ?? null,
                'item_name' => $item['name'] ?? 'Producto',
                'quantity' => $itemQty,
                'base_price' => $itemPrice,
                'unit_discount' => $unitDiscount,
                'discounted_unit_price' => max(0, $itemPrice - $unitDiscount),
                'discount_percentage' => ($itemPrice > 0) ? round(($unitDiscount / $itemPrice) * 100, 1) : 0,
                'discount' => $itemDiscount,
                'total_discount' => $itemDiscount
            ];
        }

        \Log::info('✅ Quantity discount applied successfully', [
            'discount_amount' => $discountAmount,
            'applied_items_count' => count($appliedItems),
            'applied_items' => $appliedItems
        ]);

        return [
            'amount' => $discountAmount,
            'applied_items' => $appliedItems,
            'description' => "Descuento por cantidad (≥{$minQuantity} productos): {$actions['discount_value']}" .
                ($actions['discount_type'] === 'percentage' ? '%' : ' soles')
        ];
    }

    /**
     * Aplica descuento al carrito total (soporta incluir productos con descuento o solo productos sin descuento previo)
     */
    private function applyCartDiscount(DiscountRule $rule, Collection $cartItems, $totalAmount, $actions, $conditions = [], array $alreadyDiscountedItemIds = [])
    {
        $applyOnDiscounted = $conditions['apply_on_discounted'] ?? 'include';

        if ($applyOnDiscounted === 'exclude') {
            $eligibleItems = $cartItems->filter(function ($item) use ($alreadyDiscountedItemIds) {
                return $this->isItemWithoutPreviousDiscount((array) $item, $alreadyDiscountedItemIds);
            });
        } else {
            $eligibleItems = $cartItems;
        }

        if ($eligibleItems->isEmpty()) {
            return [
                'amount' => 0,
                'applied_items' => [],
                'description' => "Descuento en carrito: No hay productos elegibles"
            ];
        }

        $eligibleSubtotal = $eligibleItems->sum(function ($item) {
            $p = (float) ($item['final_price'] ?? $item['price'] ?? 0);
            $q = (int) ($item['quantity'] ?? 1);
            return $p * $q;
        });

        if ($eligibleSubtotal <= 0) {
            return [
                'amount' => 0,
                'applied_items' => [],
                'description' => "Descuento en carrito: Subtotal de productos elegibles es 0"
            ];
        }

        $discountType = $actions['discount_type'] ?? 'percentage';
        $discountValue = (float) ($actions['discount_value'] ?? 0);
        $maxDiscount = (isset($actions['max_discount']) && (float) $actions['max_discount'] > 0)
            ? (float) $actions['max_discount']
            : null;

        $totalDiscountAmount = 0;
        $rate = ($this->currency === 'USD') ? \App\Helpers\PriceHelper::getExchangeRate() : 1.0;
        if ($discountType === 'percentage') {
            $totalDiscountAmount = $eligibleSubtotal * ($discountValue / 100);
        } else if ($discountType === 'fixed') {
            $totalDiscountAmount = round($discountValue / $rate, 2);
        }

        if ($maxDiscount !== null) {
            $effectiveMax = round($maxDiscount / $rate, 2);
            if ($totalDiscountAmount > $effectiveMax) {
                $totalDiscountAmount = $effectiveMax;
            }
        }

        $totalDiscountAmount = round(min($totalDiscountAmount, $eligibleSubtotal), 2);

        $appliedItems = [];
        if ($totalDiscountAmount > 0 && $eligibleSubtotal > 0) {
            $ratio = $totalDiscountAmount / $eligibleSubtotal;
            $runningSum = 0;
            $itemsList = $eligibleItems->values();
            $count = $itemsList->count();

            foreach ($itemsList as $idx => $item) {
                $qty = max(1, (int) ($item['quantity'] ?? 1));
                $itemUnitPrice = (float) ($item['final_price'] ?? $item['price'] ?? 0);
                $itemLineTotal = $itemUnitPrice * $qty;

                if ($idx === $count - 1) {
                    $lineDiscount = round($totalDiscountAmount - $runningSum, 2);
                } else {
                    $lineDiscount = round($itemLineTotal * $ratio, 2);
                    $runningSum += $lineDiscount;
                }

                $lineDiscount = max(0, min($lineDiscount, $itemLineTotal));
                $unitDiscount = $qty > 0 ? round($lineDiscount / $qty, 2) : 0;
                $discountedUnitPrice = max(0, $itemUnitPrice - $unitDiscount);

                $pct = ($discountType === 'percentage')
                    ? $discountValue
                    : ($itemUnitPrice > 0 ? round(($unitDiscount / $itemUnitPrice) * 100, 1) : 0);

                $appliedItems[] = [
                    'item_id' => $item['item_id'] ?? $item['id'] ?? null,
                    'item_name' => $item['name'] ?? 'Producto',
                    'quantity' => $qty,
                    'base_price' => $itemUnitPrice,
                    'unit_discount' => $unitDiscount,
                    'discounted_unit_price' => $discountedUnitPrice,
                    'discount_percentage' => $pct,
                    'discount' => $lineDiscount,
                    'total_discount' => $lineDiscount
                ];
            }
        }

        $typeStr = $discountType === 'percentage' ? '%' : ' soles';
        $scopeStr = $applyOnDiscounted === 'exclude' ? ' (solo productos sin descuento previo)' : '';
        $description = "Descuento en carrito: {$discountValue}{$typeStr}{$scopeStr}";

        \Log::info('✅ Cart discount applied successfully', [
            'rule_id' => $rule->id,
            'discount_amount' => $totalDiscountAmount,
            'apply_on_discounted' => $applyOnDiscounted,
            'eligible_subtotal' => $eligibleSubtotal,
            'applied_items_count' => count($appliedItems)
        ]);

        return [
            'amount' => $totalDiscountAmount,
            'applied_items' => $appliedItems,
            'description' => $description
        ];
    }
    /**
     * Aplica promoción compra X lleva Y
     */
    /**
     * Evalúa si el carrito cumple con las condiciones para una regla BXGY (Compra X Lleva Y)
     */
    public function evaluateBuyXGetYConditions(DiscountRule $rule, Collection $cartItems): bool
    {
        $conditions = (array) ($rule->conditions ?? []);
        $actions = (array) ($rule->actions ?? []);

        $buyReqType = $conditions['buy_requirement_type'] ?? 'quantity';
        $buyQuantity = max(1, (int) ($conditions['buy_quantity'] ?? 1));
        $buyAmount = (float) ($conditions['buy_amount'] ?? 0);

        $getItemsFrom = $conditions['get_items_from'] ?? 'same';
        $getQuantity = max(1, (int) ($actions['get_quantity'] ?? $conditions['get_quantity'] ?? 1));

        // Obtener items que califican para la compra (X)
        $buyItems = $this->getBuyItemsForBxgy($cartItems, $conditions);
        if ($buyItems->isEmpty()) {
            return false;
        }

        // Si get_items_from === 'same', se requieren al menos (buy_quantity + get_quantity) unidades
        // en el grupo para que haya al menos 1 unidad para beneficiar con el descuento
        if ($getItemsFrom === 'same') {
            if ($buyReqType === 'quantity') {
                $totalUnitsInPool = (int) $buyItems->sum('quantity');
                return $totalUnitsInPool >= ($buyQuantity + $getQuantity);
            } else {
                $totalUnitsInPool = (int) $buyItems->sum('quantity');
                $totalAmountInPool = $buyItems->sum(function ($ci) use ($rule) {
                    $basePrice = $this->getBuyItemBasePrice((array) $ci, $rule);
                    return $basePrice * (int) ($ci['quantity'] ?? 1);
                });
                return ($totalAmountInPool >= $buyAmount) && ($totalUnitsInPool > 1);
            }
        }

        // Si get_items_from !== 'same' (productos específicos o categorías distintas):
        if ($buyReqType === 'quantity') {
            $totalBuyQty = (int) $buyItems->sum('quantity');
            return $totalBuyQty >= $buyQuantity;
        } else {
            $totalBuyAmount = $buyItems->sum(function ($ci) use ($rule) {
                $basePrice = $this->getBuyItemBasePrice((array) $ci, $rule);
                return $basePrice * (int) ($ci['quantity'] ?? 1);
            });
            return $totalBuyAmount >= $buyAmount;
        }
    }

    /**
     * Obtiene los productos del carrito que califican para la condición de Compra (X) en BXGY
     */
    public function getBuyItemsForBxgy(Collection $cartItems, array $conditions): Collection
    {
        $buyItemsFrom = $conditions['buy_items_from'] ?? 'specific_products';
        if ($buyItemsFrom === 'categories') {
            $categoryIds = (array) ($conditions['buy_category_ids'] ?? $conditions['category_ids'] ?? []);
            $subcategoryIds = (array) ($conditions['buy_subcategory_ids'] ?? $conditions['subcategory_ids'] ?? []);
            return $this->filterCartItemsByCategories($cartItems, $categoryIds, $subcategoryIds);
        }

        // specific_products
        $productIds = (array) ($conditions['buy_product_ids'] ?? $conditions['selected_buy_product_ids'] ?? $conditions['selected_product_ids'] ?? $conditions['product_ids'] ?? []);
        $productIds = array_values(array_filter($productIds));

        if (empty($productIds)) {
            return $cartItems;
        }

        $expandedIds = $this->expandMasterProductIds($productIds);
        return $cartItems->filter(function ($item) use ($expandedIds) {
            $itemId = (string) ($item['item_id'] ?? $item['id'] ?? '');
            return in_array($itemId, array_map('strval', $expandedIds));
        });
    }

    /**
     * Obtiene los productos del carrito que califican para el beneficio de Obtención (Y) en BXGY
     */
    public function getGetItemsForBxgy(Collection $cartItems, array $conditions): Collection
    {
        $getItemsFrom = $conditions['get_items_from'] ?? 'same';
        if ($getItemsFrom === 'same') {
            return $this->getBuyItemsForBxgy($cartItems, $conditions);
        }

        if ($getItemsFrom === 'categories') {
            $categoryIds = (array) ($conditions['get_category_ids'] ?? []);
            $subcategoryIds = (array) ($conditions['get_subcategory_ids'] ?? []);
            return $this->filterCartItemsByCategories($cartItems, $categoryIds, $subcategoryIds);
        }

        // specific_products
        $productIds = (array) ($conditions['get_product_ids'] ?? $conditions['selected_get_product_ids'] ?? $conditions['free_product_ids'] ?? []);
        $productIds = array_values(array_filter($productIds));

        if (empty($productIds)) {
            return collect();
        }

        $expandedIds = $this->expandMasterProductIds($productIds);
        return $cartItems->filter(function ($item) use ($expandedIds) {
            $itemId = (string) ($item['item_id'] ?? $item['id'] ?? '');
            return in_array($itemId, array_map('strval', $expandedIds));
        });
    }

    /**
     * Filtra items del carrito por categorías y subcategorías
     */
    private function filterCartItemsByCategories(Collection $cartItems, array $categoryIds, array $subcategoryIds = []): Collection
    {
        $categoryIds = array_values(array_filter($categoryIds));
        $subcategoryIds = array_values(array_filter($subcategoryIds));

        if (empty($categoryIds) && empty($subcategoryIds)) {
            return $cartItems;
        }

        $categoriesWithSelectedSubcategories = [];
        if (!empty($categoryIds) && !empty($subcategoryIds)) {
            $categoriesWithSelectedSubcategories = \Illuminate\Support\Facades\DB::table('category_sub_category')
                ->whereIn('category_id', $categoryIds)
                ->whereIn('subcategory_id', $subcategoryIds)
                ->pluck('category_id')
                ->unique()
                ->toArray();
        }

        return $cartItems->filter(function ($item) use ($categoryIds, $subcategoryIds, $categoriesWithSelectedSubcategories) {
            $itemId = $item['item_id'] ?? $item['id'] ?? null;
            if (!$itemId) return false;
            $product = Item::find($itemId);
            if (!$product) return false;

            if (!empty($categoryIds)) {
                if (!in_array($product->category_id, $categoryIds)) {
                    return false;
                }
                if (in_array($product->category_id, $categoriesWithSelectedSubcategories)) {
                    $itemSubcategories = $product->subcategories ? $product->subcategories->pluck('id')->toArray() : [];
                    if (empty(array_intersect($itemSubcategories, $subcategoryIds))) {
                        return false;
                    }
                }
            } elseif (!empty($subcategoryIds)) {
                $itemSubcategories = $product->subcategories ? $product->subcategories->pluck('id')->toArray() : [];
                if (empty(array_intersect($itemSubcategories, $subcategoryIds))) {
                    return false;
                }
            }

            return true;
        });
    }

    /**
     * Expande una lista de IDs de productos incluyendo sus variaciones si son productos master
     */
    private function expandMasterProductIds(array $selectedIds): array
    {
        $selectedIds = array_values(array_filter($selectedIds, fn($id) => !empty($id)));
        if (empty($selectedIds)) {
            return [];
        }

        $selectedItems = Item::select(['id', 'is_master', 'agrupador'])->whereIn('id', $selectedIds)->get();
        $masterAgrupadores = [];
        $expandedIds = [];

        foreach ($selectedItems as $item) {
            $expandedIds[$item->id] = true;
            if ($item->is_master && !empty($item->agrupador)) {
                $masterAgrupadores[] = $item->agrupador;
            }
        }

        if (!empty($masterAgrupadores)) {
            $variantIds = Item::whereIn('agrupador', array_unique($masterAgrupadores))->pluck('id');
            foreach ($variantIds as $vId) {
                $expandedIds[$vId] = true;
            }
        }

        return array_values(array_keys($expandedIds));
    }

    /**
     * Aplica promoción compra X lleva Y (BXGY) siguiendo el estándar de Shopify.
     * Soporta 2x1, 3x2, segundo al 50%, regalo de producto Y, etc.
     * En pools compartidos: El cliente paga el de mayor valor y se descuenta el de menor valor.
     */
    private function applyBuyXGetY(DiscountRule $rule, Collection $cartItems, $actions, $conditions, array $alreadyDiscountedItemIds = [])
    {
        $buyReqType = $conditions['buy_requirement_type'] ?? 'quantity';
        $buyQuantity = max(1, (int) ($conditions['buy_quantity'] ?? 1));
        $buyAmount = (float) ($conditions['buy_amount'] ?? 0);

        $getItemsFrom = $conditions['get_items_from'] ?? 'same';
        $getQuantity = max(1, (int) ($actions['get_quantity'] ?? $conditions['get_quantity'] ?? 1));

        $discountValueType = $actions['discount_value_type'] ?? 'free';
        $discountValue = (float) ($actions['discount_value'] ?? ($discountValueType === 'free' ? 100 : 0));
        $maxApplications = !empty($actions['max_applications_per_order']) && (int) $actions['max_applications_per_order'] >= 1
            ? (int) $actions['max_applications_per_order']
            : null;

        $buyPriceBase = in_array($conditions['buy_items_price_base'] ?? '', ['regular_price', 'discounted_price'])
            ? $conditions['buy_items_price_base']
            : 'regular_price';

        $appliedItems = [];
        $suggestedItems = [];
        $totalDiscountAmount = 0;

        if ($getItemsFrom === 'same') {
            // Caso A: Misma bolsa de productos (ej. 2x1, 3x2, 2do al 50% de los mismos artículos)
            $qualifyingItems = $this->getBuyItemsForBxgy($cartItems, $conditions);

            if (!empty($alreadyDiscountedItemIds) && !$rule->combinable) {
                $qualifyingItems = $qualifyingItems->reject(fn($ci) => in_array((string)($ci['item_id'] ?? $ci['id'] ?? ''), $alreadyDiscountedItemIds));
            }

            if ($qualifyingItems->isEmpty()) {
                return ['amount' => 0, 'applied_items' => []];
            }

            // Desglosar en unidades individuales
            $units = [];
            foreach ($qualifyingItems as $ci) {
                $itemId = $ci['item_id'] ?? $ci['id'];
                $regularPrice = (float) ($ci['price'] ?? $ci['final_price'] ?? 0);
                $catalogPrice = (float) ($ci['final_price'] ?? $ci['price'] ?? 0);
                $buyUnitPrice = ($buyPriceBase === 'discounted_price')
                    ? (($catalogPrice > 0) ? $catalogPrice : $regularPrice)
                    : (($regularPrice > 0) ? $regularPrice : $catalogPrice);
                $getUnitPrice = $this->getItemBasePrice((array) $ci, $rule);

                $qty = (int) ($ci['quantity'] ?? 1);
                for ($i = 0; $i < $qty; $i++) {
                    $units[] = [
                        'item_id' => $itemId,
                        'name' => $ci['name'] ?? 'Producto',
                        'image' => $ci['image'] ?? null,
                        'regular_price' => $regularPrice,
                        'catalog_price' => $catalogPrice,
                        'buy_price' => $buyUnitPrice,
                        'get_price' => $getUnitPrice,
                    ];
                }
            }

            $totalUnits = count($units);
            $bundleSize = $buyQuantity + $getQuantity;

            // Calcular número de aplicaciones
            if ($buyReqType === 'quantity') {
                $applications = (int) floor($totalUnits / $bundleSize);
            } else {
                // Por importe: ordenar desc por buy_price y ver cuántos grupos cubren el monto
                usort($units, fn($a, $b) => $b['buy_price'] <=> $a['buy_price']);
                $usedUnits = 0;
                $applications = 0;
                while (($totalUnits - $usedUnits) > $getQuantity) {
                    $groupSum = 0;
                    $groupUnits = 0;
                    while (($usedUnits + $groupUnits) < $totalUnits && $groupSum < $buyAmount) {
                        $groupSum += $units[$usedUnits + $groupUnits]['buy_price'];
                        $groupUnits++;
                    }
                    if ($groupSum >= $buyAmount && (($totalUnits - ($usedUnits + $groupUnits)) >= $getQuantity)) {
                        $applications++;
                        $usedUnits += ($groupUnits + $getQuantity);
                    } else {
                        break;
                    }
                }
            }

            if ($maxApplications !== null) {
                $applications = min($applications, $maxApplications);
            }

            if ($applications <= 0) {
                return ['amount' => 0, 'applied_items' => []];
            }

            // REGLA CLAVE: El cliente paga el de mayor valor y se descuenta el de menor valor.
            // 1. Ordenar todas las unidades calificadas de mayor a menor precio según su buy_price
            usort($units, fn($a, $b) => $b['buy_price'] <=> $a['buy_price']);

            $totalDiscountUnitsCount = $applications * $getQuantity;
            $paidUnitsCount = $applications * $buyQuantity;

            // 2. Asignar roles a cada unidad:
            // - Las primeras $paidUnitsCount (mayor precio del carrito) son PAID (califican la compra)
            // - Las últimas $totalDiscountUnitsCount (menor precio del carrito) son DISCOUNTED (reciben el beneficio)
            // - Las intermedias son LEFTOVER (sobrantes, conservan su precio de catálogo habitual)
            for ($idx = 0; $idx < $totalUnits; $idx++) {
                if ($idx < $paidUnitsCount) {
                    $units[$idx]['role'] = 'paid';
                    $units[$idx]['unit_discount'] = 0;
                    $units[$idx]['discount_percentage'] = 0;
                    $units[$idx]['charged_price'] = ($buyPriceBase === 'regular_price')
                        ? $units[$idx]['regular_price']
                        : $units[$idx]['catalog_price'];
                } elseif ($idx >= ($totalUnits - $totalDiscountUnitsCount)) {
                    $units[$idx]['role'] = 'discounted';
                    $baseGetPrice = $units[$idx]['get_price'];
                    if ($discountValueType === 'free') {
                        $unitDisc = $baseGetPrice;
                        $discPct = 100;
                    } elseif ($discountValueType === 'percentage') {
                        $discPct = max(0, min(100, $discountValue));
                        $unitDisc = round($baseGetPrice * ($discPct / 100), 2);
                    } else {
                        $unitDisc = min($baseGetPrice, round($discountValue, 2));
                        $discPct = $baseGetPrice > 0 ? round(($unitDisc / $baseGetPrice) * 100, 1) : 0;
                    }
                    $units[$idx]['unit_discount'] = $unitDisc;
                    $units[$idx]['discount_percentage'] = $discPct;
                    $units[$idx]['charged_price'] = max(0, round($baseGetPrice - $unitDisc, 2));
                } else {
                    $units[$idx]['role'] = 'leftover';
                    $units[$idx]['unit_discount'] = 0;
                    $units[$idx]['discount_percentage'] = 0;
                    $units[$idx]['charged_price'] = $units[$idx]['catalog_price'];
                }
            }

            // Agrupar por item_id de cada producto participante en el carrito
            foreach ($qualifyingItems as $ci) {
                $itemId = (string) ($ci['item_id'] ?? $ci['id']);
                $qtyInCart = (int) ($ci['quantity'] ?? 1);
                $regularPrice = (float) ($ci['price'] ?? $ci['final_price'] ?? 0);
                $catalogPrice = (float) ($ci['final_price'] ?? $ci['price'] ?? 0);

                $itemUnits = array_values(array_filter($units, fn($u) => (string)$u['item_id'] === $itemId));
                if (empty($itemUnits)) {
                    continue;
                }

                $numPaid = count(array_filter($itemUnits, fn($u) => $u['role'] === 'paid'));
                $numDisc = count(array_filter($itemUnits, fn($u) => $u['role'] === 'discounted'));
                $numLeftover = count(array_filter($itemUnits, fn($u) => $u['role'] === 'leftover'));

                if ($numPaid === 0 && $numDisc === 0) {
                    continue;
                }

                $totalChargedLine = 0;
                foreach ($itemUnits as $u) {
                    $totalChargedLine += $u['charged_price'];
                }

                $regularLineTotal = $qtyInCart * $regularPrice;
                $lineDiscountAmount = max(0, round($regularLineTotal - $totalChargedLine, 2));
                $effectiveUnitPrice = max(0, round($totalChargedLine / $qtyInCart, 2));
                $lineUnitDiscount = round($lineDiscountAmount / $qtyInCart, 2);
                $lineDiscountPct = $regularLineTotal > 0 ? round(($lineDiscountAmount / $regularLineTotal) * 100, 1) : 0;

                // Debe incluirse en applied_items si:
                // 1) Tuvo unidades con descuento ($numDisc > 0), O
                // 2) Tuvo unidades pagadas ($numPaid > 0) y su precio catalogado era menor al regular,
                //    por lo que se le ajustó a regular_price para no acumular la oferta.
                $hasPriceAdjustment = ($buyPriceBase === 'regular_price' && $catalogPrice < $regularPrice && $numPaid > 0);
                if ($numDisc > 0 || $hasPriceAdjustment) {
                    $appliedItems[] = [
                        'item_id' => $itemId,
                        'item_name' => $ci['name'] ?? 'Producto',
                        'quantity' => $qtyInCart,
                        'base_price' => $regularPrice,
                        'unit_discount' => $lineUnitDiscount,
                        'discounted_unit_price' => $effectiveUnitPrice,
                        'original_line_price' => round($regularLineTotal, 2),
                        'discounted_line_price' => round($totalChargedLine, 2),
                        'discount_percentage' => $lineDiscountPct,
                        'total_discount' => $lineDiscountAmount,
                        'discount' => $lineDiscountAmount,
                        'applications' => $applications,
                        'is_qualifying_paid_item' => ($numDisc === 0 && $numPaid > 0),
                    ];
                }
            }

            $discountedUnits = array_values(array_filter($units, fn($u) => $u['role'] === 'discounted'));
            $totalDiscountAmount = array_sum(array_column($discountedUnits, 'unit_discount'));
        } else {
            // Caso B: Productos específicos o Categorías distintas para GET (Beneficio Y)
            $buyItems = $this->getBuyItemsForBxgy($cartItems, $conditions);
            if (!empty($alreadyDiscountedItemIds) && !$rule->combinable) {
                $buyItems = $buyItems->reject(fn($ci) => in_array((string)($ci['item_id'] ?? $ci['id'] ?? ''), $alreadyDiscountedItemIds));
            }

            if ($buyItems->isEmpty()) {
                return ['amount' => 0, 'applied_items' => []];
            }

            // Calcular aplicaciones según X
            if ($buyReqType === 'quantity') {
                $buyCount = (int) $buyItems->sum('quantity');
                $applications = (int) floor($buyCount / $buyQuantity);
            } else {
                $buyAmountInCart = $buyItems->sum(function ($ci) use ($rule) {
                    return $this->getBuyItemBasePrice((array) $ci, $rule) * (int) ($ci['quantity'] ?? 1);
                });
                $applications = (int) floor($buyAmountInCart / $buyAmount);
            }

            if ($maxApplications !== null) {
                $applications = min($applications, $maxApplications);
            }

            if ($applications <= 0) {
                return ['amount' => 0, 'applied_items' => []];
            }

            $maxEligibleGetUnits = $applications * $getQuantity;

            // Obtener items en el carrito que califican para GET
            $getItems = $this->getGetItemsForBxgy($cartItems, $conditions);

            if ($getItems->isEmpty()) {
                // El cliente cumplió la condición de compra pero aún no agregó el producto Y al carrito.
                $targetGetProductIds = (array) ($conditions['get_product_ids'] ?? $conditions['selected_get_product_ids'] ?? []);
                if (!empty($targetGetProductIds)) {
                    $suggestedProds = Item::whereIn('id', array_slice($targetGetProductIds, 0, 3))->get();
                    foreach ($suggestedProds as $sp) {
                        $suggestedItems[] = [
                            'item_id' => $sp->id,
                            'item_name' => $sp->name,
                            'item_image' => $sp->image,
                            'item_price' => $sp->final_price,
                            'suggested_quantity' => $maxEligibleGetUnits,
                            'status' => 'suggestion',
                            'savings' => $discountValueType === 'free' ? ($sp->final_price * $maxEligibleGetUnits) : 0,
                        ];
                    }
                }

                return [
                    'amount' => 0,
                    'applied_items' => [],
                    'suggested_items' => $suggestedItems,
                    'description' => $rule->getReadableDescription(),
                    'promotion_type' => 'buy_x_get_y',
                ];
            }

            // Desglosar unidades GET
            $getUnits = [];
            foreach ($getItems as $gi) {
                $itemId = $gi['item_id'] ?? $gi['id'];
                $basePrice = $this->getItemBasePrice((array) $gi, $rule);
                $qty = (int) ($gi['quantity'] ?? 1);
                for ($i = 0; $i < $qty; $i++) {
                    $getUnits[] = [
                        'item_id' => $itemId,
                        'name' => $gi['name'] ?? 'Producto',
                        'image' => $gi['image'] ?? null,
                        'base_price' => $basePrice,
                    ];
                }
            }

            // Ordenar unidades GET por precio ascendente para favorecer al cliente
            usort($getUnits, fn($a, $b) => $a['base_price'] <=> $b['base_price']);

            $discountedGetUnits = array_slice($getUnits, 0, $maxEligibleGetUnits);

            $itemDiscountMap = [];
            foreach ($discountedGetUnits as $u) {
                $itemId = (string) $u['item_id'];
                $basePrice = $u['base_price'];

                if ($discountValueType === 'free') {
                    $unitDiscount = $basePrice;
                    $discountPct = 100;
                } elseif ($discountValueType === 'percentage') {
                    $discountPct = max(0, min(100, $discountValue));
                    $unitDiscount = round($basePrice * ($discountPct / 100), 2);
                } else {
                    $unitDiscount = min($basePrice, round($discountValue, 2));
                    $discountPct = $basePrice > 0 ? round(($unitDiscount / $basePrice) * 100, 1) : 0;
                }

                if (!isset($itemDiscountMap[$itemId])) {
                    $itemDiscountMap[$itemId] = [
                        'item_id' => $u['item_id'],
                        'item_name' => $u['name'],
                        'base_price' => $basePrice,
                        'discounted_units_count' => 0,
                        'total_discount' => 0,
                        'discount_percentage' => $discountPct,
                        'unit_discount' => $unitDiscount,
                    ];
                }

                $itemDiscountMap[$itemId]['discounted_units_count']++;
                $itemDiscountMap[$itemId]['total_discount'] += $unitDiscount;
                $totalDiscountAmount += $unitDiscount;
            }

            foreach ($itemDiscountMap as $itemId => $map) {
                $baseLine = $map['base_price'] * $map['discounted_units_count'];
                $discLine = max(0, round($baseLine - $map['total_discount'], 2));
                $appliedItems[] = [
                    'item_id' => $map['item_id'],
                    'item_name' => $map['item_name'],
                    'quantity' => $map['discounted_units_count'],
                    'base_price' => $map['base_price'],
                    'unit_discount' => $map['unit_discount'],
                    'discounted_unit_price' => max(0, round($map['base_price'] - $map['unit_discount'], 2)),
                    'original_line_price' => round($baseLine, 2),
                    'discounted_line_price' => $discLine,
                    'discount_percentage' => $map['discount_percentage'],
                    'total_discount' => round($map['total_discount'], 2),
                    'discount' => round($map['total_discount'], 2),
                    'applications' => $applications,
                ];
            }

            // Si buy_items_price_base === 'regular_price', asegurar que los productos calificadores de compra
            // que tenían un descuento previo en catálogo se cobren a su precio normal
            if ($buyPriceBase === 'regular_price') {
                foreach ($buyItems as $bi) {
                    $bItemId = (string) ($bi['item_id'] ?? $bi['id']);
                    $bRegularPrice = (float) ($bi['price'] ?? $bi['final_price'] ?? 0);
                    $bCatalogPrice = (float) ($bi['final_price'] ?? $bi['price'] ?? 0);
                    $bQty = (int) ($bi['quantity'] ?? 1);

                    if ($bCatalogPrice < $bRegularPrice && !isset($itemDiscountMap[$bItemId])) {
                        $bLineTotal = $bRegularPrice * $bQty;
                        $appliedItems[] = [
                            'item_id' => $bItemId,
                            'item_name' => $bi['name'] ?? 'Producto',
                            'quantity' => $bQty,
                            'base_price' => $bRegularPrice,
                            'unit_discount' => 0,
                            'discounted_unit_price' => $bRegularPrice,
                            'original_line_price' => round($bLineTotal, 2),
                            'discounted_line_price' => round($bLineTotal, 2),
                            'discount_percentage' => 0,
                            'total_discount' => 0,
                            'discount' => 0,
                            'applications' => $applications,
                            'is_qualifying_paid_item' => true,
                        ];
                    }
                }
            }
        }

        $description = $rule->getReadableDescription();

        return [
            'amount' => round($totalDiscountAmount, 2),
            'applied_items' => $appliedItems,
            'suggested_items' => $suggestedItems,
            'description' => $description,
            'promotion_type' => 'buy_x_get_y',
            'applications' => $applications ?? 1,
        ];
    }

    /**
     * Resuelve y unifica los niveles (tiers) de una regla de descuento escalonado.
     * Combina conditions['tiers'] (min_quantity, max_quantity) con actions['tier_discounts'] (discount_value, discount_type).
     */
    public function resolveTieredDiscountTiers(DiscountRule $rule): array
    {
        $conditions = (array) ($rule->conditions ?? []);
        $actions = (array) ($rule->actions ?? []);

        // Si actions['tiers'] ya tiene discount_value
        if (!empty($actions['tiers']) && is_array($actions['tiers'])) {
            $hasDiscount = false;
            foreach ($actions['tiers'] as $t) {
                if (isset($t['discount_value'])) {
                    $hasDiscount = true;
                    break;
                }
            }
            if ($hasDiscount) {
                return $this->normalizeTiersArray($actions['tiers']);
            }
        }

        // Si conditions['tiers'] ya tiene discount_value
        if (!empty($conditions['tiers']) && is_array($conditions['tiers'])) {
            $hasDiscount = false;
            foreach ($conditions['tiers'] as $t) {
                if (isset($t['discount_value'])) {
                    $hasDiscount = true;
                    break;
                }
            }
            if ($hasDiscount) {
                return $this->normalizeTiersArray($conditions['tiers']);
            }
        }

        $conditionTiers = array_values((array) ($conditions['tiers'] ?? []));
        $tierDiscounts = array_values((array) ($actions['tier_discounts'] ?? $actions['tiers'] ?? []));

        $resolved = [];
        $count = max(count($conditionTiers), count($tierDiscounts));

        for ($i = 0; $i < $count; $i++) {
            $cTier = (array) ($conditionTiers[$i] ?? []);
            $aTier = (array) ($tierDiscounts[$i] ?? []);

            $merged = array_merge($cTier, $aTier);
            if (!empty($merged)) {
                $resolved[] = $merged;
            }
        }

        return $this->normalizeTiersArray($resolved);
    }

    /**
     * Normaliza un array de tiers garantizando tipos numéricos correctos y orden ascendente por min_quantity.
     */
    private function normalizeTiersArray(array $tiers): array
    {
        $normalized = [];
        foreach ($tiers as $tier) {
            $minQty = isset($tier['min_quantity']) && is_numeric($tier['min_quantity'])
                ? max(1, (int) $tier['min_quantity'])
                : 1;
            $maxQty = isset($tier['max_quantity']) && is_numeric($tier['max_quantity'])
                ? max($minQty, (int) $tier['max_quantity'])
                : null;
            $discType = in_array($tier['discount_type'] ?? '', ['percentage', 'fixed'])
                ? $tier['discount_type']
                : 'percentage';
            $discVal = isset($tier['discount_value']) && is_numeric($tier['discount_value'])
                ? max(0, (float) $tier['discount_value'])
                : 0;
            $maxDiscount = isset($tier['max_discount']) && is_numeric($tier['max_discount'])
                ? (float) $tier['max_discount']
                : null;

            $normalized[] = [
                'min_quantity' => $minQty,
                'max_quantity' => $maxQty,
                'discount_type' => $discType,
                'discount_value' => $discVal,
                'max_discount' => $maxDiscount,
            ];
        }

        usort($normalized, function ($a, $b) {
            return ($a['min_quantity'] ?? 0) <=> ($b['min_quantity'] ?? 0);
        });

        return $normalized;
    }

    /**
     * Encuentra el tier correspondiente para una cantidad dada.
     * Prioriza rangos cerrados [min, max] y luego el mayor min alcanzado.
     */
    public function findMatchingTier(array $tiers, int $quantity): ?array
    {
        if (empty($tiers) || $quantity <= 0) {
            return null;
        }

        // 1. Prioridad 1: Coincidencia de rango cerrado [min_quantity, max_quantity]
        foreach ($tiers as $tier) {
            $min = (int) ($tier['min_quantity'] ?? 0);
            $max = isset($tier['max_quantity']) && $tier['max_quantity'] !== null ? (int) $tier['max_quantity'] : null;

            if ($max !== null && $quantity >= $min && $quantity <= $max) {
                return $tier;
            }
        }

        // 2. Prioridad 2: Si no coincidió ningún rango cerrado, seleccionar el tier calificado con mayor min_quantity
        $matched = null;
        foreach ($tiers as $tier) {
            $min = (int) ($tier['min_quantity'] ?? 0);
            if ($quantity >= $min) {
                if ($matched === null || $min >= (int) ($matched['min_quantity'] ?? 0)) {
                    $matched = $tier;
                }
            }
        }

        return $matched;
    }

    /**
     * Aplica descuento escalonado por producto independiente.
     * Cada producto seleccionado (o producto maestro con todas sus variaciones consolidadas)
     * se evalúa por separado para alcanzar los niveles de cantidad requeridos.
     */
    private function applyTieredDiscount(DiscountRule $rule, Collection $cartItems, $actions, $conditions)
    {
        $tiers = $this->resolveTieredDiscountTiers($rule);
        if (empty($tiers)) {
            \Log::info('❌ Tiered discount: no valid tiers found');
            return ['amount' => 0, 'applied_items' => []];
        }

        $applicableItems = $this->getApplicableItemsForQuantityDiscount($cartItems, (array) ($conditions ?? []));
        if ($applicableItems->isEmpty()) {
            \Log::info('❌ Tiered discount: no applicable items in cart');
            return ['amount' => 0, 'applied_items' => []];
        }

        $applicableItemIds = $applicableItems->pluck('item_id')->filter()->unique()->toArray();
        $dbItems = Item::select(['id', 'name', 'is_master', 'agrupador'])->whereIn('id', $applicableItemIds)->get()->keyBy('id');

        // Agrupar items por producto lógico (agrupador para masters y sus variaciones, o item_id para productos simples)
        $groupedItems = [];
        foreach ($applicableItems as $item) {
            $itemId = $item['item_id'] ?? $item['id'] ?? null;
            $dbItem = $dbItems->get($itemId);
            $groupKey = (!empty($dbItem?->agrupador)) ? 'agrupador:' . $dbItem->agrupador : 'item:' . $itemId;
            $groupedItems[$groupKey][] = $item;
        }

        $totalDiscount = 0;
        $appliedItems = [];
        $appliedTiersDescriptions = [];

        foreach ($groupedItems as $groupKey => $groupCartItems) {
            $groupQty = 0;
            foreach ($groupCartItems as $gItem) {
                $groupQty += (int) ($gItem['quantity'] ?? 1);
            }

            $appliedTier = $this->findMatchingTier($tiers, $groupQty);
            if (!$appliedTier) {
                continue;
            }

            $discType = $appliedTier['discount_type'] ?? 'percentage';
            $discVal = (float) ($appliedTier['discount_value'] ?? 0);
            $maxTierDisc = (isset($appliedTier['max_discount']) && $appliedTier['max_discount'] > 0)
                ? (float) $appliedTier['max_discount']
                : null;

            $groupDiscount = 0;
            $groupApplied = [];

            foreach ($groupCartItems as $item) {
                $itemQty = (int) ($item['quantity'] ?? 1);
                $basePrice = $this->getItemBasePrice((array) $item, $rule);

                if ($discType === 'percentage') {
                    $unitDiscount = round($basePrice * ($discVal / 100), 2);
                } else {
                    $unitDiscount = min($basePrice, $discVal);
                }

                $lineDiscount = round($unitDiscount * $itemQty, 2);
                $discountedUnitPrice = max(0, round($basePrice - $unitDiscount, 2));
                $pct = ($basePrice > 0) ? round(($unitDiscount / $basePrice) * 100, 1) : 0;

                $groupDiscount += $lineDiscount;

                $groupApplied[] = [
                    'item_id' => $item['item_id'] ?? $item['id'] ?? null,
                    'item_name' => $item['name'] ?? 'Producto',
                    'quantity' => $itemQty,
                    'base_price' => $basePrice,
                    'unit_discount' => $unitDiscount,
                    'discounted_unit_price' => $discountedUnitPrice,
                    'discount_percentage' => $pct,
                    'discount' => $lineDiscount,
                    'total_discount' => $lineDiscount,
                    'tier_applied' => $appliedTier['min_quantity'] ?? null,
                ];
            }

            // Aplicar max_discount al grupo si fue configurado
            if ($maxTierDisc !== null && $groupDiscount > $maxTierDisc) {
                $ratio = $maxTierDisc / $groupDiscount;
                $groupDiscount = $maxTierDisc;
                foreach ($groupApplied as &$gApp) {
                    $gApp['total_discount'] = round($gApp['total_discount'] * $ratio, 2);
                    $gApp['discount'] = $gApp['total_discount'];
                    $gApp['unit_discount'] = $gApp['quantity'] > 0 ? round($gApp['total_discount'] / $gApp['quantity'], 2) : 0;
                    $gApp['discounted_unit_price'] = max(0, round($gApp['base_price'] - $gApp['unit_discount'], 2));
                }
                unset($gApp);
            }

            $totalDiscount += $groupDiscount;
            foreach ($groupApplied as $gApp) {
                $appliedItems[] = $gApp;
            }

            $unitStr = ($discType === 'percentage' ? '%' : ' soles');
            $maxText = isset($appliedTier['max_quantity']) && $appliedTier['max_quantity'] !== null
                ? " a {$appliedTier['max_quantity']}"
                : '+';
            $appliedTiersDescriptions[] = "{$groupQty} uds ({$discVal}{$unitStr})";
        }

        if (empty($appliedItems) || $totalDiscount <= 0) {
            \Log::info('❌ Tiered discount: no products reached qualifying tier');
            return [
                'amount' => 0,
                'applied_items' => [],
                'description' => 'Sin descuento escalonado aplicable'
            ];
        }

        $description = "Descuento escalonado: " . implode(', ', array_unique($appliedTiersDescriptions));

        \Log::info('✅ Tiered discount applied successfully', [
            'rule_id' => $rule->id,
            'total_discount' => $totalDiscount,
            'applied_items_count' => count($appliedItems)
        ]);

        return [
            'amount' => round($totalDiscount, 2),
            'applied_items' => $appliedItems,
            'description' => $description,
            'tier_applied' => null
        ];
    }

    /**
     * Aplica descuento por paquete/bundle (soporta productos maestros y simples)
     */
    private function applyBundleDiscount(DiscountRule $rule, Collection $cartItems, $actions, $conditions)
    {
        $groups = $this->getBundleProductGroups($rule);
        $minQuantityEach = max(1, (int) ($conditions['min_quantity_each'] ?? 1));

        if (empty($groups) || count($groups) < 2) {
            return ['amount' => 0, 'applied_items' => []];
        }

        // Calcular cuántos bundles completos se pueden formar
        $maxBundles = PHP_INT_MAX;
        $groupAvailable = [];

        foreach ($groups as $idx => $group) {
            $matchingIds = array_map('strval', $group['matching_ids'] ?? [$group['item_id'] ?? '']);
            $groupItems = $cartItems->filter(fn($ci) => in_array((string)($ci['item_id'] ?? ''), $matchingIds));
            $totalQty = (int) $groupItems->sum('quantity');
            $possibleBundles = (int) floor($totalQty / $minQuantityEach);
            $maxBundles = min($maxBundles, $possibleBundles);

            $groupAvailable[$idx] = [
                'group' => $group,
                'items' => $groupItems,
                'total_qty' => $totalQty
            ];
        }

        if ($maxBundles <= 0 || $maxBundles === PHP_INT_MAX) {
            return ['amount' => 0, 'applied_items' => []];
        }

        $discountType = $actions['discount_type'] ?? 'percentage';
        $discountValue = (float) ($actions['discount_value'] ?? 0);

        // Seleccionar exactamente las unidades que entran en los bundles
        $selectedBundleUnits = [];
        $bundleItemsTotalBase = 0;

        foreach ($groupAvailable as $gInfo) {
            $neededUnits = $minQuantityEach * $maxBundles;
            $remainingNeeded = $neededUnits;

            foreach ($gInfo['items'] as $cItem) {
                if ($remainingNeeded <= 0) break;
                $itemQty = (int) ($cItem['quantity'] ?? 1);
                $take = min($itemQty, $remainingNeeded);
                $basePrice = $this->getItemBasePrice((array) $cItem, $rule);

                $selectedBundleUnits[] = [
                    'item_id' => $cItem['item_id'],
                    'item_name' => $cItem['name'] ?? 'Producto',
                    'quantity' => $take,
                    'base_price' => $basePrice,
                ];

                $bundleItemsTotalBase += ($basePrice * $take);
                $remainingNeeded -= $take;
            }
        }

        $appliedItems = [];
        $totalDiscount = 0;

        if ($discountType === 'percentage') {
            $discountPct = max(0, min(100, $discountValue));
            foreach ($selectedBundleUnits as $unitInfo) {
                $basePrice = $unitInfo['base_price'];
                $qty = $unitInfo['quantity'];
                $unitDiscount = round($basePrice * ($discountPct / 100), 2);
                $lineDiscount = round($unitDiscount * $qty, 2);
                $discountedUnitPrice = max(0, round($basePrice - $unitDiscount, 2));

                $totalDiscount += $lineDiscount;

                $appliedItems[] = [
                    'item_id' => $unitInfo['item_id'],
                    'item_name' => $unitInfo['item_name'],
                    'quantity' => $qty,
                    'base_price' => $basePrice,
                    'unit_discount' => $unitDiscount,
                    'discounted_unit_price' => $discountedUnitPrice,
                    'discount_percentage' => $discountPct,
                    'total_discount' => $lineDiscount,
                    'discount' => $lineDiscount,
                    'bundle_count' => $maxBundles
                ];
            }
        } else {
            // fixed: Monto fijo aplicado al paquete
            $totalFixedDiscount = min($bundleItemsTotalBase, round($discountValue * $maxBundles, 2));
            $totalDiscount = $totalFixedDiscount;
            $effectiveRatio = $bundleItemsTotalBase > 0 ? ($totalFixedDiscount / $bundleItemsTotalBase) : 0;

            foreach ($selectedBundleUnits as $unitInfo) {
                $basePrice = $unitInfo['base_price'];
                $qty = $unitInfo['quantity'];
                $unitDiscount = round($basePrice * $effectiveRatio, 2);
                $lineDiscount = round($unitDiscount * $qty, 2);
                $discountedUnitPrice = max(0, round($basePrice - $unitDiscount, 2));

                $appliedItems[] = [
                    'item_id' => $unitInfo['item_id'],
                    'item_name' => $unitInfo['item_name'],
                    'quantity' => $qty,
                    'base_price' => $basePrice,
                    'unit_discount' => $unitDiscount,
                    'discounted_unit_price' => $discountedUnitPrice,
                    'discount_percentage' => round($effectiveRatio * 100, 1),
                    'total_discount' => $lineDiscount,
                    'discount' => $lineDiscount,
                    'bundle_count' => $maxBundles
                ];
            }
        }

        $description = $discountType === 'percentage'
            ? "Descuento por paquete ({$maxBundles} " . ($maxBundles > 1 ? 'paquetes' : 'paquete') . "): {$discountValue}% desc."
            : "Descuento por paquete ({$maxBundles} " . ($maxBundles > 1 ? 'paquetes' : 'paquete') . "): S/ " . number_format($totalDiscount, 2) . " desc.";

        return [
            'amount' => round($totalDiscount, 2),
            'applied_items' => $appliedItems,
            'description' => $description,
            'bundle_count' => $maxBundles,
            'bundle_value' => round($bundleItemsTotalBase, 2)
        ];
    }

    /**
     * Obtiene los grupos de productos requeridos para un bundle (con sus IDs coincidentes)
     */
    public function getBundleProductGroups(DiscountRule $rule): array
    {
        $conditions = $rule->conditions ?? [];
        if (!empty($conditions['required_product_groups']) && is_array($conditions['required_product_groups'])) {
            return $conditions['required_product_groups'];
        }

        $requiredIds = (array) ($conditions['required_products'] ?? $conditions['selected_product_ids'] ?? $conditions['product_ids'] ?? []);
        $requiredIds = array_values(array_filter($requiredIds, fn($id) => !empty($id)));

        if (empty($requiredIds)) {
            return [];
        }

        $items = Item::select(['id', 'name', 'is_master', 'agrupador'])->whereIn('id', $requiredIds)->get();
        $masterAgrupadores = [];
        $groups = [];

        foreach ($items as $item) {
            if ($item->is_master && !empty($item->agrupador)) {
                $masterAgrupadores[] = $item->agrupador;
            }
            $groups[] = [
                'item_id' => $item->id,
                'name' => $item->name,
                'is_master' => (bool) $item->is_master,
                'agrupador' => $item->agrupador,
                'matching_ids' => [$item->id],
            ];
        }

        if (!empty($masterAgrupadores)) {
            $variants = Item::select(['id', 'agrupador'])->whereIn('agrupador', array_unique($masterAgrupadores))->where('is_master', false)->get();
            $groupedVariants = [];
            foreach ($variants as $v) {
                $groupedVariants[$v->agrupador][] = $v->id;
            }
            foreach ($groups as &$grp) {
                if ($grp['is_master'] && !empty($grp['agrupador']) && isset($groupedVariants[$grp['agrupador']])) {
                    $grp['matching_ids'] = array_values(array_unique(array_merge($grp['matching_ids'], $groupedVariants[$grp['agrupador']])));
                }
            }
            unset($grp);
        }

        return $groups;
    }

    /**
     * Determina si un item del carrito NO tiene descuento previo (ni de oferta ni de reglas anteriores)
     */
    public function isItemWithoutPreviousDiscount(array $item, array $alreadyDiscountedItemIds = []): bool
    {
        $itemId = (string) ($item['item_id'] ?? $item['id'] ?? '');
        if (!empty($alreadyDiscountedItemIds) && in_array($itemId, $alreadyDiscountedItemIds)) {
            return false;
        }

        if (isset($item['discount']) && (float) $item['discount'] > 0) {
            return false;
        }

        $regularPrice = (float) ($item['price'] ?? 0);
        $finalPrice = (float) ($item['final_price'] ?? $regularPrice);
        if ($regularPrice > 0 && $finalPrice > 0 && ($regularPrice - $finalPrice) > 0.009) {
            return false;
        }

        return true;
    }

    /**
     * Obtiene el precio base para los items calificadores de compra en BXGY
     * según la opción buy_items_price_base de la regla (regular_price vs discounted_price)
     */
    public function getBuyItemBasePrice(array $item, DiscountRule $rule): float
    {
        $buyPriceBase = $rule->conditions['buy_items_price_base'] ?? 'regular_price';
        $regularPrice = (float) ($item['price'] ?? 0);
        $finalPrice = (float) ($item['final_price'] ?? $item['price'] ?? 0);

        if ($buyPriceBase === 'discounted_price') {
            return ($finalPrice > 0) ? $finalPrice : $regularPrice;
        }

        // Por defecto: 'regular_price'
        return ($regularPrice > 0) ? $regularPrice : $finalPrice;
    }

    /**
     * Obtiene el precio base del item según la opción apply_on_price de la regla (regular_price vs discounted_price)
     */
    public function getItemBasePrice(array $item, DiscountRule $rule): float
    {
        $applyOnPrice = $rule->conditions['apply_on_price'] ?? 'regular_price';
        $regularPrice = (float) ($item['price'] ?? 0);
        $finalPrice = (float) ($item['final_price'] ?? $item['price'] ?? 0);

        if ($applyOnPrice === 'discounted_price') {
            return ($finalPrice > 0) ? $finalPrice : $regularPrice;
        }

        // Por defecto: 'regular_price'
        return ($regularPrice > 0) ? $regularPrice : $finalPrice;
    }

    /**
     * Decora los items del carrito con el descuento asignado por las reglas aplicadas
     */
    private function decorateCartItemsWithDiscounts(Collection $cartItems, array $appliedDiscounts): array
    {
        $itemDiscounts = [];
        foreach ($appliedDiscounts as $discount) {
            $appliedItems = $discount['applied_items'] ?? [];
            foreach ($appliedItems as $appItem) {
                $itemId = (string) ($appItem['item_id'] ?? '');
                if (!$itemId) continue;
                if (!isset($itemDiscounts[$itemId])) {
                    $itemDiscounts[$itemId] = [
                        'discount_amount' => 0,
                        'unit_discount' => 0,
                        'discount_percentage' => 0,
                        'discounted_unit_price' => null,
                        'rules' => [],
                    ];
                }
                $itemDiscounts[$itemId]['discount_amount'] += (float) ($appItem['total_discount'] ?? $appItem['discount'] ?? 0);
                $itemDiscounts[$itemId]['unit_discount'] += (float) ($appItem['unit_discount'] ?? 0);
                if (isset($appItem['base_price'])) {
                    $itemDiscounts[$itemId]['base_price'] = (float) $appItem['base_price'];
                }
                if (!empty($appItem['discount_percentage'])) {
                    $itemDiscounts[$itemId]['discount_percentage'] = max($itemDiscounts[$itemId]['discount_percentage'], (float) $appItem['discount_percentage']);
                }
                if (isset($appItem['discounted_unit_price'])) {
                    $itemDiscounts[$itemId]['discounted_unit_price'] = (float) $appItem['discounted_unit_price'];
                }
                if (isset($appItem['discounted_line_price'])) {
                    $itemDiscounts[$itemId]['discounted_line_price'] = (float) $appItem['discounted_line_price'];
                }
                if (isset($appItem['original_line_price'])) {
                    $itemDiscounts[$itemId]['original_line_price'] = (float) $appItem['original_line_price'];
                }
                if (!empty($appItem['is_qualifying_paid_item'])) {
                    $itemDiscounts[$itemId]['is_qualifying_paid_item'] = true;
                }
                $itemDiscounts[$itemId]['rules'][] = [
                    'rule_id' => $discount['rule_id'] ?? null,
                    'rule_name' => $discount['rule_name'] ?? '',
                    'rule_type' => $discount['rule_type'] ?? '',
                    'description' => $discount['description'] ?? '',
                ];
            }
        }

        $result = [];
        foreach ($cartItems as $cItem) {
            $cItemArr = is_array($cItem) ? $cItem : (array) $cItem;
            $itemId = (string) ($cItemArr['item_id'] ?? $cItemArr['id'] ?? '');
            if (isset($itemDiscounts[$itemId])) {
                $d = $itemDiscounts[$itemId];
                $qty = max(1, (int) ($cItemArr['quantity'] ?? 1));
                $regularPrice = isset($d['base_price'])
                    ? (float) $d['base_price']
                    : (float) ($cItemArr['price'] ?? $cItemArr['final_price'] ?? 0);
                $lineTotal = isset($d['original_line_price'])
                    ? (float) $d['original_line_price']
                    : ($regularPrice * $qty);
                $lineDiscount = min($lineTotal, (float) $d['discount_amount']);
                $discountedLineTotal = isset($d['discounted_line_price'])
                    ? (float) $d['discounted_line_price']
                    : max(0, round($lineTotal - $lineDiscount, 2));
                $unitDiscount = round($lineDiscount / $qty, 4);
                $discountedUnitPrice = max(0, round($discountedLineTotal / $qty, 2));
                $pct = isset($d['discount_percentage'])
                    ? (float) $d['discount_percentage']
                    : ($lineTotal > 0 ? round(($lineDiscount / $lineTotal) * 100, 1) : 0);

                $cItemArr['has_rule_discount'] = true;
                $cItemArr['discount_amount'] = round($lineDiscount, 2);
                $cItemArr['unit_discount'] = round($unitDiscount, 2);
                $cItemArr['original_unit_price'] = $regularPrice;
                $cItemArr['original_line_price'] = round($lineTotal, 2);
                $cItemArr['discounted_line_price'] = round($discountedLineTotal, 2);
                $cItemArr['discounted_unit_price'] = round($discountedUnitPrice, 2);
                $cItemArr['discount_percentage'] = $pct;
                $cItemArr['is_qualifying_paid_item'] = !empty($d['is_qualifying_paid_item']);
                $cItemArr['discount_rules'] = $d['rules'];
                $cItemArr['discount_rule_name'] = $d['rules'][0]['rule_name'] ?? '';
                $cItemArr['discount_rule_type'] = $d['rules'][0]['rule_type'] ?? '';
            } else {
                $cItemArr['has_rule_discount'] = false;
            }
            $result[] = $cItemArr;
        }

        return $result;
    }

    /**
     * Registra el uso de una regla de descuento
     */
    public function recordRuleUsage($ruleId, $saleId, $customerEmail, $discountAmount, $appliedItems = [])
    {
        DiscountRuleUsage::create([
            'discount_rule_id' => $ruleId,
            'sale_id' => $saleId,
            'customer_email' => $customerEmail,
            'discount_amount' => $discountAmount,
            'applied_items' => $appliedItems
        ]);

        // Incrementar contador de uso de la regla
        $rule = DiscountRule::find($ruleId);
        if ($rule) {
            $rule->incrementUsage();
        }
    }
}
