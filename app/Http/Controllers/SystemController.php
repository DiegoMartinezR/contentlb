<?php

namespace App\Http\Controllers;

use App\Models\Faq;
use App\Models\General;
use App\Models\Post;
use App\Models\Aboutus;
use App\Models\Store;
use App\Models\Category;
use App\Models\Setting;
use App\Models\System;
use App\Models\SystemColor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use SoDe\Extend\Crypto;
use SoDe\Extend\File;
use SoDe\Extend\JSON;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use SoDe\Extend\Array2;

class SystemController extends BasicController
{
    public $model = System::class;
    public $reactView = 'System';
    public $reactRootView = 'public';

    public function setReactViewProperties(Request $request)
    {
        $path = $request->server('REQUEST_URI') ?? '/';
        $pathOnly = parse_url($path, PHP_URL_PATH) ?: '/';
        $cacheKey = "react_view_props_" . md5($pathOnly);

        $pages = Cache::remember('global_pages_json', 3600, function () {
            return JSON::parse(File::get(storage_path('app/pages.json')));
        });
        $components = Cache::remember('global_components_json', 3600, function () {
            return collect(JSON::parse(File::get(storage_path('app/components.json'))))->keyBy('id');
        });

        $props = Cache::remember($cacheKey, 600, function () use ($request, $pathOnly, $pages, $components) {
            $props = [
                'systems' => [],
                'params' => []
            ];

            $fonts = [
                'title' => [
                    'name' => Setting::get('title-font-name'),
                    'url' => Setting::get('title-font-url'),
                    'source' => Setting::get('title-font-source')
                ],
                'paragraph' => [
                    'name' => Setting::get('paragraph-font-name'),
                    'url' => Setting::get('paragraph-font-url'),
                    'source' => Setting::get('paragraph-font-source')
                ]
            ];

            if ($pathOnly === '/base-template') {
                $props['systems'] = System::whereNull('page_id')->get();
                $props['page'] = ['name' => 'Template base'];
                $props['reactData'] = $props['page'];
                $props['reactData']['colors'] = SystemColor::all();
                $generals_keys = ['currency', 'igv_checkout', 'igv_type'];
                foreach ($props['systems'] as $system) {
                    if ($system->component == 'content') continue;
                    $parent = collect($components)->firstWhere('id', $system->component);
                    if (!$parent) continue;
                    $component = collect($parent['options'] ?? [])->firstWhere('id', $system->value);
                    if (isset($component['generals'])) {
                        $generals_keys = array_merge($generals_keys, $component['generals']);
                    }
                }
                $props['generals'] = General::whereIn('correlative', array_unique($generals_keys))->get();
                $props['reactData']['fonts'] = $fonts;
                return $props;
            }

            $page = collect($pages)->filter(function ($item) use ($pathOnly) {
                $path2check = isset($item['pseudo_path']) && $item['pseudo_path'] ?  $item['pseudo_path'] : $item['path'];
                return strpos($pathOnly, $path2check) === 0; // Filtra las páginas que comienzan con el path
            })->sortByDesc(function ($item) {
                return strlen($item['pseudo_path'] ?? $item['path']);
            })->first();

            if (!$page) {
                // Before aborting, check if this might be a referral code
                // Extract the potential UUID from the path (remove leading slash)
                $potentialUuid = ltrim($pathOnly, '/');

                // Check if it looks like a UUID and if a user exists with this UUID
                if (preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i', $potentialUuid)) {
                    $user = \App\Models\User::where('uuid', $potentialUuid)->first();
                    if ($user) {
                        // It's a valid referral code, redirect to home with ref parameter
                        // This allows the CheckReferral middleware to set the cookie
                        return redirect('/?ref=' . $user->uuid);
                    }
                }

                // Not a page and not a referral code, show 404
                abort(404);
            }

            $page['using'] = $page['using'] ?? [];

            $props['page'] = $page;
            $props['reactData'] = $page;
            $props['reactData']['colors'] = SystemColor::all();

            // Fuentes if exists
            $props['reactData']['fonts'] = $fonts;

            // Detectar si la página actual corresponde a un Item específico (ej: /product/{slug})
            $currentProduct = null;
            if (isset($page['using'])) {
                foreach ($page['using'] as $pKey => $pUsing) {
                    if (($pUsing['model'] ?? null) === 'Item') {
                        $paramVal = $request->route($pKey) ?? $request->$pKey ?? null;
                        if (!$paramVal && isset($page['path']) && strpos($page['path'], '{' . $pKey . '}') !== false) {
                            $pattern = '#^' . preg_replace('/\{[a-zA-Z0-9_]+\}/', '([^/]+)', $page['path']) . '$#';
                            if (preg_match($pattern, $pathOnly, $matches)) {
                                $paramVal = $matches[1] ?? null;
                            }
                        }
                        if ($paramVal) {
                            $field = $pUsing['field'] ?? 'slug';
                            $currentProduct = \App\Models\Item::where($field, $paramVal)
                                ->withoutExpiredCampaignTags()
                                ->first();
                            break;
                        }
                    }
                }
            }

            $systems = [];
            if (isset($page['extends_base']) && $page['extends_base']) {
                $systems = System::whereNull('page_id')->orWhere('page_id', $page['id'])->get();
            } else {
                $systems = System::where('page_id', $page['id'])->get();
            }

            // Include all SEO generals by default plus currency
            $generals_keys = [
                'is_ecommerce',
                'currency',
                'whatsapp_advisors',
                'additional_shipping_costs',
                'site_title',
                'site_description',
                'site_keywords',
                'og_title',
                'og_description',
                'og_image',
                'og_url',
                'twitter_title',
                'twitter_description',
                'twitter_image',
                'twitter_card',
                'favicon',
                'canonical_url',
                'importation_flete',
                'importation_servicio',
                'importation_seguro',
                'importation_derecho_arancelario',
                'igv_checkout',
                'igv_type',
            ];

            $jsons = [];
            foreach ($systems as $key => $system) {
                if ($system->component == 'content') continue;
                $parent = collect($components)->firstWhere('id', $system->component);
                if (!$parent) continue;
                $component = collect($parent['options'] ?? [])->firstWhere('id', $system->value);
                if (isset($component['using'])) {
                    $using = 'App\\Models\\' . $component['using']['model'];
                    $query = $using::select($component['using']['fields'] ?? ['*']);

                    if (isset($component['using']['with'])) {
                        $query->with($component['using']['with']);
                    }

                    $hasViewsOrder = false;
                    if ($system->filters) {
                        foreach ($system->filters as $field) {
                            if (in_array($field, ['ignoreVisibility', 'ignoreStatus'])) continue;
                            if ($field === 'views') {
                                // Productos más vistos de la web con el contador numérico 'views'
                                $hasViews = (new $using)->where('views', '>', 0)
                                    ->where('visible', true)
                                    ->where('status', true)
                                    ->exists();
                                if ($hasViews) {
                                    $query->where('views', '>', 0);
                                    $query->orderBy('views', 'desc');
                                    $hasViewsOrder = true;
                                } else {
                                    // Si no hay productos con vistas en el contador, marcar vacío para activar fallback random
                                    $query->whereRaw('0 = 1');
                                }
                            } elseif ($field === 'most_view') {
                                // Productos marcados manualmente con el switch 'Más visto' (campo booleano en /admin/items)
                                $hasMostView = (new $using)->where('most_view', true)
                                    ->where('visible', true)
                                    ->where('status', true)
                                    ->exists();
                                if ($hasMostView) {
                                    $query->where('most_view', true);
                                } else {
                                    // Si no hay productos con el switch 'Más visto' activo, marcar vacío para activar fallback random
                                    $query->whereRaw('0 = 1');
                                }
                            } elseif ($field === 'recently_viewed') {
                                // Productos recientemente vistos:
                                // Como el historial se gestiona en el cliente (localStorage), el servidor carga como fallback inicial
                                // los productos con el switch booleano 'most_view' en true.
                                $hasMostView = (new $using)->where('most_view', true)
                                    ->where('visible', true)
                                    ->where('status', true)
                                    ->exists();
                                if ($hasMostView) {
                                    $query->where('most_view', true);
                                } else {
                                    // Si no hay productos con 'most_view' activo, forzar fallback a productos aleatorios
                                    $query->whereRaw('0 = 1');
                                }
                            } else {
                                // Aplicar filtro booleano para otros campos (featured, recommended, offering, is_new, etc.)
                                $query->where($field, true);
                            }
                        }
                    }

                    if ($system->filters_method) {
                        $method = $system->filters_method;
                        $methodValues = $system->filters_method_values;
                        $relation = $query->getModel()->$method();
                        $foreignKey = $relation->getLocalKeyName();
                        $query->whereIn($foreignKey, $methodValues);
                    }


                    if (isset($component['using']['limit'])) {
                        $query->limit($component['using']['limit']);
                    }

                    // aquí filtrar visible & status
                    $table = (new $using)->getTable();
                    $columns = \Illuminate\Support\Facades\Cache::remember('schema_columns_' . $table, 86400, function () use ($table) {
                        return \Illuminate\Support\Facades\Schema::getColumnListing($table);
                    });

                    if (in_array('visible', $columns) && !Array2::find($system->filters ?? [], fn($x) => $x == 'ignoreVisibility')) {
                        $query->where($table . '.visible', true);
                    }
                    if (in_array('status', $columns) && !Array2::find($system->filters ?? [], fn($x) => $x == 'ignoreStatus')) {
                        $query->where($table . '.status', true);
                    }

                    // Si el modelo es Item, excluir productos con campañas de etiquetas expiradas o inactivas
                    if ($component['using']['model'] === 'Item') {
                        $query->withoutExpiredCampaignTags();
                    }

                    // Si estamos en una página de producto (ej: /product/{slug}), excluir el producto actual
                    if ($currentProduct && $component['using']['model'] === 'Item') {
                        $query->where($table . '.id', '!=', $currentProduct->id);
                    }

                    // Si el modelo es Slider, filtrar por campaña (Tag) en vivo o por fechas propias si no tiene campaña
                    if ($component['using']['model'] === 'Slider') {
                        $nowSlider = \Carbon\Carbon::now()->format('Y-m-d H:i:s');
                        $this->applySliderScheduleFilter($query, $table, $nowSlider);
                    }

                    // Priorizar orden por 'order_index' si existe (orden primario),
                    // y luego por 'updated_at' como orden secundario si está disponible.
                    if (in_array('order_index', $columns)) {
                        $query->orderBy($table . '.order_index', 'asc');
                        if (in_array('updated_at', $columns)) {
                            $query->orderBy($table . '.updated_at', 'desc');
                        }
                    } else {
                        // Ordenar por updated_at para respetar los cambios más recientes en campos booleanos
                        // Solo si no hay un ordenamiento por 'views' previamente definido
                        if (!$hasViewsOrder && in_array('updated_at', $columns)) {
                            $query->orderBy($table . '.updated_at', 'desc');
                        }
                    }

                    $shortID = Crypto::short();
                    $system->itemsId = $shortID;
                    $items = $query->get();

                    // Fallback a productos random en caso no tenga datos para el filtro (o no haya vistas registradas)
                    if ($items->isEmpty() && $component['using']['model'] === 'Item') {
                        $fallbackQuery = (new $using)->newQuery()->select($component['using']['fields'] ?? ['*']);
                        $fallbackQuery->withoutExpiredCampaignTags();
                        if (isset($component['using']['with'])) {
                            $fallbackQuery->with($component['using']['with']);
                        }
                        if (in_array('visible', $columns)) $fallbackQuery->where('visible', true);
                        if (in_array('status', $columns)) $fallbackQuery->where('status', true);
                        if ($currentProduct) {
                            $fallbackQuery->where('id', '!=', $currentProduct->id);
                        }
                        // Si se seleccionaron categorías en filters_method_values, intentar primero con esas categorías
                        if (!empty($system->filters_method_values)) {
                            $fallbackQuery->whereIn('category_id', $system->filters_method_values);
                        }
                        if (isset($component['using']['limit'])) {
                            $fallbackQuery->limit($component['using']['limit']);
                        }
                        $fallbackQuery->inRandomOrder();
                        $items = $fallbackQuery->get();

                        // Si aún estuviera vacío (ej: categorías seleccionadas no tienen productos), buscar random general
                        if ($items->isEmpty()) {
                            $fallbackQueryAll = (new $using)->newQuery()->select($component['using']['fields'] ?? ['*']);
                            $fallbackQueryAll->withoutExpiredCampaignTags();
                            if (isset($component['using']['with'])) {
                                $fallbackQueryAll->with($component['using']['with']);
                            }
                            if (in_array('visible', $columns)) $fallbackQueryAll->where('visible', true);
                            if (in_array('status', $columns)) $fallbackQueryAll->where('status', true);
                            if ($currentProduct) {
                                $fallbackQueryAll->where('id', '!=', $currentProduct->id);
                            }
                            if (isset($component['using']['limit'])) {
                                $fallbackQueryAll->limit($component['using']['limit']);
                            }
                            $fallbackQueryAll->inRandomOrder();
                            $items = $fallbackQueryAll->get();
                        }
                    }

                    $props['systemItems'][$shortID] = $items;

                    if ($component['using']['model'] === 'Slider' && !isset($props['reactData']['firstActiveSliderImage'])) {
                        $sortedItems = $items->sortBy(function ($item) {
                            return $item->order_index ?? 0;
                        });
                        $firstItem = $sortedItems->first();
                        if ($firstItem) {
                            $props['reactData']['firstActiveSliderImage'] = $firstItem->bg_image;
                            $props['reactData']['firstActiveSliderImageMobile'] = $firstItem->bg_image_mobile ?? $firstItem->bg_image;
                        }
                    }
                }

                if (isset($component['json'])) {
                    foreach ($component['json'] as $key => $value) {
                        if (isset($jsons[$key])) continue;
                        $jsons[$key] = JSON::parse(File::get($value));
                    }
                }

                if (isset($component['generals'])) {
                    $generals_keys = array_merge($generals_keys, $component['generals']);
                }
            }

            $props['systems'] = $systems;
            $props['jsons'] = $jsons;

            // Caché para los generales de esta página específica
            $generals_keys = array_unique($generals_keys);
            sort($generals_keys);
            $generals_cache_key = 'generals_set_' . md5(implode('|', $generals_keys));

            $props['generals'] = Cache::remember($generals_cache_key, 3600, function () use ($generals_keys) {
                return General::whereIn('correlative', $generals_keys)->get();
            });
            $props['params'] = $request->route() ? $request->route()->parameters() : [];
            $props['filteredData'] = [];

            // Detectar qué recursos pesados se necesitan realmente
            $requiredResources = [];
            foreach ($systems as $system) {
                $compDef = $components->get($system->component);
                if ($compDef && isset($compDef['using']['model'])) {
                    $requiredResources[] = strtolower($compDef['using']['model']);
                }
            }

            // Carga condicional de recursos globales (Solo si se necesitan)
            if (in_array('store', $requiredResources)) {
                $props['stores'] = Cache::remember('global_stores_active', 3600, function () {
                    return Store::where('status', true)->get();
                });
            }
            if (in_array('faq', $requiredResources)) {
                $props['faqs'] = Cache::remember('global_faqs_active', 3600, function () {
                    return Faq::where('status', true)->get();
                });
            }
            if (in_array('post', $requiredResources)) {
                $props['postsLatest'] = Post::where('status', true)
                    ->orderBy('created_at', 'desc')
                    ->take(5)
                    ->get();
            }

            // Categorías ligeras (Cacheado por 1 hora)
            $props['categorias'] = Cache::remember('global_categories_nav', 3600, function () {
                return Category::where('status', true)
                    ->select(['id', 'name', 'slug', 'image', 'banner', 'is_megamenu', 'is_megamenu_ofertas', 'order_index'])
                    ->with(['subcategories' => function ($q) {
                        $q->where('sub_categories.status', true)->where('sub_categories.visible', true);
                    }])
                    ->orderBy('order_index', 'asc')
                    ->get();
            });

            // Tags promocionales / campañas para el menú del header (tiempo real)
            $nowTag = \Carbon\Carbon::now();
            $props['campaignTags'] = \App\Models\Tag::forItems()
                ->where('tags.status', true)
                ->where('tags.visible', true)
                ->where(function ($q) {
                    $q->where('tags.menu', true)
                        ->orWhere('tags.menu', 1);
                })
                ->where(function ($q) use ($nowTag) {
                    $q->where(function ($sq) {
                        $sq->whereNull('tags.start_date')->whereNull('tags.end_date');
                    })->orWhere(function ($sq) use ($nowTag) {
                        $sq->where(function ($d) use ($nowTag) {
                            $d->whereNull('tags.start_date')->orWhere('tags.start_date', '<=', $nowTag);
                        })->where(function ($d) use ($nowTag) {
                            $d->whereNull('tags.end_date')->orWhere('tags.end_date', '>=', $nowTag);
                        });
                    });
                })
                ->orderByRaw('COALESCE(tags.order_index, 999999) asc')
                ->orderBy('tags.name', 'asc')
                ->get();
            // Procesar el campo 'using'
            foreach ($page['using'] as $key => $using) {
                $model = $using['model'] ?? null;
                $field = $using['field'] ?? null;
                $value = $request->route($key) ?? $request->$key ?? null;
                $relations = $using['relations'] ?? [];

                Log::info('SEO DEBUG', [
                    'key' => $key,
                    'value' => $value,
                    'model' => $model,
                    'field' => $field
                ]);

                if ($model && $field && $value) {
                    // Cargar un registro específico
                    $class = 'App\\Models\\' . $model;
                    $itemQuery = $class::with($relations)->where($field, $value);
                    if ($model === 'Item') {
                        $itemQuery->withoutExpiredCampaignTags();
                    }
                    $result = $itemQuery->first();
                    if (!$result) {
                        abort(404);
                    }
                    $props['filteredData'][$key] = $result;
                    // Espejamos también bajo la clave del modelo (ej: 'Item')
                    // para que el frontend pueda leerlo desde filteredData.Item
                    $props['filteredData'][$model] = $result;
                    if ($key === 'slug') {
                        $props['reactData'][$model] = $result;
                    }
                } elseif ($model) {
                    // Cargar todos los registros
                    $class = 'App\\Models\\' . $model;
                    $query = $class::select($using['fields'] ?? ['*']);
                    if ($model === 'Item') {
                        $query->withoutExpiredCampaignTags();
                    }
                    $table = (new $class)->getTable();
                    $columns = \Illuminate\Support\Facades\Cache::remember('schema_columns_' . $table, 86400, function () use ($table) {
                        return \Illuminate\Support\Facades\Schema::getColumnListing($table);
                    });

                    if (in_array('visible', $columns)) {
                        $query->where('visible', true);
                    }
                    if (in_array('status', $columns)) {
                        $query->where('status', true);
                    }
                    if (isset($using['relations'])) {
                        $query->with($using['relations']);
                    }
                    $props['filteredData'][$key] = $query->get();
                } elseif (isset($using['static'])) {
                    $props['filteredData'][$key] = $using['static'];
                }
            }

            $props['headerPosts'] = Cache::remember('global_posts_header', 3600, function () {
                return Post::select(['id', 'name', 'slug', 'image', 'summary', 'category_id', 'created_at', 'post_date'])
                    ->with(['category' => function ($q) {
                        $q->select(['id', 'name']);
                    }])
                    ->where('status', true)
                    ->latest()
                    ->take(3)
                    ->get();
            });
            $props['postsLatest'] = Cache::remember('global_posts_latest', 3600, function () {
                return Post::select(['id', 'name', 'slug', 'image', 'summary', 'category_id', 'created_at', 'post_date'])
                    ->with(['category' => function ($q) {
                        $q->select(['id', 'name']);
                    }])
                    ->where('status', true)
                    ->latest()
                    ->take(6)
                    ->get();
            });
            $props['textstatic'] = Cache::remember('global_aboutus_static', 3600, function () {
                return Aboutus::select(['id', 'name', 'description', 'image', 'visible', 'status'])
                    ->where('visible', true)
                    ->where('status', true)
                    ->get();
            });

            return $props;
        });

        // === RECARGA EN TIEMPO REAL (FUERA DE CACHÉ DE 10 MIN) PARA ELEMENTOS CON CAMPAÑAS / HORARIOS ===
        $nowLive = \Carbon\Carbon::now()->format('Y-m-d H:i:s');

        // 1. Sliders en vivo: reflejan al instante inicio/fin de campaña y desvinculaciones
        if (!empty($props['systems']) && isset($props['systemItems'])) {
            $firstSliderUpdated = false;
            foreach ($props['systems'] as $system) {
                if ($system->component == 'content' || empty($system->itemsId)) continue;
                $parent = $components->get($system->component);
                if (!$parent) continue;
                $component = collect($parent['options'] ?? [])->firstWhere('id', $system->value);
                if (!isset($component['using']['model'])) continue;

                if ($component['using']['model'] === 'Slider') {
                    $sliderClass = 'App\\Models\\Slider';
                    $sliderQuery = $sliderClass::select($component['using']['fields'] ?? ['*']);
                    if (isset($component['using']['with'])) {
                        $sliderQuery->with($component['using']['with']);
                    }
                    $sliderQuery->with(['tag' => function ($tq) {
                        $tq->withCount(['items' => function ($iq) {
                            $iq->where('items.status', true)
                                ->where('items.visible', true)
                                ->withoutExpiredCampaignTags();
                        }]);
                    }]);
                    if ($system->filters) {
                        foreach ($system->filters as $field) {
                            if (in_array($field, ['ignoreVisibility', 'ignoreStatus'])) continue;
                            $sliderQuery->where($field, true);
                        }
                    }
                    if ($system->filters_method) {
                        $method = $system->filters_method;
                        $methodValues = $system->filters_method_values;
                        $relation = $sliderQuery->getModel()->$method();
                        $foreignKey = $relation->getLocalKeyName();
                        $sliderQuery->whereIn($foreignKey, $methodValues);
                    }
                    if (isset($component['using']['limit'])) {
                        $sliderQuery->limit($component['using']['limit']);
                    }
                    $sliderTable = (new $sliderClass)->getTable();
                    if (!Array2::find($system->filters ?? [], fn($x) => $x == 'ignoreVisibility')) {
                        $sliderQuery->where($sliderTable . '.visible', true);
                    }
                    if (!Array2::find($system->filters ?? [], fn($x) => $x == 'ignoreStatus')) {
                        $sliderQuery->where($sliderTable . '.status', true);
                    }

                    $this->applySliderScheduleFilter($sliderQuery, $sliderTable, $nowLive);

                    $sliderQuery->orderBy($sliderTable . '.order_index', 'asc')
                        ->orderBy($sliderTable . '.updated_at', 'desc');

                    $liveSliders = $sliderQuery->get()->map(function ($slider) {
                        if (!empty($slider->tag_id) && $slider->tag && ($slider->tag->items_count ?? 0) > 0) {
                            $campaignUrl = '/tienda?tag=' . $slider->tag_id;
                            $slider->campaign_tag_url = $campaignUrl;
                            $slider->button_link = $campaignUrl;
                        }
                        return $slider;
                    });
                    $props['systemItems'][$system->itemsId] = $liveSliders;

                    if (!$firstSliderUpdated) {
                        $firstSlider = $liveSliders->first();
                        if ($firstSlider) {
                            $props['reactData']['firstActiveSliderImage'] = $firstSlider->bg_image;
                            $props['reactData']['firstActiveSliderImageMobile'] = $firstSlider->bg_image_mobile ?? $firstSlider->bg_image;
                        } else {
                            unset($props['reactData']['firstActiveSliderImage'], $props['reactData']['firstActiveSliderImageMobile']);
                        }
                        $firstSliderUpdated = true;
                    }
                } elseif ($component['using']['model'] === 'Item') {
                    $cachedItems = $props['systemItems'][$system->itemsId] ?? collect();
                    if ($cachedItems instanceof \Illuminate\Support\Collection && $cachedItems->isNotEmpty()) {
                        $itemIds = $cachedItems->pluck('id')->filter()->values()->all();
                        if (!empty($itemIds)) {
                            $validIds = \App\Models\Item::whereIn('id', $itemIds)
                                ->withoutExpiredCampaignTags()
                                ->pluck('id')
                                ->flip();
                            $props['systemItems'][$system->itemsId] = $cachedItems
                                ->filter(fn($it) => isset($validIds[$it->id]))
                                ->values();
                        }
                    }
                }
            }
        }

        // 2. Tags promocionales / campañas del menú en tiempo real
        $props['campaignTags'] = \App\Models\Tag::forItems()
            ->where('tags.status', true)
            ->where('tags.visible', true)
            ->where(function ($q) {
                $q->where('tags.menu', true)
                    ->orWhere('tags.menu', 1);
            })
            ->where(function ($q) use ($nowLive) {
                $q->where(function ($sq) {
                    $sq->whereNull('tags.start_date')->whereNull('tags.end_date');
                })->orWhere(function ($sq) use ($nowLive) {
                    $sq->where(function ($d) use ($nowLive) {
                        $d->whereNull('tags.start_date')->orWhere('tags.start_date', '<=', $nowLive);
                    })->where(function ($d) use ($nowLive) {
                        $d->whereNull('tags.end_date')->orWhere('tags.end_date', '>', $nowLive);
                    });
                });
            })
            ->orderByRaw('COALESCE(tags.order_index, 999999) asc')
            ->orderBy('tags.name', 'asc')
            ->get();

        // Asignar reactData desde props (ya sea desde caché o recién generado)
        if (isset($props['reactData'])) {
            $this->reactData = $props['reactData'];
        }

        // Solo enviar las páginas necesarias (o ninguna si el frontend ya las tiene)
        $props['pages'] = $pages;

        // OPTIMIZACIÓN CRÍTICA: Filtrar el diccionario de componentes. 
        // Solo enviamos las definiciones que la página actual REALMENTE necesita.
        $usedComponents = [];
        foreach ($props['systems'] as $system) {
            if ($system->component == 'content') continue;
            $usedComponents[] = $system->component;
        }
        $props['components'] = collect($components)->only(array_unique($usedComponents));

        return $props;
    }

    /**
     * Aplica filtro de vigencia por campaña (Tag) o por fechas propias del slider.
     * - Con campaña (tag_id): se rige exclusivamente por el estado y fechas/horas vivas del Tag.
     * - Sin campaña (tag_id IS NULL): se rige por las fechas propias del slider (o permanente si son null).
     */
    private function applySliderScheduleFilter($query, string $table, string $nowStr): void
    {
        $query->where(function ($q) use ($nowStr, $table) {
            $q->where(function ($noTag) use ($nowStr, $table) {
                $noTag->whereNull($table . '.tag_id')
                    ->where(function ($sq) use ($nowStr, $table) {
                        $sq->whereNull($table . '.start_date')
                            ->orWhere($table . '.start_date', '<=', $nowStr);
                    })
                    ->where(function ($sq) use ($nowStr, $table) {
                        $sq->whereNull($table . '.end_date')
                            ->orWhere($table . '.end_date', '>', $nowStr);
                    });
            })->orWhere(function ($withTag) use ($nowStr, $table) {
                $withTag->whereNotNull($table . '.tag_id')
                    ->whereHas('tag', function ($tq) use ($nowStr) {
                        $tq->where('status', true)
                            ->where('visible', true)
                            ->where(function ($sq) use ($nowStr) {
                                $sq->whereNull('start_date')
                                    ->orWhere('start_date', '<=', $nowStr);
                            })
                            ->where(function ($sq) use ($nowStr) {
                                $sq->whereNull('end_date')
                                    ->orWhere('end_date', '>', $nowStr);
                            });
                    });
            });
        });
    }
    public function handleReferralRoot(\Illuminate\Http\Request $request, $referral_code)
    {
        // 1. Check if referral_code is a valid user (uuid)
        $user = \App\Models\User::where('uuid', $referral_code)->first();

        // 2. If user exists, queue cookie and redirect to Home
        if ($user) {
            // 43200 minutes = 30 days
            \Illuminate\Support\Facades\Cookie::queue('referral_code', $user->uuid, 43200);
            return redirect('/?ref=' . $user->uuid);
        }

        // 3. Fallback: If not a user code, show 404 (or handle as normal 404)
        abort(404);
    }
}
