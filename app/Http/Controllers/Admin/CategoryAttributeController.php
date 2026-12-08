<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Attribute;
use App\Models\Category;
use App\Models\CategoryAttribute;
use App\Models\General;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use SoDe\Extend\Response;

class CategoryAttributeController extends BasicController
{
    public $model = CategoryAttribute::class;

    /**
     * Obtener los atributos disponibles para una categoría y su configuración de rangos
     */
    public function getCategoryAttributes(Request $request, $categoryId)
    {
        $response = new Response();

        try {
            if ($categoryId === 'global') {
                // Obtener únicamente los atributos que tienen productos usándolos en la tienda
                $baseQuery = DB::table('item_attribute')
                    ->join('items', 'items.id', '=', 'item_attribute.item_id')
                    ->join('attributes', 'attributes.id', '=', 'item_attribute.attribute_id')
                    ->where('attributes.status', true)
                    ->where('attributes.visible', true)
                    ->whereNotNull('item_attribute.value')
                    ->where('item_attribute.value', '<>', '');

                $availableAttrs = (clone $baseQuery)
                    ->where('items.status', true)
                    ->where('items.visible', true)
                    ->select([
                        'attributes.id',
                        'attributes.name',
                        'attributes.type',
                        'attributes.unit',
                        'attributes.order_index'
                    ])
                    ->distinct()
                    ->orderBy('attributes.order_index', 'ASC')
                    ->orderBy('attributes.name', 'ASC')
                    ->get();

                if ($availableAttrs->isEmpty()) {
                    $availableAttrs = $baseQuery
                        ->select([
                            'attributes.id',
                            'attributes.name',
                            'attributes.type',
                            'attributes.unit',
                            'attributes.order_index'
                        ])
                        ->distinct()
                        ->orderBy('attributes.order_index', 'ASC')
                        ->orderBy('attributes.name', 'ASC')
                        ->get();
                }

                $generalConfig = General::where('correlative', 'global_catalog_filters')->first();
                $configData = [];
                if ($generalConfig && !empty($generalConfig->description)) {
                    $desc = $generalConfig->description;
                    while (is_string($desc)) {
                        $decoded = json_decode($desc, true);
                        if (!is_array($decoded) && !is_object($decoded)) break;
                        $desc = $decoded;
                    }
                    if (is_array($desc)) {
                        $configData = $desc;
                    }
                }

                $savedAttrs = collect($configData['attributes'] ?? [])->keyBy('id');

                $data = $availableAttrs->map(function ($attr) use ($savedAttrs) {
                    $config = $savedAttrs->get($attr->id);
                    $ranges = $config && isset($config['ranges']) ? $config['ranges'] : [];
                    if (is_string($ranges)) {
                        $ranges = json_decode($ranges, true) ?: [];
                    }
                    return [
                        'id' => $attr->id,
                        'name' => $attr->name,
                        'type' => $attr->type,
                        'unit' => $attr->unit,
                        'order_index' => $config && isset($config['order_index']) ? intval($config['order_index']) : (intval($attr->order_index) ?: 0),
                        'display_type' => $config['display_type'] ?? 'default',
                        'ranges' => is_array($ranges) ? $ranges : [],
                        'visible' => $config && isset($config['visible']) ? boolval($config['visible']) : true,
                    ];
                })->sortBy('order_index')->values();

                $priceFilter = $configData['price_filter'] ?? [];
                if (is_string($priceFilter)) {
                    $priceFilter = json_decode($priceFilter, true) ?: [];
                }
                $filterVisibility = $configData['filter_visibility'] ?? [];
                if (is_string($filterVisibility)) {
                    $filterVisibility = json_decode($filterVisibility, true) ?: [];
                }
                $globalPriceRanges = $priceFilter['ranges'] ?? [];
                if (is_string($globalPriceRanges)) {
                    $globalPriceRanges = json_decode($globalPriceRanges, true) ?: [];
                }

                $response->status = 200;
                $response->message = 'Configuración global de filtros obtenida correctamente';
                $response->data = [
                    'category' => [
                        'id' => 'global',
                        'name' => 'Tienda / Catálogo General',
                    ],
                    'filter_visibility' => [
                        'show_category' => isset($filterVisibility['show_category']) ? boolval($filterVisibility['show_category']) : true,
                        'show_subcategory' => isset($filterVisibility['show_subcategory']) ? boolval($filterVisibility['show_subcategory']) : true,
                        'show_price' => isset($filterVisibility['show_price']) ? boolval($filterVisibility['show_price']) : true,
                    ],
                    'price_filter' => [
                        'show_category' => isset($priceFilter['show_category']) ? boolval($priceFilter['show_category']) : true,
                        'show_subcategory' => isset($priceFilter['show_subcategory']) ? boolval($priceFilter['show_subcategory']) : true,
                        'show_price' => isset($priceFilter['show_price']) ? boolval($priceFilter['show_price']) : true,
                        'display_type' => $priceFilter['display_type'] ?? (!empty($globalPriceRanges) ? 'ranges' : 'slider'),
                        'step' => $priceFilter['step'] ?? 10,
                        'ranges' => is_array($globalPriceRanges) ? $globalPriceRanges : [],
                    ],
                    'attributes' => $data
                ];

                return response($response->toArray(), $response->status);
            }

            $category = Category::find($categoryId);
            if (!$category) {
                $category = Category::where('slug', $categoryId)->first();
            }
            if (!$category) {
                $category = Category::findOrFail($categoryId);
            }

            // Obtener atributos que tienen valores en los productos de esta categoría
            $availableAttrs = DB::table('item_attribute')
                ->join('items', 'items.id', '=', 'item_attribute.item_id')
                ->join('attributes', 'attributes.id', '=', 'item_attribute.attribute_id')
                ->where('items.category_id', $categoryId)
                ->where('attributes.status', true)
                ->where('attributes.visible', true)
                ->select([
                    'attributes.id',
                    'attributes.name',
                    'attributes.type',
                    'attributes.unit',
                    'attributes.order_index'
                ])
                ->distinct()
                ->orderBy('attributes.order_index', 'ASC')
                ->orderBy('attributes.name', 'ASC')
                ->get();

            // Si aún no hay productos con atributos en esta categoría, traer atributos visibles de tipo numérico o general
            if ($availableAttrs->isEmpty()) {
                $availableAttrs = Attribute::where('status', true)
                    ->where('visible', true)
                    ->select(['id', 'name', 'type', 'unit', 'order_index'])
                    ->orderBy('order_index', 'ASC')
                    ->orderBy('name', 'ASC')
                    ->get();
            }

            // Configuraciones guardadas previamente
            $configs = CategoryAttribute::where('category_id', $categoryId)
                ->get()
                ->keyBy('attribute_id');

            $data = $availableAttrs->map(function ($attr) use ($configs) {
                $config = $configs->get($attr->id);
                return [
                    'id' => $attr->id,
                    'name' => $attr->name,
                    'type' => $attr->type,
                    'unit' => $attr->unit,
                    'order_index' => $config && $config->order_index !== null ? intval($config->order_index) : (intval($attr->order_index) ?: 0),
                    'display_type' => $config ? $config->display_type : 'default',
                    'ranges' => $config && is_array($config->ranges) ? $config->ranges : [],
                    'visible' => $config && isset($config->visible) ? boolval($config->visible) : true,
                ];
            })->sortBy('order_index')->values();

            $priceFilter = $category->price_filter ?? [];
            if (is_string($priceFilter)) {
                $priceFilter = json_decode($priceFilter, true) ?: [];
            }
            $catPriceRanges = $priceFilter['ranges'] ?? [];
            if (is_string($catPriceRanges)) {
                $catPriceRanges = json_decode($catPriceRanges, true) ?: [];
            }

            $response->status = 200;
            $response->message = 'Atributos obtenidos correctamente';
            $response->data = [
                'category' => [
                    'id' => $category->id,
                    'name' => $category->name,
                ],
                'filter_visibility' => [
                    'show_category' => isset($priceFilter['show_category']) ? boolval($priceFilter['show_category']) : true,
                    'show_subcategory' => isset($priceFilter['show_subcategory']) ? boolval($priceFilter['show_subcategory']) : true,
                    'show_price' => isset($priceFilter['show_price']) ? boolval($priceFilter['show_price']) : true,
                ],
                'price_filter' => [
                    'show_category' => isset($priceFilter['show_category']) ? boolval($priceFilter['show_category']) : true,
                    'show_subcategory' => isset($priceFilter['show_subcategory']) ? boolval($priceFilter['show_subcategory']) : true,
                    'show_price' => isset($priceFilter['show_price']) ? boolval($priceFilter['show_price']) : true,
                    'display_type' => $priceFilter['display_type'] ?? (!empty($catPriceRanges) ? 'ranges' : 'slider'),
                    'step' => $priceFilter['step'] ?? 10,
                    'ranges' => is_array($catPriceRanges) ? $catPriceRanges : [],
                ],
                'attributes' => $data
            ];
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Guardar la configuración de rangos y display_type de atributos para una categoría
     */
    public function saveCategoryAttributes(Request $request)
    {
        $response = new Response();

        try {
            $request->validate([
                'category_id' => 'required|string',
                'attributes' => 'nullable|array',
            ]);

            $categoryId = $request->input('category_id');
            $attributes = $request->input('attributes', []);

            if ($categoryId === 'global') {
                $pf = $request->input('price_filter', []);
                $cleanedRanges = [];
                $rawRanges = isset($pf['ranges']) ? $pf['ranges'] : [];
                if (is_string($rawRanges)) {
                    $rawRanges = json_decode($rawRanges, true) ?: [];
                }
                if (is_array($rawRanges)) {
                    foreach ($rawRanges as $r) {
                        $label = trim((string)($r['label'] ?? ''));
                        $min = isset($r['min']) && $r['min'] !== '' ? floatval($r['min']) : null;
                        $max = isset($r['max']) && $r['max'] !== '' ? floatval($r['max']) : null;
                        if ($label !== '' || $min !== null || $max !== null) {
                            $cleanedRanges[] = [
                                'label' => $label ?: ($min !== null && $max !== null ? "{$min} - {$max}" : ($min !== null ? "Más de {$min}" : "Hasta {$max}")),
                                'min' => $min,
                                'max' => $max,
                            ];
                        }
                    }
                }

                $displayType = $pf['display_type'] ?? (!empty($cleanedRanges) ? 'ranges' : 'slider');
                if (!empty($cleanedRanges) && $displayType !== 'slider') {
                    $displayType = 'ranges';
                }
                if ($displayType === 'slider') {
                    $cleanedRanges = [];
                }

                $globalData = [
                    'price_filter' => [
                        'show_category' => isset($pf['show_category']) ? boolval($pf['show_category']) : true,
                        'show_subcategory' => isset($pf['show_subcategory']) ? boolval($pf['show_subcategory']) : true,
                        'show_price' => isset($pf['show_price']) ? boolval($pf['show_price']) : true,
                        'display_type' => $displayType,
                        'step' => isset($pf['step']) && is_numeric($pf['step']) ? max(1, floatval($pf['step'])) : 10,
                        'ranges' => $cleanedRanges,
                    ],
                    'filter_visibility' => [
                        'show_category' => isset($pf['show_category']) ? boolval($pf['show_category']) : true,
                        'show_subcategory' => isset($pf['show_subcategory']) ? boolval($pf['show_subcategory']) : true,
                        'show_price' => isset($pf['show_price']) ? boolval($pf['show_price']) : true,
                    ],
                    'attributes' => array_map(function ($a) {
                        $cleanedAttrRanges = [];
                        if (isset($a['ranges']) && is_array($a['ranges'])) {
                            foreach ($a['ranges'] as $r) {
                                $label = trim((string)($r['label'] ?? ''));
                                $min = isset($r['min']) && $r['min'] !== '' ? floatval($r['min']) : null;
                                $max = isset($r['max']) && $r['max'] !== '' ? floatval($r['max']) : null;
                                if ($label !== '' || $min !== null || $max !== null) {
                                    $cleanedAttrRanges[] = [
                                        'label' => $label ?: "{$min} - {$max}",
                                        'min' => $min,
                                        'max' => $max,
                                    ];
                                }
                            }
                        }
                        return [
                            'id' => $a['id'],
                            'display_type' => $a['display_type'] ?? 'default',
                            'order_index' => isset($a['order_index']) ? intval($a['order_index']) : 0,
                            'visible' => isset($a['visible']) ? boolval($a['visible']) : true,
                            'ranges' => $cleanedAttrRanges,
                        ];
                    }, $attributes),
                ];

                General::updateOrCreate(
                    ['correlative' => 'global_catalog_filters'],
                    [
                        'name' => 'Filtros y Rangos Globales de Tienda',
                        'data_type' => 'json',
                        'description' => json_encode($globalData, JSON_UNESCAPED_UNICODE),
                        'status' => true,
                    ]
                );

                $response->status = 200;
                $response->message = 'Configuración de filtros de tienda guardada correctamente';
                return response($response->toArray(), $response->status);
            }

            // Guardar configuración de filtro de precio si viene en la solicitud
            if ($request->has('price_filter')) {
                $pf = $request->input('price_filter');
                if (is_array($pf)) {
                    $cleanedRanges = [];
                    $rawRanges = isset($pf['ranges']) ? $pf['ranges'] : [];
                    if (is_string($rawRanges)) {
                        $rawRanges = json_decode($rawRanges, true) ?: [];
                    }
                    if (is_array($rawRanges)) {
                        foreach ($rawRanges as $r) {
                            $label = trim((string)($r['label'] ?? ''));
                            $min = isset($r['min']) && $r['min'] !== '' ? floatval($r['min']) : null;
                            $max = isset($r['max']) && $r['max'] !== '' ? floatval($r['max']) : null;
                            if ($label !== '' || $min !== null || $max !== null) {
                                $cleanedRanges[] = [
                                    'label' => $label ?: ($min !== null && $max !== null ? "{$min} - {$max}" : ($min !== null ? "Más de {$min}" : "Hasta {$max}")),
                                    'min' => $min,
                                    'max' => $max,
                                ];
                            }
                        }
                    }

                    $displayType = $pf['display_type'] ?? (!empty($cleanedRanges) ? 'ranges' : 'slider');
                    if (!empty($cleanedRanges) && $displayType !== 'slider') {
                        $displayType = 'ranges';
                    }
                    if ($displayType === 'slider') {
                        $cleanedRanges = [];
                    }
                    $step = isset($pf['step']) && is_numeric($pf['step']) ? max(1, floatval($pf['step'])) : 10;

                    $cat = Category::find($categoryId);
                    if (!$cat) {
                        $cat = Category::where('slug', $categoryId)->first();
                    }
                    if ($cat) {
                        $showCategory = isset($pf['show_category']) ? boolval($pf['show_category']) : true;
                        $showSubcategory = isset($pf['show_subcategory']) ? boolval($pf['show_subcategory']) : true;
                        $showPrice = isset($pf['show_price']) ? boolval($pf['show_price']) : true;

                        $cat->update([
                            'price_filter' => [
                                'show_category' => $showCategory,
                                'show_subcategory' => $showSubcategory,
                                'show_price' => $showPrice,
                                'display_type' => $displayType,
                                'step' => $step,
                                'ranges' => $cleanedRanges,
                            ]
                        ]);
                    }
                }
            }

            foreach ($attributes as $index => $attrData) {
                $attributeId = $attrData['id'] ?? $attrData['attribute_id'] ?? null;
                if (!$attributeId) continue;

                $displayType = $attrData['display_type'] ?? 'default';
                $ranges = $attrData['ranges'] ?? [];
                $orderIndex = isset($attrData['order_index']) && is_numeric($attrData['order_index'])
                    ? intval($attrData['order_index'])
                    : ($index + 1);
                $visible = isset($attrData['visible']) ? boolval($attrData['visible']) : true;

                // Filtrar rangos válidos
                $cleanedRanges = [];
                if (is_array($ranges)) {
                    foreach ($ranges as $r) {
                        $label = trim((string)($r['label'] ?? ''));
                        $min = isset($r['min']) && $r['min'] !== '' ? floatval($r['min']) : null;
                        $max = isset($r['max']) && $r['max'] !== '' ? floatval($r['max']) : null;

                        if ($label !== '' || $min !== null || $max !== null) {
                            $cleanedRanges[] = [
                                'label' => $label ?: "{$min} - {$max}",
                                'min' => $min,
                                'max' => $max,
                            ];
                        }
                    }
                }

                CategoryAttribute::updateOrCreate(
                    [
                        'category_id' => $categoryId,
                        'attribute_id' => $attributeId,
                    ],
                    [
                        'display_type' => $displayType,
                        'ranges' => $cleanedRanges,
                        'order_index' => $orderIndex,
                        'visible' => $visible,
                    ]
                );
            }

            $response->status = 200;
            $response->message = 'Configuración de atributos y rangos guardada correctamente';
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }
}
