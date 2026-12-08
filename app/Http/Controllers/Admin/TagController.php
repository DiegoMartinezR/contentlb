<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Item;
use App\Models\ItemTag;
use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TagController extends BasicController
{
    public $model = Tag::class;
    public $reactView = 'Admin/Tags';
    public $imageFields = ['image','icon'];
    public $defaultOrderBy = 'order_index'; // Ordenar por order_index por defecto
    public $manageFillable = [Tag::class];

    public function setPaginationInstance(Request $request, string $model)
    {
        Tag::detachExpiredCampaignsProducts();
        return $model::select()->withCount('items');
    }

    /**
     * Aplicar filtro para mostrar solo tags de items
     */
    public function beforeIndex(Request $request)
    {
        Tag::detachExpiredCampaignsProducts();
        return [
            'filter' => function($query) {
                $query->where(function($q) {
                    $q->where('tag_type', 'item')
                      ->orWhereNull('tag_type'); // Para compatibilidad con tags existentes
                });
            }
        ];
    }

    /**
     * Establecer el tipo de tag antes de guardar
     */
    public function beforeSave(Request $request)
    {
        $data = $request->all();
        $data['tag_type'] = 'item';
        if ($request->has('menu')) {
            $data['menu'] = $request->boolean('menu');
        }
        if (array_key_exists('start_date', $data) && (empty($data['start_date']) || trim($data['start_date']) === '')) {
            $data['start_date'] = null;
        }
        if (array_key_exists('end_date', $data) && (empty($data['end_date']) || trim($data['end_date']) === '')) {
            $data['end_date'] = null;
        }
        return $data;
    }

    public function boolean(Request $request)
    {
        $res = parent::boolean($request);
        $this->clearCache();
        return $res;
    }

    public function afterSave(Request $request, $jpa, $isNew)
    {
        // Si la campaña ya finalizó según su fecha y hora de fin, eliminar cualquier producto asociado
        if ($jpa && $jpa->end_date && \Carbon\Carbon::now()->gte($jpa->end_date)) {
            ItemTag::where('tag_id', $jpa->id)->delete();
            $this->clearCache();
            return null;
        }

        if ($jpa && $request->has('sync_items')) {
            $rawIds = $request->input('item_ids', []);
            if (is_string($rawIds)) {
                $decoded = json_decode($rawIds, true);
                $rawIds = is_array($decoded) ? $decoded : array_filter(explode(',', $rawIds));
            }
            $selectedIds = array_values(array_unique(array_filter((array) $rawIds, fn($v) => !empty(trim((string) $v)))));

            $expandedIds = [];
            if (!empty($selectedIds)) {
                $selectedItems = Item::select(['id', 'is_master', 'agrupador'])
                    ->whereIn('id', $selectedIds)
                    ->get();

                $masterAgrupadores = [];
                foreach ($selectedItems as $item) {
                    $expandedIds[$item->id] = true;
                    if ($item->is_master && !empty($item->agrupador)) {
                        $masterAgrupadores[] = $item->agrupador;
                    }
                }

                // Si se seleccionó un producto master, asociar también todas sus variaciones
                if (!empty($masterAgrupadores)) {
                    $variantIds = Item::whereIn('agrupador', array_unique($masterAgrupadores))
                        ->pluck('id');
                    foreach ($variantIds as $vId) {
                        $expandedIds[$vId] = true;
                    }
                }
            }

            $finalItemIds = array_keys($expandedIds);

            if (empty($finalItemIds)) {
                ItemTag::where('tag_id', $jpa->id)->delete();
            } else {
                ItemTag::where('tag_id', $jpa->id)
                    ->whereNotIn('item_id', $finalItemIds)
                    ->delete();

                foreach ($finalItemIds as $itemId) {
                    ItemTag::updateOrCreate([
                        'item_id' => $itemId,
                        'tag_id' => $jpa->id,
                    ]);
                }
            }
        }

        $this->clearCache();
        return null;
    }

    /**
     * Buscar productos (masters y no masters/variaciones) para asociar a una etiqueta/campaña
     */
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
                ->limit(30)
                ->get();

            // Contar variaciones para los productos master retornados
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

    /**
     * Obtener los productos actualmente asociados a una etiqueta/campaña
     */
    public function getItems(string $id)
    {
        try {
            Tag::detachExpiredCampaignsProducts();
            $tag = Tag::findOrFail($id);

            // Si la campaña ya finalizó, asegurar que no tenga productos asociados
            if ($tag->end_date && \Carbon\Carbon::now()->gte($tag->end_date)) {
                ItemTag::where('tag_id', $tag->id)->delete();
                return response()->json([
                    'status' => 200,
                    'data' => [],
                    'total_linked_count' => 0,
                    'is_expired' => true,
                    'message' => 'Esta campaña programada ya finalizó. Los productos asociados se han eliminado automáticamente.',
                ]);
            }

            $linkedItems = $tag->items()
                ->select([
                    'items.id',
                    'items.name',
                    'items.sku',
                    'items.image',
                    'items.price',
                    'items.final_price',
                    'items.color',
                    'items.size',
                    'items.is_master',
                    'items.agrupador',
                ])
                ->orderByDesc('items.is_master')
                ->orderBy('items.name', 'asc')
                ->get();

            $linkedMasterAgrupadores = $linkedItems
                ->filter(fn($it) => $it->is_master && !empty($it->agrupador))
                ->pluck('agrupador')
                ->unique()
                ->values()
                ->all();

            $variantCounts = [];
            if (!empty($linkedMasterAgrupadores)) {
                $variantCounts = Item::select('agrupador', DB::raw('COUNT(*) as total'))
                    ->whereIn('agrupador', $linkedMasterAgrupadores)
                    ->where('is_master', false)
                    ->groupBy('agrupador')
                    ->pluck('total', 'agrupador')
                    ->toArray();
            }

            // Agrupar: si el master está asociado, sus variaciones ya vienen cubiertas bajo el master
            $masterSet = array_flip($linkedMasterAgrupadores);
            $displayItems = $linkedItems->filter(function ($it) use ($masterSet) {
                if (!$it->is_master && !empty($it->agrupador) && isset($masterSet[$it->agrupador])) {
                    return false;
                }
                return true;
            })->values()->map(function ($it) use ($variantCounts) {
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
                'data' => $displayItems,
                'total_linked_count' => $linkedItems->count(),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 400,
                'message' => $e->getMessage(),
                'data' => [],
                'total_linked_count' => 0,
            ], 400);
        }
    }

    /**
     * Desasociar / eliminar todos los productos asociados a esta campaña (etiqueta)
     */
    public function detachItems(string $id)
    {
        try {
            $tag = Tag::findOrFail($id);
            $deleted = ItemTag::where('tag_id', $tag->id)->delete();
            $this->clearCache();

            return response()->json([
                'status' => 200,
                'success' => true,
                'detached_count' => $deleted,
                'message' => "Se desasociaron {$deleted} productos de la campaña \"{$tag->name}\".",
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 400,
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    public function delete(Request $request, $id)
    {
        $res = parent::delete($request, $id);
        $this->clearCache();
        return $res;
    }

    /**
     * Actualiza el estado promocional de todos los tags
     */
    public function updatePromotionalStatus(Request $request)
    {
        try {
            $detachedCount = Tag::detachExpiredCampaignsProducts();
            $tags = Tag::forItems()->get();
            $updated = 0;
            $stats = [
                'permanent' => 0,
                'active' => 0,
                'expired' => 0,
            ];

            foreach ($tags as $tag) {
                $oldStatus = $tag->promotional_status;
                $tag->updatePromotionalStatus();
                
                if ($oldStatus !== $tag->promotional_status) {
                    $tag->save();
                    $updated++;
                }
                
                $stats[$tag->promotional_status]++;
            }

            return response()->json([
                'success' => true,
                'message' => 'Estados promocionales de tags de productos actualizados correctamente',
                'data' => [
                    'updated' => $updated,
                    'total' => $tags->count(),
                    ...$stats
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error al actualizar estados: ' . $e->getMessage()
            ], 500);
        }
    }
}
