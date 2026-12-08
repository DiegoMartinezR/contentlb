<?php

namespace App\Http\Controllers;

use App\Models\Amenity;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Collection;
use App\Models\Combo;
use App\Models\RelatedGroup;
use App\Models\General;
use App\Models\Item;
use App\Models\ItemAmenity;
use App\Models\ItemTag;
use App\Models\Store;
use App\Models\SubCategory;
use App\Models\Tag;
use App\Models\WebDetail;
use Exception;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use SoDe\Extend\Response;
use Illuminate\Routing\ResponseFactory;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use App\Models\dxDataGrid;
use App\Http\Classes\dxResponse;

use Illuminate\Http\Response as HttpResponse;

class ItemController extends BasicController
{
    public $model = Item::class;
    public $reactView = 'Courses';
    public $reactRootView = 'public';
    public $prefix4filter = 'items';

    public function getVariants(string $agrupador)
    {
        return Item::where('agrupador', $agrupador)
            ->where('status', true)
            ->with(['attributes', 'images', 'applications', 'badge', 'badges'])
            ->orderBy('order_index', 'asc')
            ->get();
    }

    public function variationsItems(Request $request)
    {
        $response = new Response();


        try {

            $limite = $request->limit ?? 0;

            // Obtener el producto principal por slug
            $product = Item::with(['category', "store", 'brand', 'images', 'specifications', 'badge', 'badges'])
                ->where('slug', $request->slug)
                ->firstOrFail();

            $product->load(['variants']);

            $uniqueVariants = $product->variants
                ->groupBy('color')
                ->map(function ($group) {
                    return $group->first();
                })
                ->values();

            $product->setRelation('variants', $uniqueVariants);


            // if ($limite > 0) {
            //     $product->load(['variants' => function ($query) use ($limite) {
            //         $query->limit($limite);
            //     }]);
            // }else{
            //     $product->load(['variants']);
            // }



            $response->status = 200;
            $response->message = 'Producto obtenido correctamente';
            $response->data = $product;
        } catch (\Throwable $th) {
            dd($th->getMessage());
            $response->status = 404;
            $response->message = 'Producto no encontrado';
        }

        return response($response->toArray(), $response->status);
    }

    public function getColorsItems(Request $request)
    {
        $response = new Response();

        try {
            $limite = $request->limit ?? 0;

            // Obtener el producto principal por slug
            $product = Item::with(['category', "store", 'brand', 'images', 'specifications'])
                ->where('slug', $request->slug)
                ->firstOrFail();

            // Obtener todas las variantes incluyendo el producto actual
            $allVariants = Item::where('name', $product->name)
                ->select(['id', 'slug', 'name', 'color', 'color_type', 'color_hex', 'color_hex_secondary', 'texture', 'image', 'final_price'])
                ->get();

            // Agrupar por color y quedarse con la primera de cada grupo
            $uniqueVariants = $allVariants
                ->groupBy('color')
                ->map(function ($group) {
                    return $group->first();
                })
                ->values();

            $product->setRelation('variants', $uniqueVariants);

            $response->status = 200;
            $response->message = 'Producto obtenido correctamente';
            $response->data = $product;
        } catch (\Throwable $th) {
            dd($th->getMessage());
            $response->status = 404;
            $response->message = 'Producto no encontrado';
        }

        return response($response->toArray(), $response->status);
    }

    public function getSizesItems(Request $request)
    {
        $response = new Response();

        try {

            // Obtener el producto principal por slug
            $product = Item::with(['category', "store", 'brand', 'images', 'specifications'])
                ->where('slug', $request->slug)
                ->firstOrFail();

            // Obtener las variantes (productos con el mismo nombre pero diferente ID)
            $sizes = Item::where('name', $product->name)
                ->where('color', $product->color)
                ->where('visible', true)
                ->where('status', true)
                ->whereNotNull('size')
                ->orderBy('size')
                ->get();

            // Agregar las variantes al producto principal
            // $product->sizes = $sizes;

            $response->status = 200;
            $response->message = 'Tamaños obtenidos correctamente';
            $response->data = $sizes;
        } catch (\Throwable $th) {
            $response->status = 404;
            $response->message = 'Producto no encontrado';
        }

        return response($response->toArray(), $response->status);
    }

    public function setReactViewProperties(Request $request)
    {
        $categories = Category::select([
            DB::raw('DISTINCT(categories.id)'),
            'categories.name'
        ])
            ->join('items', 'items.category_id', 'categories.id')
            ->where('categories.status', true)
            ->where('categories.visible', true)
            ->where('items.status', true)
            ->where('items.visible', true)
            ->get();
        $details = WebDetail::where('page', 'courses')->get();

        // Get all generals including SEO data
        $generals = General::where('status', true)->get()->keyBy('correlative');

        return [
            'categories' => $categories,
            'details' => $details,
            'generals' => $generals,
        ];
    }
    /*aqui agregar el codigo*/

    public function setPaginationInstance(Request $request, string $model)
    {
        Tag::detachExpiredCampaignsProducts();
        $query = $model::select(['items.*'])
            ->distinct() // Agregar DISTINCT para evitar duplicados por múltiples tags
            ->with(['collection', 'category', 'subcategory', 'brand', 'store', 'tags', 'amenities', 'badge', 'badges'])
            ->leftJoin('collections AS collection', 'collection.id', 'items.collection_id')
            ->leftJoin('categories AS category', 'category.id', 'items.category_id')
            ->leftJoin('sub_categories AS subcategory', 'subcategory.id', 'items.subcategory_id')
            ->leftJoin('brands AS brand', 'brand.id', 'items.brand_id')
            ->leftJoin('stores AS store', 'store.id', 'items.store_id')
            ->leftJoin('item_tags AS item_tag', 'item_tag.item_id', 'items.id')
            ->leftJoin('item_amenity AS item_amenity', 'item_amenity.item_id', 'items.id')
            ->where('items.status', true)
            ->where('items.visible', true)
            ->where('items.review_status', 'approved');

        // Excluir productos con campañas programadas en etiquetas que hayan expirado o no estén activas
        if (method_exists($model, 'scopeWithoutExpiredCampaignTags')) {
            $query->withoutExpiredCampaignTags();
        }



        // Búsqueda inteligente con paráfrasis: detectar términos en cualquier orden
        if ($request->has('filter') && is_array($request->filter)) {
            $searchTerms = [];
            $this->extractSearchTerms($request->filter, $searchTerms);

            if (!empty($searchTerms)) {
                // Dividir cada término de búsqueda en palabras individuales
                $allWords = [];
                foreach ($searchTerms as $term) {
                    $words = preg_split('/\s+/', trim($term));
                    $allWords = array_merge($allWords, array_filter($words, fn($w) => strlen($w) >= 2));
                }

                if (!empty($allWords)) {
                    // Convertir todas las palabras a minúsculas para búsqueda case-insensitive
                    $allWords = array_map('strtolower', $allWords);

                    // Cambiar lógica: buscar que CUALQUIER palabra coincida (OR entre palabras)
                    $query->where(function ($q) use ($allWords) {
                        foreach ($allWords as $word) {
                            // Escapar caracteres especiales para evitar SQL injection
                            $word = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $word);
                            // OR entre cada palabra: si encuentra "lector" O "optico" muestra el resultado
                            $q->orWhere(function ($subQ) use ($word) {
                                $subQ->whereRaw('LOWER(items.name) LIKE ?', ["%{$word}%"])
                                    ->orWhereRaw('LOWER(items.summary) LIKE ?', ["%{$word}%"])
                                    ->orWhereRaw('LOWER(items.description) LIKE ?', ["%{$word}%"])
                                    ->orWhereRaw('LOWER(items.sku) LIKE ?', ["%{$word}%"]);
                            });
                        }
                    });

                    // Ordenar por relevancia: productos con MÁS coincidencias aparecen primero
                    $caseStatements = [];
                    foreach ($allWords as $word) {
                        // SKU vale 4 puntos (prioridad máxima), Name vale 3 puntos, summary 2, description 1
                        $caseStatements[] = "(CASE WHEN LOWER(items.sku) LIKE '%{$word}%' THEN 4 ELSE 0 END)";
                        $caseStatements[] = "(CASE WHEN LOWER(items.name) LIKE '%{$word}%' THEN 3 ELSE 0 END)";
                        $caseStatements[] = "(CASE WHEN LOWER(items.summary) LIKE '%{$word}%' THEN 2 ELSE 0 END)";
                        $caseStatements[] = "(CASE WHEN LOWER(items.description) LIKE '%{$word}%' THEN 1 ELSE 0 END)";
                    }
                    $relevanceScore = implode(' + ', $caseStatements);
                    $query->orderByRaw("({$relevanceScore}) DESC");
                }
            }
        }

        $query->where(function ($query) {
            $query->where('collection.status', true)
                ->orWhereNull('collection.id');
        })
            ->where(function ($query) {
                $query->where('collection.visible', true)
                    ->orWhereNull('collection.id');
            })
            ->where(function ($query) {
                $query->where('category.status', true)
                    ->orWhereNull('category.id');
            })
            ->where(function ($query) {
                $query->where('category.visible', true)
                    ->orWhereNull('category.id');
            })
            ->where(function ($query) {
                $query->where('subcategory.status', true)
                    ->orWhereNull('subcategory.id');
            })
            ->where(function ($query) {
                $query->where('subcategory.visible', true)
                    ->orWhereNull('subcategory.id');
            })
            ->where(function ($query) {
                $query->where('brand.status', true)
                    ->orWhereNull('brand.id');
            })
            ->where(function ($query) {
                $query->where('brand.visible', true)
                    ->orWhereNull('brand.id');
            })
            ->where(function ($query) {
                $query->where('store.status', true)
                    ->orWhereNull('store.id');
            })
            ->where(function ($query) {
                $query->where('store.visible', true)
                    ->orWhereNull('store.id');
            });
        //dump('[STEP 3] Query base armada');

        // Solo aplica agrupación para la página específica
        //dump('[STEP 4] Antes de join agrupador');
        $query->join(
            DB::raw('(SELECT MIN(id) as min_id FROM items GROUP BY name) as grouped'),
            function ($join) {
                $join->on('items.id', '=', 'grouped.min_id');
            }
        );
        //dump('[STEP 5] Después de join agrupador');

        // Ordenar primero por mayor coincidencia entre el nombre de la categoría y el nombre del producto (singular/plural)
        //dump('[STEP 6] Antes de filtro y orden de categoría');
        $selectedCategories = $request->input('category_id', []);
        $categorySlug = null;
        // Si no hay category_id pero sí hay filtro por category.slug, usarlo
        if (empty($selectedCategories)) {
            // Buscar en el filtro si hay category o category.slug (soporta array de arrays tipo DevExtreme)
            $filter = $request->input('filter', []);
            // Extraer slug de cualquier formato (asociativo o array de arrays)
            if (is_array($filter)) {
                // Caso DevExtreme: array de arrays de condiciones
                foreach ($filter as $f1) {
                    if (is_array($f1)) {
                        foreach ($f1 as $f2) {
                            if (is_array($f2) && count($f2) === 3) {
                                if ($f2[0] === 'category.slug' && ($f2[1] === '=' || $f2[1] === '==')) {
                                    $categorySlug = $f2[2];
                                } elseif ($f2[0] === 'category' && ($f2[1] === '=' || $f2[1] === '==')) {
                                    $categorySlug = $f2[2];
                                }
                            }
                        }
                    }
                }
            }
            // Fallback: asociativo plano
            if (!$categorySlug && isset($filter['category'])) {
                $categorySlug = $filter['category'];
            } elseif (!$categorySlug && isset($filter['category.slug'])) {
                $categorySlug = $filter['category.slug'];
            }
            if ($categorySlug) {
                //dump('[STEP 7A] No category_id, pero hay categorySlug', $categorySlug);
                $cat = Category::where('slug', $categorySlug)->first();
                if ($cat) {
                    $categoryName = $cat->name;
                    //dump('[STEP 8A] Nombre de categoría encontrado por slug', $categoryName);
                    $categoryNameLower = strtolower($categoryName);
                    $categoryRoot = rtrim($categoryNameLower, 's');
                    //dump('[STEP 10A] categoryNameLower y root', $categoryNameLower, $categoryRoot);
                    // NO filtrar, solo ordenar por coincidencia de nombre
                    // CASE prioritization:
                    $query->orderByRaw('
                        CASE
                            WHEN LOWER(items.name) LIKE ? THEN 1
                            WHEN LOWER(items.name) REGEXP ? THEN 2
                            WHEN LOWER(items.name) LIKE ? OR LOWER(items.name) LIKE ? THEN 3
                            ELSE 4
                        END
                    ', [
                        $categoryNameLower . '%',
                        '\\b' . $categoryRoot . '(s)?\\b',
                        '%' . $categoryNameLower . '%',
                        '%' . $categoryRoot . '%',
                    ]);
                    $query->orderByRaw('(category.name = ?) DESC', [$categoryName]);
                    //dump('[STEP 13A] Query final', $query->toSql(), $query->getBindings());
                }
            }
        } else {
            //dump('[STEP 7] Hay categorías seleccionadas', $selectedCategories);
            // Obtener el nombre de la categoría seleccionada (solo la primera si hay varias)
            $categoryName = null;
            if (is_array($selectedCategories) && count($selectedCategories) > 0) {
                $categoryId = $selectedCategories[0];
                // Puede venir como id o slug, intentamos ambos
                $cat = Category::where('id', $categoryId)->orWhere('slug', $categoryId)->first();
                //dump('[STEP 8] Buscando categoría por id o slug', $categoryId, $cat);
                if ($cat) {
                    $categoryName = $cat->name;
                }
            }
            if ($categoryName) {
                //dump('[STEP 9] Nombre de categoría encontrado', $categoryName);
                $categoryNameLower = strtolower($categoryName);
                $categoryRoot = rtrim($categoryNameLower, 's');
                //dump('[STEP 10] categoryNameLower y root', $categoryNameLower, $categoryRoot);
                // NO filtrar, solo ordenar por coincidencia de nombre
                // CASE prioritization:
                $query->orderByRaw('
                    CASE
                        WHEN LOWER(items.name) LIKE ? THEN 1
                        WHEN LOWER(items.name) REGEXP ? THEN 2
                        WHEN LOWER(items.name) LIKE ? OR LOWER(items.name) LIKE ? THEN 3
                        ELSE 4
                    END
                ', [
                    $categoryNameLower . '%',
                    '\\b' . $categoryRoot . '(s)?\\b',
                    '%' . $categoryNameLower . '%',
                    '%' . $categoryRoot . '%',
                ]);
                $query->orderByRaw('(category.name = ?) DESC', [$categoryName]);
                //dump('[STEP 13] Query final', $query->toSql(), $query->getBindings());
            }
        }
        //dump('[STEP 14] setPaginationInstance FIN');


        return $query;
    }
    public function setPaginationSummary(Request $request, Builder $builder, Builder $originalBuilder)
    {
        /* $minPrice = Item::min('price');
        $maxPrice = Item::max('price');
        $rangeSize = 50;  // Define el tamaño del rango

        // Calcular rangos de precio
        $ranges = [];
        for ($i = $minPrice; $i <= $maxPrice; $i += $rangeSize) {
            $ranges[] = [
                'min' => $i,
                'max' => $i + $rangeSize - 1
            ];
        }*/

        try {
            //code...
            // IMPORTANTE: Usar originalBuilder para rangos de precio, no builder con paginación
            $i4price = clone $originalBuilder;
            $minPrice = $i4price->min('final_price');
            $maxPrice = $i4price->max('final_price') ?? 0;
            $rangeSize = round($maxPrice / 6); // Define el tamaño del rango

            // Calcular rangos de precio
            // $countQuery = clone $builder;
            $countQuery = clone $originalBuilder;
            $countQuery->getQuery()->limit = null;
            $countQuery->getQuery()->offset = null;
            $totalItems = $countQuery->count();
            $ranges = [];
            if ($totalItems > 10 && $maxPrice >= 6) {
                for ($i = $minPrice; $i <= $maxPrice; $i += $rangeSize) {
                    $ranges[] = [
                        'min' => $i,
                        'max' => $i + $rangeSize - 1
                    ];
                }
            }
            $filterSequence = $request->input('filterSequence', []);
            $selectedBrands = $request->input('brand_id', []);
            $selectedCollections = $request->input('collection_id', []);
            $selectedStores = $request->input('store_id', []);
            $selectedTags = []; // Inicializar array para tags seleccionados
            $selectedAmenities = []; // Inicializar array para amenidades seleccionadas

            // Extraer categorías y subcategorías de manera robusta desde request directo y filtros DevExtreme
            $selectedCategories = $this->extractCategoryFilters($request);
            if ($request->has('category_slug') && !empty($request->category_slug)) {
                $selectedCategories[] = $request->category_slug;
            }
            $selectedCategories = array_values(array_unique(array_filter($selectedCategories)));

            $selectedSubcategories = $this->extractSubcategoryFilters($request);
            if ($request->has('subcategory_slug') && !empty($request->subcategory_slug)) {
                $selectedSubcategories[] = $request->subcategory_slug;
            }
            $selectedSubcategories = array_values(array_unique(array_filter($selectedSubcategories)));

            // Extraer filtros del filtro complejo si no hay filtros directos (para marcas, tiendas, colecciones, tags, etc.)
            if ($request->filter && is_array($request->filter)) {
                $filter = $request->filter;
                foreach ($filter as $f1) {
                    if (is_array($f1)) {
                        // Manejar tanto formato plano como anidado
                        foreach ($f1 as $f2) {
                            if (is_array($f2) && count($f2) >= 3) {
                                // Manejar tanto brand.id como brand.slug
                                if (($f2[0] === 'brand.slug' || $f2[0] === 'brand.id') && $f2[1] === '=') {
                                    $selectedBrands[] = $f2[2];
                                } elseif (($f2[0] === 'collection.slug' || $f2[0] === 'collection.id') && $f2[1] === '=') {
                                    $selectedCollections[] = $f2[2];
                                } elseif (($f2[0] === 'store.slug' || $f2[0] === 'store.id') && $f2[1] === '=') {
                                    $selectedStores[] = $f2[2];
                                } elseif ($f2[0] === 'item_tag.tag_id' && $f2[1] === '=') {
                                    $selectedTags[] = $f2[2];
                                } elseif ($f2[0] === 'item_amenity.amenity_id' && $f2[1] === '=') {
                                    $selectedAmenities[] = $f2[2];
                                }
                            }
                        }
                        // También manejar formato plano directo
                        if (count($f1) >= 3) {
                            // Manejar tanto brand.id como brand.slug
                            if (($f1[0] === 'brand.slug' || $f1[0] === 'brand.id') && $f1[1] === '=') {
                                $selectedBrands[] = $f1[2];
                            } elseif (($f1[0] === 'collection.slug' || $f1[0] === 'collection.id') && $f1[1] === '=') {
                                $selectedCollections[] = $f1[2];
                            } elseif (($f1[0] === 'store.slug' || $f1[0] === 'store.id') && $f1[1] === '=') {
                                $selectedStores[] = $f1[2];
                            } elseif ($f1[0] === 'item_tag.tag_id' && $f1[1] === '=') {
                                $selectedTags[] = $f1[2];
                            } elseif ($f1[0] === 'item_amenity.amenity_id' && $f1[1] === '=') {
                                $selectedAmenities[] = $f1[2];
                            }
                        }
                    }
                }
            }

            // Variables para manejar la lógica de subcategoría seleccionada
            $parentCategoryIds = [];

            // Si hay subcategoría seleccionada, obtener información de la categoría padre
            if (!empty($selectedSubcategories)) {
                foreach ($selectedSubcategories as $subcategorySlug) {
                    $selectedSubcategoryInfo = (is_numeric($subcategorySlug) || \Illuminate\Support\Str::isUuid($subcategorySlug))
                        ? SubCategory::with('categories')->find($subcategorySlug)
                        : SubCategory::with('categories')->where('slug', $subcategorySlug)->first();

                    if (!$selectedSubcategoryInfo) {
                        $selectedSubcategoryInfo = SubCategory::with('categories')->where('slug', $subcategorySlug)->first();
                    }

                    if ($selectedSubcategoryInfo && $selectedSubcategoryInfo->categories && $selectedSubcategoryInfo->categories->count() > 0) {
                        $parentCategoryIds = array_merge($parentCategoryIds, $selectedSubcategoryInfo->categories->pluck('id')->toArray());
                    }
                }
                $parentCategoryIds = array_values(array_unique($parentCategoryIds));
            }

            // Resolver IDs de categoría seleccionadas globalmente para usar en marcas y atributos
            $categoryIds = [];
            if (!empty($selectedCategories)) {
                foreach ($selectedCategories as $categoryValue) {
                    if (\Illuminate\Support\Str::isUuid($categoryValue) || is_numeric($categoryValue)) {
                        $categoryIds[] = $categoryValue;
                    } else {
                        $cat = Category::where('slug', $categoryValue)->first();
                        if ($cat) $categoryIds[] = $cat->id;
                    }
                }
                $categoryIds = array_values(array_unique($categoryIds));
            }

            // IMPORTANTE: Usar siempre originalBuilder para los filtros, nunca builder con paginación
            $i4collection = clone $originalBuilder;
            $i4category = clone $originalBuilder;
            $i4subcategory = clone $originalBuilder;
            $i4brand = clone $originalBuilder;
            $i4store = clone $originalBuilder;
            $i4tag = clone $originalBuilder;

            // PADRES: aplicar filtros cruzados para mejor UX
            $collections = in_array('collection_id', $filterSequence)
                ? Item::getForeign($originalBuilder, Collection::class, 'collection_id')
                : Item::getForeign($i4collection, Collection::class, 'collection_id');

            // BRANDS: Filtrar marcas según el contexto
            if (!empty($selectedTags)) {
                // FILTRADO DINÁMICO POR TAGS: Solo mostrar marcas de productos que tienen el tag seleccionado
                $brandBuilder = clone $originalBuilder;
                $brandBuilder->whereIn('item_tag.tag_id', $selectedTags);
                $brands = Item::getForeign($brandBuilder, Brand::class, 'brand_id');
            } elseif (!empty($parentCategoryIds) && !in_array('brand_id', $filterSequence)) {
                // Si hay subcategoría seleccionada, filtrar marcas por la categoría padre
                $brandBuilder = clone $originalBuilder;
                Log::info('Filtrando marcas por categoría padre de subcategoría', ['parent_category_id' => $parentCategoryIds]);

                $brandBuilder->whereIn('items.category_id', $parentCategoryIds);

                // Debug: Ver la query SQL que se está generando
                Log::info('Query SQL para marcas filtradas por categoría padre', [
                    'sql' => $brandBuilder->toSql(),
                    'bindings' => $brandBuilder->getBindings()
                ]);

                // Debug: Contar items antes del getForeign
                $itemCount = $brandBuilder->count();
                Log::info('Items encontrados en categoría padre', ['count' => $itemCount]);

                $brands = Item::getForeign($brandBuilder, Brand::class, 'brand_id');
                Log::info('Marcas encontradas para categoría padre', [
                    'brands_count' => $brands->count(),
                    'brands_data' => $brands->toArray()
                ]);
            } elseif (!empty($selectedCategories)) {
                // Si hay categorías seleccionadas, SIEMPRE filtrar marcas por esas categorías.
                // Esto incluye el caso donde ya hay una marca seleccionada (category + brand),
                // permitiendo que el usuario vea otras marcas disponibles en esa categoría.
                $brandBuilder = clone $originalBuilder;
                if (!empty($categoryIds)) {
                    $brandBuilder->whereIn('items.category_id', $categoryIds);
                }
                $brands = Item::getForeign($brandBuilder, Brand::class, 'brand_id');
            } else {
                Log::info('No se filtran marcas - usando query original', [
                    'selectedCategories_empty' => empty($selectedCategories),
                    'brand_id_in_sequence' => in_array('brand_id', $filterSequence),
                    'filterSequence' => $filterSequence,
                    'parentCategoryId' => $parentCategoryIds
                ]);
                $brands = in_array('brand_id', $filterSequence)
                    ? Item::getForeign($originalBuilder, Brand::class, 'brand_id')
                    : Item::getForeign($i4brand, Brand::class, 'brand_id');
            }

            // STORES: Filtrar tiendas según el contexto
            if (!empty($selectedTags)) {
                // FILTRADO DINÁMICO POR TAGS: Solo mostrar tiendas de productos que tienen el tag seleccionado
                $storeBuilder = clone $originalBuilder;
                $storeBuilder->whereIn('item_tag.tag_id', $selectedTags);
                $stores = Item::getForeign($storeBuilder, Store::class, 'store_id');
            } elseif (!empty($parentCategoryIds) && !in_array('store_id', $filterSequence)) {
                // Si hay subcategoría seleccionada, filtrar tiendas por la categoría padre
                $storeBuilder = clone $originalBuilder;
                $storeBuilder->whereIn('items.category_id', $parentCategoryIds);
                $stores = Item::getForeign($storeBuilder, Store::class, 'store_id');
            } elseif (!empty($selectedCategories) && !in_array('store_id', $filterSequence)) {
                // Si hay categorías seleccionadas directamente, filtrar tiendas por esas categorías
                $storeBuilder = clone $originalBuilder;
                if (!empty($selectedCategories)) {
                    $storeBuilder->whereIn('items.category_id', $selectedCategories);
                }
                $stores = Item::getForeign($storeBuilder, Store::class, 'store_id');
            } elseif (!empty($selectedBrands) && !in_array('store_id', $filterSequence)) {
                // Si hay marcas seleccionadas, filtrar tiendas por esas marcas
                $storeBuilder = clone $originalBuilder;
                $brandIds = [];
                foreach ($selectedBrands as $brandValue) {
                    if (is_numeric($brandValue) || \Illuminate\Support\Str::isUuid($brandValue)) {
                        $brandIds[] = $brandValue;
                    } else {
                        $brand = Brand::where('slug', $brandValue)->first();
                        if ($brand) {
                            $brandIds[] = $brand->id;
                        }
                    }
                }
                if (!empty($brandIds)) {
                    $storeBuilder->whereIn('brand_id', $brandIds);
                }
                $stores = Item::getForeign($storeBuilder, Store::class, 'store_id');
            } else {
                $stores = in_array('store_id', $filterSequence)
                    ? Item::getForeign($originalBuilder, Store::class, 'store_id')
                    : Item::getForeign($i4store, Store::class, 'store_id');
            }

            // CATEGORIAS: lógica mejorada con filtros cruzados
            if (!empty($selectedTags)) {
                // FILTRADO DINÁMICO POR TAGS: Solo mostrar categorías de productos que tienen el tag seleccionado
                $catBuilder = clone $originalBuilder;
                $catBuilder->whereIn('item_tag.tag_id', $selectedTags);
                $categories = Item::getForeign($catBuilder, Category::class, 'category_id');
            } elseif (!empty($parentCategoryIds)) {
                // Si hay una subcategoría seleccionada, solo mostrar la categoría padre
                $categories = Category::whereIn('id', $parentCategoryIds)
                    ->where('status', true)
                    ->where('visible', true)
                    ->get();
            } elseif (($request->boolean('is_category_route') || !empty($request->category_slug)) && !empty($categoryIds)) {
                // Si estamos en la ruta de una categoría específica, solo mostrar esa categoría
                $categories = Category::whereIn('id', $categoryIds)
                    ->where('status', true)
                    ->where('visible', true)
                    ->get();
            } elseif (!empty($selectedBrands) || !empty($selectedStores)) {
                // Si hay marcas o tiendas seleccionadas, SIEMPRE filtrar categorías por esas marcas/tiendas.
                // Incluye el caso donde ya hay categoría seleccionada (category + brand),
                // permitiendo que el usuario vea otras categorías disponibles para esa marca.
                $catBuilder = clone $originalBuilder;

                if (!empty($selectedBrands)) {
                    $brandIds = [];
                    foreach ($selectedBrands as $brandValue) {
                        if (is_numeric($brandValue) || \Illuminate\Support\Str::isUuid($brandValue)) {
                            $brandIds[] = $brandValue;
                        } else {
                            $brand = Brand::where('slug', $brandValue)->first();
                            if ($brand) $brandIds[] = $brand->id;
                        }
                    }
                    if (!empty($brandIds)) {
                        $catBuilder->whereIn('items.brand_id', $brandIds);
                    }
                }

                if (!empty($selectedStores)) {
                    $storeIds = [];
                    foreach ($selectedStores as $storeValue) {
                        if (is_numeric($storeValue) || \Illuminate\Support\Str::isUuid($storeValue)) {
                            $storeIds[] = $storeValue;
                        } else {
                            $store = Store::where('slug', $storeValue)->first();
                            if ($store) $storeIds[] = $store->id;
                        }
                    }
                    if (!empty($storeIds)) {
                        $catBuilder->whereIn('items.store_id', $storeIds);
                    }
                }

                $categories = Item::getForeign($catBuilder, Category::class, 'category_id');
            } else {
                // Lógica normal - todas las categorías disponibles
                $categories = in_array('category_id', $filterSequence)
                    ? Item::getForeign($originalBuilder, Category::class, 'category_id')
                    : Item::getForeign($i4category, Category::class, 'category_id');
            }

            // SUBCATEGORIAS: lógica mejorada con filtros cruzados
            if (!empty($selectedTags)) {
                // FILTRADO DINÁMICO POR TAGS: Solo mostrar subcategorías de productos que tienen el tag seleccionado
                $subcatBuilder = clone $originalBuilder;
                $subcatBuilder->whereIn('item_tag.tag_id', $selectedTags);
                $subcategories = Item::getForeign($subcatBuilder, SubCategory::class, 'subcategory_id');
            } elseif (!empty($parentCategoryIds)) {
                // Si hay una subcategoría seleccionada, mostrar todas las subcategorías de la categoría padre
                $subcatBuilder = clone $originalBuilder;

                // Obtener todas las subcategorías de las categorías padre
                $siblingSubcategoryIds = SubCategory::whereHas('categories', function ($q) use ($parentCategoryIds) {
                    $q->whereIn('categories.id', $parentCategoryIds);
                })
                    ->where('status', true)
                    ->where('visible', true)
                    ->pluck('id')
                    ->toArray();

                if (!empty($siblingSubcategoryIds)) {
                    $subcatBuilder->where(function ($q) use ($siblingSubcategoryIds) {
                        $q->whereIn('items.subcategory_id', $siblingSubcategoryIds)
                            ->orWhereIn('items.id', function ($sq) use ($siblingSubcategoryIds) {
                                $sq->select('item_id')->from('item_sub_category')->whereIn('subcategory_id', $siblingSubcategoryIds);
                            });
                    });
                    $primarySubs = Item::getForeign($subcatBuilder, SubCategory::class, 'subcategory_id');
                    $subcatItemIds = (clone $subcatBuilder)->select('items.id');
                    $secondarySubs = SubCategory::whereIn('id', function ($sq) use ($subcatItemIds) {
                        $sq->select('subcategory_id')->from('item_sub_category')->whereIn('item_id', $subcatItemIds);
                    })
                        ->where('status', true)
                        ->where('visible', true)
                        ->get();
                    $subcategories = $primarySubs->concat($secondarySubs)->unique('id')->values();
                } else {
                    $subcategories = collect([]);
                }
            } elseif (in_array('subcategory_id', $filterSequence) || !empty($selectedBrands) || !empty($selectedCategories) || !empty($selectedStores)) {
                // Filtrar subcategorías cuando hay otros filtros activos
                $subcatBuilder = clone $originalBuilder;

                // Aplicar filtro de marcas si existe
                if (!empty($selectedBrands)) {
                    $brandIds = [];
                    foreach ($selectedBrands as $brandValue) {
                        if (is_numeric($brandValue) || \Illuminate\Support\Str::isUuid($brandValue)) {
                            $brandIds[] = $brandValue;
                        } else {
                            $brand = Brand::where('slug', $brandValue)->first();
                            if ($brand) {
                                $brandIds[] = $brand->id;
                            }
                        }
                    }
                    if (!empty($brandIds)) {
                        $subcatBuilder->whereIn('brand_id', $brandIds);
                    }
                }

                // Aplicar filtro de tiendas si existe
                if (!empty($selectedStores)) {
                    $storeIds = [];
                    foreach ($selectedStores as $storeValue) {
                        if (is_numeric($storeValue) || \Illuminate\Support\Str::isUuid($storeValue)) {
                            $storeIds[] = $storeValue;
                        } else {
                            $store = Store::where('slug', $storeValue)->first();
                            if ($store) {
                                $storeIds[] = $store->id;
                            }
                        }
                    }
                    if (!empty($storeIds)) {
                        $subcatBuilder->whereIn('store_id', $storeIds);
                    }
                }

                // Aplicar filtro de categorías si existe
                if (!empty($selectedCategories)) {
                    $categoryIds = [];
                    foreach ($selectedCategories as $categoryValue) {
                        if (is_numeric($categoryValue) || \Illuminate\Support\Str::isUuid($categoryValue)) {
                            $categoryIds[] = $categoryValue;
                        } else {
                            $category = Category::where('slug', $categoryValue)->first();
                            if ($category) {
                                $categoryIds[] = $category->id;
                            }
                        }
                    }
                    if (!empty($categoryIds)) {
                        $subcatBuilder->where(function ($q) use ($categoryIds) {
                            $q->whereIn('items.category_id', $categoryIds)
                                ->orWhereIn('items.id', function ($sq) use ($categoryIds) {
                                    $sq->select('item_id')->from('category_item')->whereIn('category_id', $categoryIds);
                                });
                        });
                    }
                }

                // Aplicar filtro de colecciones si existe
                if (!empty($selectedCollections)) {
                    $collectionIds = [];
                    foreach ($selectedCollections as $collectionValue) {
                        if (is_numeric($collectionValue) || \Illuminate\Support\Str::isUuid($collectionValue)) {
                            $collectionIds[] = $collectionValue;
                        } else {
                            $collection = Collection::where('slug', $collectionValue)->first();
                            if ($collection) {
                                $collectionIds[] = $collection->id;
                            }
                        }
                    }
                    if (!empty($collectionIds)) {
                        $subcatBuilder->whereIn('collection_id', $collectionIds);
                    }
                }

                $primarySubs = Item::getForeign($subcatBuilder, SubCategory::class, 'subcategory_id');
                $subcatItemIds = (clone $subcatBuilder)->select('items.id');
                $secondarySubs = SubCategory::whereIn('id', function ($sq) use ($subcatItemIds) {
                    $sq->select('subcategory_id')->from('item_sub_category')->whereIn('item_id', $subcatItemIds);
                })
                    ->where('status', true)
                    ->where('visible', true)
                    ->get();
                $subcategories = $primarySubs->concat($secondarySubs)->unique('id')->values();
            } else {
                $primarySubs = Item::getForeign($i4subcategory, SubCategory::class, 'subcategory_id');
                $subcatItemIds = (clone $i4subcategory)->select('items.id');
                $secondarySubs = SubCategory::whereIn('id', function ($sq) use ($subcatItemIds) {
                    $sq->select('subcategory_id')->from('item_sub_category')->whereIn('item_id', $subcatItemIds);
                })
                    ->where('status', true)
                    ->where('visible', true)
                    ->get();
                $subcategories = $primarySubs->concat($secondarySubs)->unique('id')->values();
            }

            // 5. TAGS: usar originalBuilder (independientes por ahora) y filtrar solo tags activos y vigentes
            $tags = Item::getForeignMany($originalBuilder, ItemTag::class, Tag::class, 'tag_id');
            $nowSummary = \Carbon\Carbon::now();
            $tags = $tags->filter(function ($tag) use ($nowSummary) {
                if (!$tag->status || !$tag->visible) return false;
                if ($tag->start_date && \Carbon\Carbon::parse($tag->start_date)->isFuture()) return false;
                if ($tag->end_date && \Carbon\Carbon::parse($tag->end_date)->isPast()) return false;
                return true;
            })->values();

            // 6. AMENITIES: obtener amenidades que tienen items visibles
            try {
                $amenities = Amenity::select('amenities.*')
                    ->distinct()
                    ->join('item_amenity', 'amenities.id', '=', 'item_amenity.amenity_id')
                    ->join('items', 'items.id', '=', 'item_amenity.item_id')
                    ->where('items.status', true)
                    ->where('items.visible', true)
                    ->where('amenities.status', true)
                    ->where('amenities.visible', true)
                    ->orderBy('amenities.name', 'ASC')
                    ->get();
            } catch (\Throwable $e) {
                Log::error('Error obteniendo amenities: ' . $e->getMessage());
                // Fallback: obtener todas las amenidades activas
                $amenities = Amenity::where('status', true)
                    ->where('visible', true)
                    ->orderBy('name', 'ASC')
                    ->get();
            }

            // 7. ATTRIBUTES: obtener atributos activos con sus valores únicos para el catálogo (optimizado y filtrado por categoría/filtros)
            try {
                $attrQuery = DB::table('item_attribute')
                    ->join('attributes', 'attributes.id', '=', 'item_attribute.attribute_id')
                    ->join('items', 'items.id', '=', 'item_attribute.item_id')
                    ->where('attributes.status', true)
                    ->where('attributes.visible', true)
                    ->where('items.status', true)
                    ->where('items.visible', true)
                    ->where('items.review_status', 'approved')
                    ->whereNotNull('item_attribute.value')
                    ->where('item_attribute.value', '<>', '');

                // Filtrar dinámicamente atributos según la categoría o subcategoría activa (híbrido: principal o secundaria)
                if (!empty($categoryIds)) {
                    $attrQuery->where(function ($q) use ($categoryIds) {
                        $q->whereIn('items.category_id', $categoryIds)
                            ->orWhereIn('items.id', function ($sq) use ($categoryIds) {
                                $sq->select('item_id')->from('category_item')->whereIn('category_id', $categoryIds);
                            });
                    });
                } elseif (!empty($parentCategoryIds)) {
                    $attrQuery->where(function ($q) use ($parentCategoryIds) {
                        $q->whereIn('items.category_id', $parentCategoryIds)
                            ->orWhereIn('items.id', function ($sq) use ($parentCategoryIds) {
                                $sq->select('item_id')->from('category_item')->whereIn('category_id', $parentCategoryIds);
                            });
                    });
                }

                if (!empty($selectedSubcategories)) {
                    $subcatIds = [];
                    foreach ($selectedSubcategories as $sc) {
                        if (\Illuminate\Support\Str::isUuid($sc) || is_numeric($sc)) {
                            $subcatIds[] = $sc;
                        } else {
                            $scModel = SubCategory::where('slug', $sc)->first();
                            if ($scModel) $subcatIds[] = $scModel->id;
                        }
                    }
                    if (!empty($subcatIds)) {
                        $attrQuery->where(function ($q) use ($subcatIds) {
                            $q->whereIn('items.subcategory_id', $subcatIds)
                                ->orWhereIn('items.id', function ($sq) use ($subcatIds) {
                                    $sq->select('item_id')->from('item_sub_category')->whereIn('subcategory_id', $subcatIds);
                                });
                        });
                    }
                }

                if (!empty($selectedBrands)) {
                    $brandIds = [];
                    foreach ($selectedBrands as $bv) {
                        if (\Illuminate\Support\Str::isUuid($bv) || is_numeric($bv)) {
                            $brandIds[] = $bv;
                        } else {
                            $bModel = Brand::where('slug', $bv)->first();
                            if ($bModel) $brandIds[] = $bModel->id;
                        }
                    }
                    if (!empty($brandIds)) {
                        $attrQuery->whereIn('items.brand_id', $brandIds);
                    }
                }

                if (!empty($selectedTags)) {
                    $attrQuery->whereIn('items.id', function ($q) use ($selectedTags) {
                        $q->select('item_id')->from('item_tags')->whereIn('tag_id', $selectedTags);
                    });
                }

                $rows = $attrQuery->select([
                    'attributes.id',
                    'attributes.name',
                    'attributes.slug',
                    'attributes.type',
                    'attributes.unit',
                    'attributes.order_index',
                    'item_attribute.value'
                ])
                    ->distinct()
                    ->orderBy('attributes.order_index', 'ASC')
                    ->orderBy('attributes.name', 'ASC')
                    ->get();

                // Consultar configuraciones personalizadas de atributos y rangos por categoría si aplica
                $targetCatIds = !empty($categoryIds) ? $categoryIds : $parentCategoryIds;
                $catConfigs = !empty($targetCatIds)
                    ? DB::table('category_attribute')
                    ->whereIn('category_id', $targetCatIds)
                    ->get()
                    ->keyBy('attribute_id')
                    : collect([]);

                // Si no hay categoría seleccionada (ej. vista general de la tienda), consultar configuración global de tienda
                if (empty($targetCatIds)) {
                    $globalGen = General::where('correlative', 'global_catalog_filters')->first();
                    if ($globalGen && !empty($globalGen->description)) {
                        $gData = is_array($globalGen->description) ? $globalGen->description : json_decode($globalGen->description, true);
                        if (!empty($gData['attributes'])) {
                            $catConfigs = collect($gData['attributes'])->map(function ($a) {
                                return (object)[
                                    'attribute_id' => $a['id'],
                                    'order_index' => $a['order_index'] ?? 0,
                                    'display_type' => $a['display_type'] ?? 'default',
                                    'visible' => $a['visible'] ?? true,
                                    'ranges' => $a['ranges'] ?? [],
                                ];
                            })->keyBy('attribute_id');
                        }
                    }
                }

                $groupedAttrs = [];
                foreach ($rows as $row) {
                    if (!isset($groupedAttrs[$row->id])) {
                        $cfg = $catConfigs->get($row->id);
                        $isAttrVisible = $cfg && isset($cfg->visible) ? boolval($cfg->visible) : true;
                        if (!$isAttrVisible) {
                            continue;
                        }

                        $displayType = $cfg ? $cfg->display_type : 'default';
                        $attrRanges = [];
                        if ($cfg && !empty($cfg->ranges)) {
                            $attrRanges = is_string($cfg->ranges) ? json_decode($cfg->ranges, true) : $cfg->ranges;
                        }

                        $orderIndex = ($cfg && $cfg->order_index !== null && $cfg->order_index !== '')
                            ? intval($cfg->order_index)
                            : (intval($row->order_index) ?: 0);

                        $groupedAttrs[$row->id] = (object)[
                            'id' => $row->id,
                            'name' => $row->name,
                            'slug' => $row->slug,
                            'type' => $row->type,
                            'unit' => $row->unit,
                            'order_index' => $orderIndex,
                            'display_type' => $displayType,
                            'ranges' => is_array($attrRanges) ? $attrRanges : [],
                            'visible' => true,
                            'values' => []
                        ];
                    }

                    if (!isset($groupedAttrs[$row->id])) {
                        continue;
                    }

                    $rawVal = trim((string)$row->value);
                    if ($rawVal !== '') {
                        // Dividir valores múltiples si el producto tiene más de un valor (ej. "Rojo - Azul", "Interior, Exterior")
                        $tokens = preg_split('/\s+-\s+|,\s*|;\s*|\s+\/\s+|\r?\n/', $rawVal);
                        foreach ($tokens as $token) {
                            $tVal = trim($token);
                            if ($tVal !== '' && !in_array($tVal, $groupedAttrs[$row->id]->values)) {
                                $groupedAttrs[$row->id]->values[] = $tVal;
                            }
                        }
                    }
                }

                // Ordenar naturalmente los valores de cada atributo
                foreach ($groupedAttrs as $attrId => $attrObj) {
                    if (!empty($attrObj->values)) {
                        $allNumeric = true;
                        foreach ($attrObj->values as $v) {
                            if (!is_numeric($v)) {
                                $allNumeric = false;
                                break;
                            }
                        }
                        if ($allNumeric) {
                            usort($attrObj->values, fn($a, $b) => floatval($a) <=> floatval($b));
                        } else {
                            natcasesort($attrObj->values);
                            $attrObj->values = array_values($attrObj->values);
                        }
                    }
                }

                $attributes = collect(array_values(array_filter($groupedAttrs, fn($a) => !empty($a->values))))->sortBy('order_index')->values();
            } catch (\Throwable $e) {
                Log::error('Error obteniendo attributes en setPaginationSummary: ' . $e->getMessage());
                $attributes = collect([]);
            }

            // Calcular rango de precio (mínimo y máximo del producto con costo vigente de la categoría)
            $priceQuery = clone $originalBuilder;
            $priceQuery->getQuery()->limit = null;
            $priceQuery->getQuery()->offset = null;
            $priceQuery->getQuery()->orders = null;

            $targetPriceCategoryIds = !empty($categoryIds) ? $categoryIds : $parentCategoryIds;
            if (!empty($targetPriceCategoryIds)) {
                $priceQuery->where(function ($q) use ($targetPriceCategoryIds) {
                    $q->whereIn('items.category_id', $targetPriceCategoryIds)
                        ->orWhereIn('items.id', function ($sq) use ($targetPriceCategoryIds) {
                            $sq->select('item_id')->from('category_item')->whereIn('category_id', $targetPriceCategoryIds);
                        });
                });
            }
            $priceQuery->where('items.status', true)
                ->where('items.visible', true)
                ->where(function ($q) {
                    $q->where('items.final_price', '>', 0)
                        ->orWhere('items.price', '>', 0);
                });

            $priceField = DB::raw('COALESCE(NULLIF(items.final_price, 0), items.price)');
            $rawMin = $priceQuery->min($priceField);
            $rawMax = $priceQuery->max($priceField);

            if ($rawMin !== null && $rawMax !== null) {
                $catMinPrice = floor(floatval($rawMin));
                $catMaxPrice = ceil(floatval($rawMax));
                if ($catMinPrice === $catMaxPrice && $catMaxPrice > 0) {
                    $catMinPrice = max(0, $catMinPrice - 1);
                    $catMaxPrice = $catMaxPrice + 1;
                }
            } else {
                $catMinPrice = 0;
                $catMaxPrice = 0;
            }

            // Helper seguro para decodificar JSON recursivo / múltiple
            $parseJsonSafe = function ($value) {
                if (empty($value)) return [];
                while (is_string($value)) {
                    $decoded = json_decode($value, true);
                    if (!is_array($decoded) && !is_object($decoded)) {
                        break;
                    }
                    $value = $decoded;
                }
                return is_array($value) ? $value : [];
            };

            // Consultar configuración de precio: categoría específica vs tienda general
            $isSpecificCategory = !empty($targetPriceCategoryIds);
            $catPriceConfig = null;

            if ($isSpecificCategory) {
                // Categoría específica: buscar configuración propia de la categoría
                $categoryModel = Category::find($targetPriceCategoryIds[0]);
                if (!$categoryModel) {
                    $categoryModel = Category::where('slug', $targetPriceCategoryIds[0])->first();
                }
                if ($categoryModel && !empty($categoryModel->price_filter)) {
                    $catPriceConfig = $parseJsonSafe($categoryModel->price_filter);
                }
            } else {
                // Tienda / Catálogo General: consultar configuración global de tienda
                $globalGen = General::where('correlative', 'global_catalog_filters')->first();
                if ($globalGen && !empty($globalGen->description)) {
                    $gData = $parseJsonSafe($globalGen->description);
                    if (!empty($gData['price_filter'])) {
                        $catPriceConfig = $parseJsonSafe($gData['price_filter']);
                    }
                }
            }

            $rawCustomRanges = $catPriceConfig['ranges'] ?? [];
            if (is_string($rawCustomRanges)) {
                $rawCustomRanges = $parseJsonSafe($rawCustomRanges);
            }
            $validRanges = is_array($rawCustomRanges)
                ? array_values(array_filter($rawCustomRanges, fn($r) => is_array($r) && (!empty($r['label']) || isset($r['min']) || isset($r['max']))))
                : [];

            $configuredDisplayType = $catPriceConfig['display_type'] ?? null;

            if ($isSpecificCategory) {
                // En una categoría específica:
                // Solo muestra rangos personalizados si la categoría fue configurada explícitamente con display_type = 'ranges' y tiene rangos válidos propios.
                // Si está configurada como 'slider' o no tiene rangos propios configurados, SIEMPRE se muestra como slider continuo.
                if ($configuredDisplayType === 'ranges' && !empty($validRanges)) {
                    $priceDisplayType = 'ranges';
                    $customPriceRanges = $validRanges;
                } else {
                    $priceDisplayType = 'slider';
                    $customPriceRanges = [];
                }
            } else {
                // En la Tienda General:
                if ($configuredDisplayType === 'slider') {
                    $priceDisplayType = 'slider';
                    $customPriceRanges = [];
                } elseif (!empty($validRanges)) {
                    $priceDisplayType = 'ranges';
                    $customPriceRanges = $validRanges;
                } else {
                    $priceDisplayType = 'slider';
                    $customPriceRanges = [];
                }
            }

            $priceDiff = $catMaxPrice - $catMinPrice;
            $priceStep = isset($catPriceConfig['step']) && is_numeric($catPriceConfig['step']) && floatval($catPriceConfig['step']) > 0
                ? floatval($catPriceConfig['step'])
                : ($priceDiff > 1000 ? 50 : ($priceDiff > 200 ? 10 : ($priceDiff > 50 ? 5 : 1)));
            if ($priceDiff > 0 && $priceStep > $priceDiff) {
                $priceStep = 1;
            }

            return [
                'filterVisibility' => [
                    'show_category' => boolval($catPriceConfig['show_category'] ?? true),
                    'show_subcategory' => boolval($catPriceConfig['show_subcategory'] ?? true),
                    'show_price' => boolval($catPriceConfig['show_price'] ?? true),
                ],
                'priceRange' => [
                    'min' => $catMinPrice,
                    'max' => $catMaxPrice,
                    'step' => $priceStep,
                    'display_type' => $priceDisplayType,
                    'ranges' => $customPriceRanges,
                ],
                'priceRanges' => $ranges,
                'collections' => $collections,
                'categories' => $categories,
                'subcategories' => $subcategories,
                'brands' => $brands,
                'stores' => $stores,
                'tags' => $tags,
                'amenities' => $amenities,
                'attributes' => $attributes
            ];
        } catch (\Throwable $th) {
            Log::error('Error en setPaginationSummary: ' . $th->getMessage() . ' - Line: ' . $th->getLine());
            return [];
        }
    }

    public function verifyStock(Request $request)
    {
        $response = Response::simpleTryCatch(function () use ($request) {
            return Item::select(['id', 'price', 'discount', 'name', 'stock', 'stock_unlimited'])
                ->whereIn('id', $request->all())
                ->get();
        });
        return response($response->toArray(), $response->status);
    }
    public function verifyCombo2(Request $request)
    {
        ////dump($request->all());
        try {
            // Validar la solicitud
            $validated = $request->validate([
                'id' => 'required', // Asegúrate de que el producto exista
            ]);

            // Buscar combos donde el producto sea el principal
            $combos = Combo::whereHas('items', function ($query) use ($validated) {
                $query->where('item_id', $validated['id'])
                    ->where('is_main_item', true);
            })->with(['items' => function ($query) {
                $query->orderBy('is_main_item', 'desc'); // Ordenar para que el principal aparezca primero
            }])->get();

            ////dump($combos);

            // Verificar si hay combos
            if ($combos->isEmpty()) {
                return response()->json([
                    'status' => false,
                    'message' => 'El producto no es un producto principal en ningún combo.',
                ], 404);
            }

            // Formatear los datos de respuesta
            $result = $combos->map(function ($combo) {
                return [
                    'combo_id' => $combo->id,
                    'combo_name' => $combo->name,
                    'main_product' => $combo->items->firstWhere('pivot.is_main_item', true),
                    'associated_items' => $combo->items->filter(function ($item) {
                        return !$item->pivot->is_main_item;
                    }),
                ];
            });
            ////dump($result);
            return response()->json([
                'status' => true,
                'data' => $result,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function verifyCombo(Request $request): HttpResponse | ResponseFactory
    {
        $response = new Response();
        try {
            // Validar el correo electrónico
            $request->validate([
                'id' => 'required',
            ]);

            // Buscar al usuario por correo electrónico
            // Buscar combos donde el producto sea el principal
            $combos = Combo::whereHas('items', function ($query) use ($request) {
                $query->where('item_id', $request->id)
                    ->where('is_main_item', true);
            })->with([
                'items' => function ($query) {
                    $query->orderBy('is_main_item', 'desc'); // Ordenar para que el principal aparezca primero
                },
                'items.category', // Incluir la categoría del item
                'items.brand'     // Incluir la marca del item
            ])->get();

            ////dump($combos);

            // Verificar si hay combos
            if ($combos->isEmpty()) {
                $response->status = 400;
                $response->message = 'No productos relacionados';
            }

            // Formatear los datos de respuesta
            $result = $combos->map(function ($combo) {
                return [
                    'combo_id' => $combo->id,
                    'combo_name' => $combo->name,
                    'main_product' => $combo->items->firstWhere('pivot.is_main_item', true),
                    'associated_items' => $combo->items->filter(function ($item) {
                        return !$item->pivot->is_main_item;
                    }),
                ];
            });

            ////dump($result);

            // Respuesta exitosa
            $response->status = 200;
            $response->message = 'Se ha enviado un enlace para restablecer tu contraseña.';
            $response->data = $result;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        } finally {
            return response(
                $response->toArray(),
                $response->status
            );
        }
    }
    public function updateViews(Request $request)
    {
        ////dump($request->all());
        $product = Item::findOrFail($request->id); // Asegúrate de que el modelo sea el correcto
        if (!$product) {
            return response()->json(['error' => 'Producto no encontrado'], 404);
        }
        $product->increment('views'); // Incrementa en 1
        return response()->json(['success' => true, 'views' => $product->views]);
    }

    public function relationsItems(Request $request): HttpResponse | ResponseFactory
    {
        $response = new Response();
        try {
            $request->validate(['id' => 'required']);

            $product = Item::findOrFail($request->id);
            $filter  = $request->input('related_filter', 'category');
            $limit   = (int) $request->input('related_limit', 10);
            $hasIsMaster = $request->has('is_master');
            $isMasterVal = $request->input('is_master');

            $relatedItems = collect();

            // ── Prioridad 1: Relaciones individuales manuales ──────────────────
            $manualQuery = $product->manualRelated()
                ->withoutExpiredCampaignTags()
                ->with(['brand', 'category']);
            if ($hasIsMaster) {
                $manualQuery->where('items.is_master', $isMasterVal);
            }
            $manualRelated = $manualQuery->take($limit)->get();
            if ($manualRelated->isNotEmpty()) {
                $relatedItems = $manualRelated;
            }

            // ── Prioridad 2: Grupo de relacionados ────────────────────────────
            if ($relatedItems->isEmpty()) {
                $group = RelatedGroup::whereHas('allItems', function ($q) use ($product) {
                    $q->where('items.id', $product->id);
                })->where('status', true)->first();

                if ($group) {
                    $groupQuery = $group->items()
                        ->where('items.id', '!=', $product->id)
                        ->withoutExpiredCampaignTags()
                        ->with(['brand', 'category']);
                    if ($hasIsMaster) {
                        $groupQuery->where('items.is_master', $isMasterVal);
                    }
                    $relatedItems = $groupQuery->take($limit)->get();
                }
            }

            // ── Prioridad 3: Filtro dinámico (category / brand / etc.) ────────
            if ($relatedItems->isEmpty() && !in_array($filter, ['none', 'manual_or_group', 'manual'])) {
                $query = Item::where('id', '!=', $product->id)
                    ->where('status', true)
                    ->where('visible', true)
                    ->withoutExpiredCampaignTags()
                    ->with(['brand', 'category']);

                if ($hasIsMaster) {
                    $query->where('items.is_master', $isMasterVal);
                }

                switch ($filter) {
                    case 'brand':
                        $query->where('brand_id', $product->brand_id);
                        break;
                    case 'subcategory':
                        $query->where('subcategory_id', $product->subcategory_id);
                        break;
                    case 'collection':
                        $query->where('collection_id', $product->collection_id);
                        break;
                    default: // 'category'
                        $query->where('category_id', $product->category_id);
                        break;
                }

                $relatedItems = $query->take($limit)->get();
            }

            if ($relatedItems->isEmpty()) {
                $response->status = 400;
                $response->message = 'No hay productos relacionados.';
                return response($response->toArray(), $response->status);
            }

            $response->status = 200;
            $response->message = 'Productos relacionados encontrados.';
            $response->data = $relatedItems;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    /**
     * Sync manual related items for a specific product (individual mode)
     */
    public function syncRelatedItems(Request $request): HttpResponse | ResponseFactory
    {
        $response = new Response();
        try {
            $request->validate(['id' => 'required']);

            $product = Item::findOrFail($request->id);
            $itemIds = $request->input('related_item_ids', []);

            // Remove self just in case
            $itemIds = array_filter($itemIds, fn($rid) => $rid !== $product->id);

            $product->manualRelated()->sync($itemIds);

            $response->status = 200;
            $response->message = 'Productos relacionados guardados correctamente.';
            $response->data = $product->manualRelated()->get();
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    public function searchProduct(Request $request)
    {
        try {

            $query = $request->input('query');

            $resultados = Item::select('items.*')
                ->where('items.status', 1)
                ->where('items.visible', 1)
                ->withoutExpiredCampaignTags()
                ->where('items.name', 'like', "%$query%")
                ->whereIn('items.id', function ($subquery) {
                    $subquery->select(DB::raw('MIN(id)'))
                        ->from('items')
                        ->where('items.visible', 1)
                        ->groupBy('name');
                })
                ->join('categories', 'categories.id', 'items.category_id')
                ->where('categories.status', 1)
                ->where('categories.visible', 1)
                ->get();

            return response()->json([
                'status' => true,
                'data' => $resultados,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Agregar scope para productos más vendidos (mediante joins con sale_details)
     */
    public function scopeBestSellers($query, $limit = null)
    {
        $query = $query->select(['items.*', DB::raw('COALESCE(SUM(sale_details.quantity), 0) as total_sold')])
            ->leftJoin('sale_details', 'items.id', '=', 'sale_details.item_id')
            ->leftJoin('sales', function ($join) {
                $join->on('sale_details.sale_id', '=', 'sales.id')
                    ->where('sales.payment_status', '=', 'pagado'); // Solo ventas confirmadas
            })
            ->groupBy('items.id')
            ->orderBy('total_sold', 'DESC');

        if ($limit) {
            $query->limit($limit);
        }

        return $query;
    }

    /**
     * Scope para productos con mejor descuento 
     */
    public function scopeBestDiscounts($query, $limit = null)
    {
        $query = $query->where('discount_percent', '>', 0)
            ->orderBy('discount_percent', 'DESC');

        if ($limit) {
            $query->limit($limit);
        }

        return $query;
    }

    /**
     * Scope para productos más vistos
     */
    public function scopeMostViewed($query, $limit = null)
    {
        $query = $query->where('views', '>', 0)
            ->orderBy('views', 'DESC');

        if ($limit) {
            $query->limit($limit);
        }

        return $query;
    }

    /**
     * Get most sold products
     */
    public function mostSold(Request $request)
    {
        $response = new Response();
        try {
            $limit = $request->input('limit', 10);

            $products = Item::select(['items.*', DB::raw('COALESCE(SUM(sale_details.quantity), 0) as total_sold')])
                ->leftJoin('sale_details', 'items.id', '=', 'sale_details.item_id')
                ->leftJoin('sales', function ($join) {
                    $join->on('sale_details.sale_id', '=', 'sales.id')
                        ->where('sales.payment_status', '=', 'pagado');
                })
                ->where('items.status', true)
                ->where('items.visible', true)
                ->withoutExpiredCampaignTags()
                ->groupBy('items.id')
                ->having('total_sold', '>', 0)
                ->orderBy('total_sold', 'DESC')
                ->limit($limit)
                ->get();

            $response->status = 200;
            $response->message = 'Productos más vendidos obtenidos correctamente';
            $response->data = $products;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Get most viewed products
     */
    public function mostViewed(Request $request)
    {
        $response = new Response();
        try {
            $limit = $request->input('limit', 10);

            $products = Item::where('status', true)
                ->where('visible', true)
                ->withoutExpiredCampaignTags()
                ->where('views', '>', 0)
                ->orderBy('views', 'DESC')
                ->limit($limit)
                ->get();

            $response->status = 200;
            $response->message = 'Productos más visitados obtenidos correctamente';
            $response->data = $products;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Get products with best discounts
     */
    public function bestDiscounts(Request $request)
    {
        $response = new Response();
        try {
            $limit = $request->input('limit', 10);

            $products = Item::where('status', true)
                ->where('visible', true)
                ->withoutExpiredCampaignTags()
                ->where('discount_percent', '>', 0)
                ->orderBy('discount_percent', 'DESC')
                ->limit($limit)
                ->get();

            $response->status = 200;
            $response->message = 'Productos con mejores descuentos obtenidos correctamente';
            $response->data = $products;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }
        return response($response->toArray(), $response->status);
    }

    /**
     * Override paginate to handle special sorting for products
     */
    public function paginate(Request $request): HttpResponse|ResponseFactory
    {
        $response = new dxResponse();
        try {
            $withRelations = $request->has('with') ? explode(',', $request->with) : [];
            $instance = $this->setPaginationInstance($request, $this->model)->with($withRelations);
            $originalInstance = clone $instance;

            if ($request->group != null) {
                [$grouping] = $request->group;
                $selector = $grouping['selector'];
                if ($this->prefix4filter && !str_contains($selector, '.')) {
                    $selector = $this->prefix4filter . '.' . $selector;
                }
                $instance = $instance->select([
                    DB::raw("{$selector} AS 'key'")
                ])->groupBy($selector);
            }

            if (Auth::check()) {
                $table = $this->prefix4filter ? $this->prefix4filter : (new $this->model)->getTable();
                if (Schema::hasColumn($table, 'status')) {
                    $instance->whereNotNull($this->prefix4filter ? $this->prefix4filter . '.status' : 'status');
                }
            }

            if ($request->filter) {
                $instance->where(function ($query) use ($request) {
                    dxDataGrid::filter($query, $request->filter ?? [], false, $this->prefix4filter, [], [
                        'item_attribute.attribute_id',
                        'item_attribute.value',
                        'category.id',
                        'category.slug',
                        'category_id',
                        'subcategory.id',
                        'subcategory.slug',
                        'subcategory_id',
                        'item_tag.tag_id',
                        'tag_id',
                        'tag',
                    ]);
                });
            }

            // Custom hybrid filter handling for categories (principal o secundarias)
            $selectedCategoryFilters = $this->extractCategoryFilters($request);
            if (!empty($selectedCategoryFilters)) {
                $catIds = [];
                foreach ($selectedCategoryFilters as $val) {
                    if (is_numeric($val) || \Illuminate\Support\Str::isUuid($val)) {
                        $catIds[] = $val;
                    } else {
                        $c = Category::where('slug', $val)->first();
                        if ($c) $catIds[] = $c->id;
                    }
                }
                if (!empty($catIds)) {
                    $instance->where(function ($q) use ($catIds) {
                        $q->whereIn('items.category_id', $catIds)
                            ->orWhereIn('items.id', function ($sq) use ($catIds) {
                                $sq->select('item_id')->from('category_item')->whereIn('category_id', $catIds);
                            });
                    });
                }
            }

            // Custom hybrid filter handling for subcategories (principal o secundarias)
            $selectedSubcategoryFilters = $this->extractSubcategoryFilters($request);
            if (!empty($selectedSubcategoryFilters)) {
                $subcatIds = [];
                foreach ($selectedSubcategoryFilters as $val) {
                    if (is_numeric($val) || \Illuminate\Support\Str::isUuid($val)) {
                        $subcatIds[] = $val;
                    } else {
                        $sc = SubCategory::where('slug', $val)->first();
                        if ($sc) $subcatIds[] = $sc->id;
                    }
                }
                if (!empty($subcatIds)) {
                    $instance->where(function ($q) use ($subcatIds) {
                        $q->whereIn('items.subcategory_id', $subcatIds)
                            ->orWhereIn('items.id', function ($sq) use ($subcatIds) {
                                $sq->select('item_id')->from('item_sub_category')->whereIn('subcategory_id', $subcatIds);
                            });
                    });
                }
            }

            // Custom filter handling for attributes (subconsultas independientes para evitar colisiones de múltiples atributos)
            $attributeFilters = $this->extractAttributeFilters($request);
            if (!empty($attributeFilters)) {
                foreach ($attributeFilters as $attrId => $values) {
                    $uniqueValues = array_values(array_unique(array_filter($values, fn($v) => $v !== null && $v !== '')));
                    if (!empty($uniqueValues)) {
                        $instance->whereIn('items.id', function ($q) use ($attrId, $uniqueValues) {
                            $q->select('item_id')
                                ->from('item_attribute')
                                ->where('attribute_id', $attrId)
                                ->where(function ($subQ) use ($uniqueValues) {
                                    foreach ($uniqueValues as $val) {
                                        $subQ->orWhere(function ($matchQ) use ($val) {
                                            $matchQ->where('value', '=', $val)
                                                ->orWhere('value', 'LIKE', "{$val} - %")
                                                ->orWhere('value', 'LIKE', "% - {$val}")
                                                ->orWhere('value', 'LIKE', "% - {$val} - %")
                                                ->orWhere('value', 'LIKE', "{$val},%")
                                                ->orWhere('value', 'LIKE', "{$val}, %")
                                                ->orWhere('value', 'LIKE', "%,{$val}")
                                                ->orWhere('value', 'LIKE', "%, {$val}")
                                                ->orWhere('value', 'LIKE', "%,{$val},%")
                                                ->orWhere('value', 'LIKE', "%, {$val},%")
                                                ->orWhere('value', 'LIKE', "{$val};%")
                                                ->orWhere('value', 'LIKE', "{$val}; %")
                                                ->orWhere('value', 'LIKE', "%;{$val}")
                                                ->orWhere('value', 'LIKE', "%; {$val}")
                                                ->orWhere('value', 'LIKE', "%;{$val};%")
                                                ->orWhere('value', 'LIKE', "{$val}/%")
                                                ->orWhere('value', 'LIKE', "{$val} / %")
                                                ->orWhere('value', 'LIKE', "%/{$val}")
                                                ->orWhere('value', 'LIKE', "% / {$val}")
                                                ->orWhere('value', 'LIKE', "%/{$val}/%")
                                                ->orWhere('value', 'LIKE', "% / {$val} / %")
                                                ->orWhere('value', 'LIKE', "{$val}\n%")
                                                ->orWhere('value', 'LIKE', "%\n{$val}")
                                                ->orWhere('value', 'LIKE', "%\n{$val}\n%")
                                                ->orWhere('value', 'LIKE', "%{$val}%");
                                        });
                                    }
                                });
                        });
                    }
                }
            }

            // Custom filter handling for attribute ranges (rangos numéricos configurados por categoría)
            $attributeRanges = $request->input('attribute_ranges', []);
            if (is_string($attributeRanges)) {
                $attributeRanges = json_decode($attributeRanges, true);
            }
            if (is_array($attributeRanges) && !empty($attributeRanges)) {
                foreach ($attributeRanges as $attrId => $ranges) {
                    $validRanges = is_array($ranges) ? $ranges : [$ranges];
                    $validRanges = array_filter($validRanges, fn($r) => is_array($r) && (isset($r['min']) || isset($r['max'])));
                    if (!empty($validRanges)) {
                        $instance->whereIn('items.id', function ($q) use ($attrId, $validRanges) {
                            $q->select('item_id')
                                ->from('item_attribute')
                                ->where('attribute_id', $attrId)
                                ->where(function ($subQ) use ($validRanges) {
                                    foreach ($validRanges as $range) {
                                        $hasMin = isset($range['min']) && $range['min'] !== '' && $range['min'] !== null;
                                        $hasMax = isset($range['max']) && $range['max'] !== '' && $range['max'] !== null;
                                        $min = $hasMin ? floatval($range['min']) : 0;
                                        $max = $hasMax ? floatval($range['max']) : 999999999;

                                        $subQ->orWhereRaw("CAST(REGEXP_REPLACE(item_attribute.value, '[^0-9.]', '') AS DECIMAL(10,2)) BETWEEN ? AND ?", [$min, $max]);
                                    }
                                });
                        });
                    }
                }
            }

            // Custom filter handling for price ranges (rangos de precio por categoría o global)
            $priceRanges = $request->input('price_ranges', []);
            if (is_string($priceRanges)) {
                $priceRanges = json_decode($priceRanges, true);
            }
            if (is_array($priceRanges) && !empty($priceRanges)) {
                $validPriceRanges = array_filter($priceRanges, fn($r) => is_array($r) && (isset($r['min']) || isset($r['max'])));
                if (!empty($validPriceRanges)) {
                    $instance->where(function ($q) use ($validPriceRanges) {
                        foreach ($validPriceRanges as $range) {
                            $hasMin = isset($range['min']) && $range['min'] !== '' && $range['min'] !== null;
                            $hasMax = isset($range['max']) && $range['max'] !== '' && $range['max'] !== null;
                            $min = $hasMin ? floatval($range['min']) : 0;
                            $max = $hasMax ? floatval($range['max']) : 999999999;

                            $priceCol = DB::raw('COALESCE(NULLIF(items.final_price, 0), items.price)');
                            $q->orWhere(function ($subQ) use ($priceCol, $min, $max) {
                                $subQ->whereBetween($priceCol, [$min, $max]);
                            });
                        }
                    });
                }
            }

            // Custom filter handling for tags (validando estado y rango de fechas del tag)
            $selectedTagFilters = $this->extractTagFilters($request);
            if (!empty($selectedTagFilters)) {
                $tagIds = [];
                foreach ($selectedTagFilters as $val) {
                    if (is_numeric($val) || \Illuminate\Support\Str::isUuid($val)) {
                        $tagIds[] = $val;
                    } else {
                        $t = Tag::where('slug', $val)->first();
                        if ($t) $tagIds[] = $t->id;
                    }
                }
                if (!empty($tagIds)) {
                    $now = \Carbon\Carbon::now();
                    $instance->whereIn('items.id', function ($query) use ($tagIds, $now) {
                        $query->select('item_tags.item_id')
                            ->from('item_tags')
                            ->join('tags', 'tags.id', '=', 'item_tags.tag_id')
                            ->whereIn('item_tags.tag_id', $tagIds)
                            ->where('tags.status', true)
                            ->where('tags.visible', true)
                            ->where(function ($q) use ($now) {
                                $q->where(function ($sq) {
                                    $sq->whereNull('tags.start_date')->whereNull('tags.end_date');
                                })->orWhere(function ($sq) use ($now) {
                                    $sq->where(function ($d) use ($now) {
                                        $d->whereNull('tags.start_date')->orWhere('tags.start_date', '<=', $now);
                                    })->where(function ($d) use ($now) {
                                        $d->whereNull('tags.end_date')->orWhere('tags.end_date', '>=', $now);
                                    });
                                });
                            });
                    });
                }
            }

            // CUSTOM SORTING LOGIC FOR PRODUCTS
            if ($request->group == null) {
                if ($request->sort != null) {
                    foreach ($request->sort as $sorting) {
                        $selector = $sorting['selector'];
                        $desc = $sorting['desc'] ? 'DESC' : 'ASC';

                        switch ($selector) {
                            case 'most_sold':
                                // Para productos más vendidos, necesitamos hacer JOIN con sale_details y sales
                                $instance = $instance->leftJoin('sale_details as sd', 'items.id', '=', 'sd.item_id')
                                    ->leftJoin('sales as s', function ($join) {
                                        $join->on('sd.sale_id', '=', 's.id')
                                            ->where('s.payment_status', '=', 'pagado');
                                    })
                                    ->selectRaw('items.*, COALESCE(SUM(sd.quantity), 0) as total_sold')
                                    ->groupBy([
                                        'items.id',
                                        'items.slug',
                                        'items.name',
                                        'items.summary',
                                        'items.description',
                                        'items.price',
                                        'items.discount',
                                        'items.final_price',
                                        'items.discount_percent',
                                        'items.banner',
                                        'items.image',
                                        'items.category_id',
                                        'items.subcategory_id',
                                        'items.brand_id',
                                        'items.is_new',
                                        'items.offering',
                                        'items.recommended',
                                        'items.featured',
                                        'items.visible',
                                        'items.status',
                                        'items.created_at',
                                        'items.updated_at',
                                        'items.sku',
                                        'items.stock',
                                        'items.url',
                                        'items.views',
                                        'items.collection_id',
                                        'items.color',
                                        'items.color_type',
                                        'items.color_hex',
                                        'items.color_hex_secondary',
                                        'items.texture'
                                    ])
                                    ->orderBy('total_sold', $desc);
                                break;

                            case 'best_discount':
                                // Para mejores descuentos, mostrar solo productos con descuento
                                $instance = $instance->where('items.discount_percent', '>', 0)
                                    ->orderBy('items.discount_percent', $desc);
                                break;

                            case 'most_viewed':
                            case 'views':
                                // Para más visitados, ordenar por views
                                $instance = $instance->orderBy('items.views', $desc);
                                break;

                            case 'discount_percent':
                                // Ordenar por porcentaje de descuento
                                $instance = $instance->orderBy('items.discount_percent', $desc);
                                break;

                            case 'offering':
                                // Productos en oferta (con descuento > 0) primero
                                $instance = $instance->orderByRaw('CASE WHEN items.discount_percent > 0 THEN 0 ELSE 1 END ASC')
                                    ->orderBy('items.discount_percent', 'DESC');
                                break;

                            case 'is_new':
                                // Productos nuevos primero
                                $instance = $instance->orderByRaw('CASE WHEN items.is_new = 1 THEN 0 ELSE 1 END ASC')
                                    ->orderBy('items.created_at', 'DESC');
                                break;

                            case 'featured':
                                // Productos destacados primero
                                $instance = $instance->orderByRaw('CASE WHEN items.featured = 1 THEN 0 ELSE 1 END ASC')
                                    ->orderBy('items.created_at', 'DESC');
                                break;

                            case 'recommended':
                                // Productos recomendados primero
                                $instance = $instance->orderByRaw('CASE WHEN items.recommended = 1 THEN 0 ELSE 1 END ASC')
                                    ->orderBy('items.created_at', 'DESC');
                                break;

                            default:
                                // Ordenamiento estándar
                                if ($this->prefix4filter && !str_contains($selector, '.')) {
                                    $selector = $this->prefix4filter . '.' . $selector;
                                }
                                $instance = $instance->orderBy($selector, $desc);
                                break;
                        }

                        // Solo aplicamos el primer criterio de ordenación para evitar conflictos
                        break;
                    }
                } else {
                    $instance->orderBy($this->prefix4filter ? $this->prefix4filter . '.id' : 'id', 'ASC');
                }
            }

            $totalCount = 0;
            if ($request->requireTotalCount) {
                $instance4count = clone $instance;
                $instance4count->getQuery()->groups = null;
                if ($request->group != null) {
                    $selector = $request->group[0]['selector'];
                    if ($this->prefix4filter && !str_contains($selector, '.')) {
                        $selector = $this->prefix4filter . '.' . $selector;
                    }
                    $totalCount = $instance4count->distinct()->count(DB::raw($selector));
                } else {
                    if ($this->prefix4filter) {
                        $totalCount = $instance4count->distinct()->count($this->prefix4filter . '.id');
                    } else {
                        $totalCount = $instance4count->distinct()->count('id');
                    }
                }
            }

            $jpas = $request->isLoadingAll
                ? $instance->get()
                : $instance->skip($request->skip ?? 0)->take($request->take ?? 10)->get();

            $response->status = 200;
            $response->message = 'Operación correcta';
            $response->data = $jpas;
            $response->summary = $this->setPaginationSummary($request, $instance, $originalInstance);
            $response->totalCount = $totalCount;
        } catch (\Throwable $th) {
            $response->message = $th->getMessage() . ' Ln.' . $th->getLine();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    /**
     * Convert slugs to IDs for filters
     */
    public function convertSlugsToIds(Request $request)
    {
        $response = new Response();
        try {
            $result = [];

            // Convert category slugs to IDs

            if ($request->has('category_slugs') && !empty($request->category_slugs)) {
                $categorySlugs = is_array($request->category_slugs) ? $request->category_slugs : explode(',', $request->category_slugs);
                $categoryIds = Category::whereIn('slug', $categorySlugs)->pluck('id')->toArray();
                $result['category_ids'] = $categoryIds;
            }

            // Convert brand slugs to IDs
            if ($request->has('brand_slugs') && !empty($request->brand_slugs)) {
                $brandSlugs = is_array($request->brand_slugs) ? $request->brand_slugs : explode(',', $request->brand_slugs);
                $brandIds = Brand::whereIn('slug', $brandSlugs)->pluck('id')->toArray();
                $result['brand_ids'] = $brandIds;
            }

            // Convert subcategory slugs to IDs
            if ($request->has('subcategory_slugs') && !empty($request->subcategory_slugs)) {

                $subcategorySlugs = is_array($request->subcategory_slugs) ? $request->subcategory_slugs : explode(',', $request->subcategory_slugs);

                $subcategoryIds = SubCategory::whereIn('slug', $subcategorySlugs)->pluck('id')->toArray();

                $result['subcategory_ids'] = $subcategoryIds; // Devolver el array completo, no solo el primer elemento
            }

            // Convert collection slugs to IDs
            if ($request->has('collection_slugs') && !empty($request->collection_slugs)) {
                $collectionSlugs = is_array($request->collection_slugs) ? $request->collection_slugs : explode(',', $request->collection_slugs);
                $collectionIds = Collection::whereIn('slug', $collectionSlugs)->pluck('id')->toArray();
                $result['collection_ids'] = $collectionIds;
            }

            if ($request->has('store_slugs') && !empty($request->store_slugs)) {
                $storeSlugs = is_array($request->store_slugs) ? $request->store_slugs : explode(',', $request->store_slugs);
                $storeIds = Store::whereIn('slug', $storeSlugs)->pluck('id')->toArray();
                $result['store_ids'] = $storeIds;
            }

            $response->status = 200;
            $response->message = 'Slugs convertidos correctamente';
            $response->data = $result;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Get tags that have visible and active products
     */
    public function getTags()
    {
        $response = new Response();

        try {
            Tag::detachExpiredCampaignsProducts();
            $tags = DB::table('tags')
                ->leftJoin('item_tags', 'tags.id', '=', 'item_tags.tag_id')
                ->leftJoin('items', function ($join) {
                    $join->on('item_tags.item_id', '=', 'items.id')
                        ->where('items.status', true)
                        ->where('items.visible', true);
                })
                ->where('tags.status', true)
                ->where('tags.visible', true)
                ->where(function ($query) {
                    $query->where('tags.menu', true)
                        ->orWhere('tags.menu', 1);
                })
                // Solo tags activos: permanentes (sin fechas) o promocionales dentro del rango de fecha y hora actual
                ->where(function ($query) {
                    $now = \Carbon\Carbon::now();
                    $query->where(function ($sq) {
                        $sq->whereNull('tags.start_date')->whereNull('tags.end_date');
                    })->orWhere(function ($sq) use ($now) {
                        $sq->where(function ($d) use ($now) {
                            $d->whereNull('tags.start_date')->orWhere('tags.start_date', '<=', $now);
                        })->where(function ($d) use ($now) {
                            $d->whereNull('tags.end_date')->orWhere('tags.end_date', '>=', $now);
                        });
                    });
                })
                ->select(
                    'tags.id',
                    'tags.menu',
                    'tags.featured',
                    'tags.order_index',
                    'tags.name',
                    'tags.description',
                    'tags.icon',
                    'tags.background_color',
                    'tags.text_color',
                    'tags.image',
                    'tags.promotional_status',
                    'tags.start_date',
                    'tags.end_date',
                    DB::raw('COUNT(items.id) as items_count')
                )
                ->groupBy(
                    'tags.id',
                    'tags.menu',
                    'tags.featured',
                    'tags.order_index',
                    'tags.name',
                    'tags.description',
                    'tags.icon',
                    'tags.background_color',
                    'tags.text_color',
                    'tags.image',
                    'tags.promotional_status',
                    'tags.start_date',
                    'tags.end_date'
                )
                ->orderByRaw('COALESCE(tags.order_index, 999999) asc')
                ->orderBy('tags.name', 'asc')
                ->get();

            $response->status = 200;
            $response->message = 'Tags activos obtenidos correctamente';
            $response->data = $tags;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage() . ' Ln.' . $th->getLine();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    /**
     * Get combos that contain a specific item
     */
    public function getItemCombos(Request $request, $itemId)
    {
        $response = new Response();

        try {
            $combos = Combo::whereHas('items', function ($query) use ($itemId) {
                $query->where('item_id', $itemId)
                    ->where('is_main_item', 1);
            })
                ->with(['items' => function ($query) {
                    $query->select('items.id', 'items.name', 'items.image', 'items.final_price');
                }])
                ->where('visible', true)
                ->where('status', 1)
                ->get();

            $formattedCombos = $combos->map(function ($combo) {
                return [
                    'id' => $combo->id,
                    'name' => $combo->name,
                    'price' => $combo->price,
                    'discount' => $combo->discount ?? 0,
                    'final_price' => $combo->final_price ?: $combo->price,
                    'discount_percent' => $combo->discount_percent ?? 0,
                    'image' => $combo->image ?: ($combo->items->first()->image ?? null),
                    'type' => 'combo',
                    'combo_items' => $combo->items->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'name' => $item->name,
                            'image' => $item->image,
                            'price' => $item->final_price,
                            'quantity' => $item->pivot->quantity ?? 1,
                            'is_main_item' => $item->pivot->is_main_item ?? false
                        ];
                    }),
                ];
            });

            $response->status = 200;
            $response->message = 'Combos obtenidos correctamente';
            $response->data = $formattedCombos;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage() . ' Ln.' . $th->getLine();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    public function getMasters(Request $request)
    {
        $response = new Response();
        try {

            $items = Item::where('is_master', true)
                ->where('status', true)
                ->where('visible', true)
                ->withoutExpiredCampaignTags()
                ->orderBy('order_index', 'asc')
                ->get();

            $response->status = 200;
            $response->message = 'Productos maestros obtenidos correctamente';
            $response->data = $items;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        } finally {
            return response($response->toArray(), $response->status);
        }
    }

    /**
     * Extraer términos de búsqueda del array de filtros de manera recursiva
     */
    private function extractSearchTerms($filter, &$searchTerms)
    {
        if (!is_array($filter)) return;

        foreach ($filter as $item) {
            if (is_array($item)) {
                // Si es un array de condición [campo, operador, valor]
                if (
                    count($item) === 3 &&
                    ($item[1] === 'contains' || $item[1] === 'like') &&
                    (in_array($item[0], ['name', 'summary', 'description']))
                ) {
                    $searchTerms[] = $item[2];
                } else {
                    // Recursión para arrays anidados
                    $this->extractSearchTerms($item, $searchTerms);
                }
            }
        }
    }

    /**
     * Extraer filtros de atributos tanto de 'attribute_values' como del formato DevExtreme en 'filter'
     */
    private function extractAttributeFilters(Request $request): array
    {
        $attributeFilters = [];

        // 1. Si viene como parámetro directo 'attribute_values'
        if ($request->has('attribute_values')) {
            $raw = $request->input('attribute_values');
            if (is_string($raw)) {
                $raw = json_decode($raw, true);
            }
            if (is_array($raw)) {
                foreach ($raw as $attrId => $vals) {
                    $vals = is_array($vals) ? $vals : [$vals];
                    $vals = array_filter($vals, fn($v) => $v !== null && $v !== '');
                    if (!empty($vals)) {
                        $attributeFilters[$attrId] = array_values($vals);
                    }
                }
            }
        }

        // 2. Si viene dentro del array de 'filter' de DevExtreme
        if ($request->has('filter') && is_array($request->filter)) {
            $this->extractAttributeFiltersFromDevExtreme($request->filter, $attributeFilters);
        }

        return $attributeFilters;
    }

    /**
     * Extraer condiciones de item_attribute del array de DevExtreme recursivamente
     */
    private function extractAttributeFiltersFromDevExtreme($filter, array &$attributeFilters): void
    {
        if (!is_array($filter)) return;

        // Caso: [ ["item_attribute.attribute_id", "=", attrId], "and", ["item_attribute.value", "contains", v] ]
        if (count($filter) >= 3 && is_array($filter[0]) && is_array($filter[2])) {
            $f0 = $filter[0];
            $f2 = $filter[2];
            if (isset($f0[0], $f0[2], $f2[0], $f2[2])) {
                if ($f0[0] === 'item_attribute.attribute_id' && ($f2[0] === 'item_attribute.value' || $f2[0] === 'item_attribute.value')) {
                    $attrId = $f0[2];
                    $val = $f2[2];
                    if (!isset($attributeFilters[$attrId])) {
                        $attributeFilters[$attrId] = [];
                    }
                    if (!in_array($val, $attributeFilters[$attrId])) {
                        $attributeFilters[$attrId][] = $val;
                    }
                    return;
                }
            }
        }

        // Recursión para arrays anidados
        foreach ($filter as $item) {
            if (is_array($item)) {
                $this->extractAttributeFiltersFromDevExtreme($item, $attributeFilters);
            }
        }
    }

    /**
     * Extraer filtros de categoría (id o slug) del request
     */
    private function extractCategoryFilters(Request $request): array
    {
        $categories = [];
        if ($request->has('category_id')) {
            $cat = $request->input('category_id');
            $categories = is_array($cat) ? $cat : [$cat];
        }

        if ($request->filter) {
            $this->extractEntityFiltersFromDevExtreme($request->filter, ['category.id', 'category.slug', 'category_id', 'category'], $categories);
        }

        return array_values(array_unique(array_filter($categories, fn($v) => !empty($v))));
    }

    /**
     * Extraer filtros de subcategoría (id o slug) del request
     */
    private function extractSubcategoryFilters(Request $request): array
    {
        $subcategories = [];
        if ($request->has('subcategory_id')) {
            $sub = $request->input('subcategory_id');
            $subcategories = is_array($sub) ? $sub : [$sub];
        }

        if ($request->filter) {
            $this->extractEntityFiltersFromDevExtreme($request->filter, ['subcategory.id', 'subcategory.slug', 'subcategory_id', 'subcategory'], $subcategories);
        }

        return array_values(array_unique(array_filter($subcategories, fn($v) => !empty($v))));
    }

    /**
     * Extraer filtros de tags (id o slug) del request
     */
    private function extractTagFilters(Request $request): array
    {
        $tags = [];
        if ($request->has('tag_id')) {
            $t = $request->input('tag_id');
            $tags = is_array($t) ? $t : explode(',', $t);
        } elseif ($request->has('tag')) {
            $t = $request->input('tag');
            $tags = is_array($t) ? $t : explode(',', $t);
        }

        if ($request->filter) {
            $this->extractEntityFiltersFromDevExtreme($request->filter, ['item_tag.tag_id', 'tag_id', 'tag'], $tags);
        }

        return array_values(array_unique(array_filter($tags, fn($v) => !empty($v))));
    }

    /**
     * Extraer valores de campos específicos de un filtro tipo DevExtreme recursivamente
     */
    private function extractEntityFiltersFromDevExtreme($filter, array $targets, array &$results): void
    {
        if (!is_array($filter)) return;

        // Caso: [selector, operator, value]
        if (count($filter) >= 3 && is_string($filter[0])) {
            if (in_array($filter[0], $targets) && in_array($filter[1], ['=', '=='])) {
                $val = $filter[2];
                if (!in_array($val, $results)) {
                    $results[] = $val;
                }
            }
            return;
        }

        // Caso: array anidado o compuesto
        foreach ($filter as $item) {
            if (is_array($item)) {
                $this->extractEntityFiltersFromDevExtreme($item, $targets, $results);
            }
        }
    }
}
