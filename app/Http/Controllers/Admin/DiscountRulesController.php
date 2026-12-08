<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\DiscountRule;
use App\Models\Item;
use App\Models\Category;
use App\Models\SubCategory;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Str;
use App\Services\DiscountRuleService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class DiscountRulesController extends BasicController
{
    public $reactView = 'Admin/DiscountRules';
    public $model = DiscountRule::class;

    public function setReactViewProperties(Request $request)
    {
        $categories = Category::where('status', 1)->get();
        $products = Item::select('id', 'name')->where('visible', 1)->get();

        return [
            'categories' => $categories,
            'products' => $products
        ];
    }

    public function setPaginationInstance(Request $request, string $model)
    {
        return $model::query()->orderBy('priority', 'desc')->orderBy('created_at', 'asc');
    }
    public function beforeSave(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'rule_type' => 'required|in:quantity_discount,tiered_discount,cart_discount,buy_x_get_y,bundle_discount',
            'active' => 'boolean',
            'priority' => 'integer|min:0',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after:starts_at',
            'usage_limit' => 'nullable|integer|min:1',
            'usage_limit_per_customer' => 'nullable|integer|min:1',
            'conditions' => 'nullable|array',
            'actions' => 'nullable|array',
            'combinable' => 'boolean',
            'stop_further_rules' => 'boolean'
        ]);

        // Asegurar que conditions y actions sean arrays válidos
        $data = $request->all();
        $data['conditions'] = $data['conditions'] ?? [];
        $data['actions'] = $data['actions'] ?? [];

        // Para quantity_discount y tiered_discount: si se seleccionaron productos masters, expandir para incluir sus variaciones
        if (in_array($data['rule_type'], ['quantity_discount', 'tiered_discount'])) {
            $selectedIds = (array) ($data['conditions']['selected_product_ids'] ?? $data['conditions']['product_ids'] ?? []);
            $selectedIds = array_values(array_filter($selectedIds, fn($id) => !empty($id)));

            if (empty($selectedIds)) {
                $data['conditions']['selected_product_ids'] = [];
                $data['conditions']['product_ids'] = [];
            } else {
                $expandedIds = $this->expandMasterProductIds($selectedIds);
                $data['conditions']['selected_product_ids'] = $selectedIds;
                $data['conditions']['product_ids'] = $expandedIds;
            }
        }

        // Para buy_x_get_y: sanitizar condiciones y acciones estilo Shopify BXGY
        if ($data['rule_type'] === 'buy_x_get_y') {
            $buyReqType = in_array($data['conditions']['buy_requirement_type'] ?? '', ['quantity', 'amount'])
                ? $data['conditions']['buy_requirement_type']
                : 'quantity';
            $data['conditions']['buy_requirement_type'] = $buyReqType;

            if ($buyReqType === 'amount') {
                $data['conditions']['buy_amount'] = max(0.01, (float) ($data['conditions']['buy_amount'] ?? 1));
            } else {
                $data['conditions']['buy_quantity'] = max(1, (int) ($data['conditions']['buy_quantity'] ?? 1));
            }

            $buyItemsFrom = in_array($data['conditions']['buy_items_from'] ?? '', ['specific_products', 'categories'])
                ? $data['conditions']['buy_items_from']
                : 'specific_products';
            $data['conditions']['buy_items_from'] = $buyItemsFrom;

            if ($buyItemsFrom === 'specific_products') {
                $buyProductIds = (array) ($data['conditions']['buy_product_ids'] ?? $data['conditions']['selected_buy_product_ids'] ?? $data['conditions']['selected_product_ids'] ?? $data['conditions']['product_ids'] ?? []);
                $buyProductIds = array_values(array_filter($buyProductIds, fn($id) => !empty($id)));
                $expandedBuyIds = $this->expandMasterProductIds($buyProductIds);
                $data['conditions']['selected_buy_product_ids'] = $buyProductIds;
                $data['conditions']['buy_product_ids'] = $expandedBuyIds;
                $data['conditions']['selected_product_ids'] = $buyProductIds;
                $data['conditions']['product_ids'] = $expandedBuyIds;
            } else {
                $data['conditions']['buy_category_ids'] = array_values(array_filter((array) ($data['conditions']['buy_category_ids'] ?? $data['conditions']['category_ids'] ?? [])));
                $data['conditions']['buy_subcategory_ids'] = array_values(array_filter((array) ($data['conditions']['buy_subcategory_ids'] ?? $data['conditions']['subcategory_ids'] ?? [])));
            }

            // Beneficio Y
            $getQuantity = max(1, (int) ($data['conditions']['get_quantity'] ?? $data['actions']['get_quantity'] ?? 1));
            $data['conditions']['get_quantity'] = $getQuantity;
            $data['actions']['get_quantity'] = $getQuantity;

            $getItemsFrom = in_array($data['conditions']['get_items_from'] ?? '', ['same', 'specific_products', 'categories'])
                ? $data['conditions']['get_items_from']
                : 'same';
            $data['conditions']['get_items_from'] = $getItemsFrom;

            if ($getItemsFrom === 'specific_products') {
                $getProductIds = (array) ($data['conditions']['get_product_ids'] ?? $data['conditions']['selected_get_product_ids'] ?? $data['actions']['free_product_ids'] ?? []);
                $getProductIds = array_values(array_filter($getProductIds, fn($id) => !empty($id)));
                $expandedGetIds = $this->expandMasterProductIds($getProductIds);
                $data['conditions']['selected_get_product_ids'] = $getProductIds;
                $data['conditions']['get_product_ids'] = $expandedGetIds;
                $data['actions']['free_product_ids'] = $expandedGetIds;
            } elseif ($getItemsFrom === 'categories') {
                $data['conditions']['get_category_ids'] = array_values(array_filter((array) ($data['conditions']['get_category_ids'] ?? [])));
                $data['conditions']['get_subcategory_ids'] = array_values(array_filter((array) ($data['conditions']['get_subcategory_ids'] ?? [])));
            }

            // Valor descontado
            $discountValueType = in_array($data['actions']['discount_value_type'] ?? '', ['free', 'percentage', 'fixed_amount'])
                ? $data['actions']['discount_value_type']
                : 'free';
            $data['actions']['discount_value_type'] = $discountValueType;

            if ($discountValueType === 'free') {
                $data['actions']['discount_type'] = 'percentage';
                $data['actions']['discount_value'] = 100;
            } elseif ($discountValueType === 'percentage') {
                $data['actions']['discount_type'] = 'percentage';
                $data['actions']['discount_value'] = max(0, min(100, (float) ($data['actions']['discount_value'] ?? 0)));
            } else {
                $data['actions']['discount_type'] = 'fixed';
                $data['actions']['discount_value'] = max(0, (float) ($data['actions']['discount_value'] ?? 0));
            }

            // Base de precio para items que califican la compra (no descontados): regular_price o discounted_price
            $buyPriceBase = in_array($data['conditions']['buy_items_price_base'] ?? '', ['regular_price', 'discounted_price'])
                ? $data['conditions']['buy_items_price_base']
                : 'regular_price';
            $data['conditions']['buy_items_price_base'] = $buyPriceBase;

            // Máximo de aplicaciones por pedido
            $maxApps = $data['actions']['max_applications_per_order'] ?? null;
            if ($maxApps !== null && $maxApps !== '' && is_numeric($maxApps) && (int) $maxApps >= 1) {
                $data['actions']['max_applications_per_order'] = (int) $maxApps;
            } else {
                $data['actions']['max_applications_per_order'] = null;
            }
        }

        // Para bundle_discount: soportar productos maestros y simples en los grupos requeridos
        if ($data['rule_type'] === 'bundle_discount') {
            $requiredIds = (array) ($data['conditions']['required_products'] ?? $data['conditions']['selected_product_ids'] ?? $data['conditions']['product_ids'] ?? []);
            $requiredIds = array_values(array_filter($requiredIds, fn($id) => !empty($id)));

            $selectedItems = Item::select(['id', 'name', 'is_master', 'agrupador'])->whereIn('id', $requiredIds)->get();
            $requiredGroups = [];
            $expandedIds = [];
            $masterAgrupadores = [];

            foreach ($selectedItems as $item) {
                $matchingIds = [$item->id];
                if ($item->is_master && !empty($item->agrupador)) {
                    $masterAgrupadores[] = $item->agrupador;
                }
                $requiredGroups[] = [
                    'item_id' => $item->id,
                    'name' => $item->name,
                    'is_master' => (bool) $item->is_master,
                    'agrupador' => $item->agrupador,
                    'matching_ids' => $matchingIds,
                ];
                $expandedIds[$item->id] = true;
            }

            if (!empty($masterAgrupadores)) {
                $variants = Item::select(['id', 'agrupador'])->whereIn('agrupador', array_unique($masterAgrupadores))->where('is_master', false)->get();
                $groupedVariants = [];
                foreach ($variants as $v) {
                    $groupedVariants[$v->agrupador][] = $v->id;
                    $expandedIds[$v->id] = true;
                }
                foreach ($requiredGroups as &$grp) {
                    if ($grp['is_master'] && !empty($grp['agrupador']) && isset($groupedVariants[$grp['agrupador']])) {
                        $grp['matching_ids'] = array_values(array_unique(array_merge($grp['matching_ids'], $groupedVariants[$grp['agrupador']])));
                    }
                }
                unset($grp);
            }

            $data['conditions']['required_products'] = $requiredIds;
            $data['conditions']['selected_product_ids'] = $requiredIds;
            $data['conditions']['product_ids'] = array_values(array_keys($expandedIds));
            $data['conditions']['required_product_groups'] = $requiredGroups;
            $data['conditions']['min_quantity_each'] = max(1, (int) ($data['conditions']['min_quantity_each'] ?? 1));

            $data['actions']['discount_type'] = in_array($data['actions']['discount_type'] ?? '', ['percentage', 'fixed'])
                ? $data['actions']['discount_type']
                : 'percentage';
            $data['actions']['discount_value'] = max(0, (float) ($data['actions']['discount_value'] ?? 0));
        }

        // Base de cálculo del precio (regular_price vs discounted_price), por defecto regular_price
        $applyOnPrice = in_array($data['conditions']['apply_on_price'] ?? '', ['regular_price', 'discounted_price'])
            ? $data['conditions']['apply_on_price']
            : 'regular_price';
        $data['conditions']['apply_on_price'] = $applyOnPrice;

        // Para tiered_discount: sanitizar y normalizar tiers y tier_discounts
        if ($data['rule_type'] === 'tiered_discount') {
            $rawTiers = (array) ($data['conditions']['tiers'] ?? []);
            $rawDiscounts = (array) ($data['actions']['tier_discounts'] ?? []);

            $cleanTiers = [];
            $cleanDiscounts = [];

            foreach ($rawTiers as $index => $tier) {
                $minQty = isset($tier['min_quantity']) && is_numeric($tier['min_quantity'])
                    ? max(1, (int) $tier['min_quantity'])
                    : 1;
                $maxQty = isset($tier['max_quantity']) && is_numeric($tier['max_quantity'])
                    ? max($minQty, (int) $tier['max_quantity'])
                    : null;

                $disc = $rawDiscounts[$index] ?? [];
                $discType = in_array($disc['discount_type'] ?? '', ['percentage', 'fixed'])
                    ? $disc['discount_type']
                    : 'percentage';
                $discVal = isset($disc['discount_value']) && is_numeric($disc['discount_value'])
                    ? max(0, (float) $disc['discount_value'])
                    : 0;

                $cleanTiers[] = [
                    'min_quantity' => $minQty,
                    'max_quantity' => $maxQty,
                ];
                $cleanDiscounts[] = [
                    'discount_type' => $discType,
                    'discount_value' => $discVal,
                ];
            }

            if (!empty($cleanTiers)) {
                $data['conditions']['tiers'] = $cleanTiers;
                $data['actions']['tier_discounts'] = $cleanDiscounts;
            }
        }

        // Generar condiciones y acciones por defecto basadas en el tipo de regla
        if (empty($data['conditions']) || empty($data['actions'])) {
            $defaultConfig = $this->getDefaultRuleConfiguration($data['rule_type']);

            if (empty($data['conditions'])) {
                $data['conditions'] = $defaultConfig['conditions'];
            }

            if (empty($data['actions'])) {
                $data['actions'] = $defaultConfig['actions'];
            }
        }

        return $data;
    }

    private function getDefaultRuleConfiguration($ruleType)
    {
        $defaults = [
            'quantity_discount' => [
                'conditions' => [
                    'min_quantity' => 2,
                    'product_ids' => [],
                    'selected_product_ids' => [],
                    'category_ids' => [],
                    'subcategory_ids' => []
                ],
                'actions' => [
                    'discount_type' => 'percentage',
                    'discount_value' => 10
                ]
            ],
            'cart_discount' => [
                'conditions' => [
                    'min_amount' => 100,
                    'currency' => 'PEN'
                ],
                'actions' => [
                    'discount_type' => 'percentage',
                    'discount_value' => 10
                ]
            ],
            'buy_x_get_y' => [
                'conditions' => [
                    'buy_requirement_type' => 'quantity',
                    'buy_quantity' => 1,
                    'buy_amount' => 0,
                    'buy_items_from' => 'specific_products',
                    'buy_product_ids' => [],
                    'selected_buy_product_ids' => [],
                    'selected_product_ids' => [],
                    'product_ids' => [],
                    'buy_category_ids' => [],
                    'buy_subcategory_ids' => [],
                    'buy_items_price_base' => 'regular_price',
                    'get_quantity' => 1,
                    'get_items_from' => 'same',
                    'get_product_ids' => [],
                    'selected_get_product_ids' => [],
                    'get_category_ids' => [],
                    'get_subcategory_ids' => [],
                    'apply_on_price' => 'regular_price'
                ],
                'actions' => [
                    'get_quantity' => 1,
                    'discount_value_type' => 'free',
                    'discount_type' => 'percentage',
                    'discount_value' => 100,
                    'max_applications_per_order' => null
                ]
            ],
            'tiered_discount' => [
                'conditions' => [
                    'tiers' => [
                        ['min_quantity' => 3, 'max_quantity' => 5],
                        ['min_quantity' => 6, 'max_quantity' => 10],
                        ['min_quantity' => 11, 'max_quantity' => null]
                    ]
                ],
                'actions' => [
                    'tier_discounts' => [
                        ['discount_type' => 'percentage', 'discount_value' => 5],
                        ['discount_type' => 'percentage', 'discount_value' => 10],
                        ['discount_type' => 'percentage', 'discount_value' => 15]
                    ]
                ]
            ],
            'bundle_discount' => [
                'conditions' => [
                    'required_products' => [],
                    'min_quantity_each' => 1
                ],
                'actions' => [
                    'discount_type' => 'percentage',
                    'discount_value' => 25
                ]
            ]
        ];

        return $defaults[$ruleType] ?? [
            'conditions' => ['min_quantity' => 1],
            'actions' => ['discount_type' => 'percentage', 'discount_value' => 10]
        ];
    }

    /**
     * Expande una lista de IDs de productos incluyendo las variaciones si se seleccionó un producto master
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

    public function toggleActive(Request $request, DiscountRule $discountRule)
    {
        $discountRule->update([
            'active' => $request->boolean('active')
        ]);

        return response()->json([
            'status' => 200,
            'message' => 'Estado actualizado exitosamente',
            'data' => $discountRule
        ]);
    }

    public function duplicate($id)
    {
        $discountRule = $id instanceof DiscountRule ? $id : DiscountRule::findOrFail($id);
        $newRule = $discountRule->replicate();
        $newRule->name = $discountRule->name . ' (Copia)';
        $newRule->active = false;
        $newRule->used_count = 0;
        $newRule->save();

        return response()->json([
            'status' => 200,
            'message' => 'Regla duplicada exitosamente',
            'data' => $newRule
        ]);
    }

    public function resetUsage(Request $request, $id)
    {
        $discountRule = $id instanceof DiscountRule ? $id : DiscountRule::findOrFail($id);
        $discountRule->update([
            'used_count' => 0
        ]);

        $discountRule->usages()->delete();

        return response()->json([
            'status' => 200,
            'message' => 'Stock de uso reiniciado exitosamente',
            'data' => $discountRule
        ]);
    }    // Endpoints auxiliares para el formulario
    public function getProducts()
    {
        $products = Item::select('id', 'name', 'sku', 'price')
            ->where('visible', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Productos obtenidos exitosamente',
            'data' => $products
        ]);
    }

    public function getProductsByIds(Request $request)
    {
        $ids = $request->input('ids', []);

        if (empty($ids)) {
            return response()->json([
                'status' => 200,
                'message' => 'No hay IDs proporcionados',
                'data' => []
            ]);
        }

        $products = Item::select([
            'id',
            'name',
            'sku',
            'image',
            'price',
            'final_price',
            'color',
            'size',
            'is_master',
            'agrupador',
        ])
            ->whereIn('id', $ids)
            ->orderByDesc('is_master')
            ->orderBy('name')
            ->get();

        $masterAgrupadores = $products
            ->filter(fn($it) => $it->is_master && !empty($it->agrupador))
            ->pluck('agrupador')
            ->unique()
            ->values()
            ->all();

        $variantCounts = [];
        if (!empty($masterAgrupadores)) {
            $variantCounts = Item::select('agrupador', DB::raw('COUNT(*) as total'))
                ->whereIn('agrupador', $masterAgrupadores)
                ->where('is_master', false)
                ->groupBy('agrupador')
                ->pluck('total', 'agrupador')
                ->toArray();
        }

        $formatted = $products->map(function ($it) use ($variantCounts) {
            return [
                'id' => $it->id,
                'name' => $it->name,
                'sku' => $it->sku,
                'image' => $it->image,
                'price' => $it->price,
                'final_price' => $it->final_price,
                'color' => $it->color,
                'size' => $it->size,
                'is_master' => (bool) $it->is_master,
                'agrupador' => $it->agrupador,
                'variants_count' => ($it->is_master && !empty($it->agrupador))
                    ? (int) ($variantCounts[$it->agrupador] ?? 0)
                    : 0,
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Productos obtenidos exitosamente',
            'data' => $formatted
        ]);
    }

    public function searchItems(Request $request)
    {
        try {
            $term = trim((string) $request->input('q', ''));

            $query = Item::select([
                'id',
                'name',
                'sku',
                'image',
                'price',
                'final_price',
                'color',
                'size',
                'is_master',
                'agrupador',
                'visible',
                'status',
            ])->where('status', true);

            if ($term !== '') {
                $query->where(function ($q) use ($term) {
                    $q->where('name', 'like', "%{$term}%")
                        ->orWhere('sku', 'like', "%{$term}%")
                        ->orWhere('color', 'like', "%{$term}%");
                });
            }

            $items = $query
                ->orderByDesc('is_master')
                ->orderBy('name', 'asc')
                ->limit(35)
                ->get();

            $masterAgrupadores = $items
                ->filter(fn($it) => $it->is_master && !empty($it->agrupador))
                ->pluck('agrupador')
                ->unique()
                ->values()
                ->all();

            $variantCounts = [];
            if (!empty($masterAgrupadores)) {
                $variantCounts = Item::select('agrupador', DB::raw('COUNT(*) as total'))
                    ->whereIn('agrupador', $masterAgrupadores)
                    ->where('is_master', false)
                    ->groupBy('agrupador')
                    ->pluck('total', 'agrupador')
                    ->toArray();
            }

            $formatted = $items->map(function ($it) use ($variantCounts) {
                return [
                    'id' => $it->id,
                    'name' => $it->name,
                    'sku' => $it->sku,
                    'image' => $it->image,
                    'price' => $it->price,
                    'final_price' => $it->final_price,
                    'color' => $it->color,
                    'size' => $it->size,
                    'is_master' => (bool) $it->is_master,
                    'agrupador' => $it->agrupador,
                    'variants_count' => ($it->is_master && !empty($it->agrupador))
                        ? (int) ($variantCounts[$it->agrupador] ?? 0)
                        : 0,
                ];
            });

            return response()->json([
                'status' => 200,
                'data' => $formatted,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 500,
                'message' => $e->getMessage(),
                'data' => [],
            ], 500);
        }
    }

    public function getCategories()
    {
        $categories = Category::select('id', 'name')
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Categorías obtenidas exitosamente',
            'data' => $categories
        ]);
    }

    public function getCategoriesByIds(Request $request)
    {
        $ids = $request->input('ids', []);

        if (empty($ids)) {
            return response()->json([
                'status' => 200,
                'message' => 'No hay IDs proporcionados',
                'data' => []
            ]);
        }

        $categories = Category::select('id', 'name')
            ->whereIn('id', $ids)
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Categorías obtenidas exitosamente',
            'data' => $categories
        ]);
    }

    public function getSubcategories()
    {
        $subcategories = SubCategory::select('id', 'name')
            ->where('status', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Subcategorías obtenidas exitosamente',
            'data' => $subcategories
        ]);
    }

    public function getSubcategoriesByIds(Request $request)
    {
        $ids = $request->input('ids', []);

        if (empty($ids)) {
            return response()->json([
                'status' => 200,
                'message' => 'No hay IDs proporcionados',
                'data' => []
            ]);
        }

        $subcategories = SubCategory::select('id', 'name')
            ->whereIn('id', $ids)
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Subcategorías obtenidas exitosamente',
            'data' => $subcategories
        ]);
    }

    public function getRuleTypes()
    {
        $ruleTypes = [
            'quantity_discount' => [
                'name' => 'Descuento por Cantidad',
                'description' => 'Aplica descuento cuando se compra una cantidad mínima',
                'example' => 'Compra 3 o más y obtén 20% de descuento'
            ],
            'cart_discount' => [
                'name' => 'Descuento por Carrito',
                'description' => 'Aplica descuento al total del carrito',
                'example' => 'Compras mayores a S/100 obtienen 10% descuento'
            ],
            'buy_x_get_y' => [
                'name' => 'Compra X Lleva Y',
                'description' => 'Productos gratis por comprar cierta cantidad',
                'example' => 'Compra 2 y lleva 1 gratis'
            ],
            'tiered_discount' => [
                'name' => 'Descuento Escalonado',
                'description' => 'Diferentes niveles de descuento según cantidad/monto',
                'example' => '5% por 3-5 items, 10% por 6-10 items, 15% por 11+ items'
            ],
            'bundle_discount' => [
                'name' => 'Descuento por Paquete',
                'description' => 'Descuento al comprar productos específicos juntos',
                'example' => 'Laptop + Mouse + Teclado = 25% descuento en el combo'
            ]
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Tipos de reglas obtenidos exitosamente',
            'data' => $ruleTypes
        ]);
    }

    public function getUsageStats(DiscountRule $discountRule)
    {
        $stats = [
            'total_uses' => $discountRule->used_count,
            'total_discount_amount' => $discountRule->usages()->sum('discount_amount'),
            'unique_customers' => $discountRule->usages()->distinct('customer_email')->count(),
            'recent_uses' => $discountRule->usages()
                ->with('sale')
                ->latest()
                ->limit(10)
                ->get()
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Estadísticas obtenidas exitosamente',
            'data' => $stats
        ]);
    }

    /**
     * Apply discount rules to a cart
     */
    public function applyToCart(Request $request)
    {
        try {
            $request->validate([
                'cart_items' => 'required|array',
                'cart_items.*.item_id' => 'required|string', // Changed from integer to string for UUID
                'cart_items.*.quantity' => 'required|integer|min:1',
                'cart_items.*.price' => 'required|numeric|min:0',
                'cart_items.*.final_price' => 'nullable|numeric|min:0',
                'cart_items.*.name' => 'required|string',
                'cart_items.*.category_id' => 'nullable|string', // Changed from integer to string for UUID
                'total_amount' => 'required|numeric|min:0',
                'customer_email' => 'nullable|email',
                'currency' => 'nullable|string'
            ]);

            $cartItems = $request->cart_items;
            $totalAmount = $request->total_amount;
            $customerEmail = $request->customer_email ?? auth()->user()?->email;
            $currency = strtoupper($request->get('currency', 'PEN'));

            $discountService = new DiscountRuleService();
            $result = $discountService->evaluateCart($cartItems, $customerEmail, $totalAmount, null, $currency);

            return response()->json([
                'status' => 200,
                'message' => 'Reglas de descuento aplicadas correctamente',
                'data' => [
                    'applied_discounts' => $result['applied_discounts'],
                    'total_discount' => $result['total_discount'],
                    'original_total' => $result['original_total'] ?? $totalAmount,
                    'final_total' => $result['final_total'] ?? max(0, $totalAmount - $result['total_discount']),
                    'cart_items' => $result['cart_items'] ?? $cartItems
                ]
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 422,
                'message' => 'Datos de entrada inválidos',
                'data' => [
                    'errors' => $e->errors()
                ]
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error applying discount rules to cart: ' . $e->getMessage());

            return response()->json([
                'status' => 500,
                'message' => 'Error interno del servidor',
                'data' => [
                    'error' => $e->getMessage()
                ]
            ], 500);
        }
    }
}
