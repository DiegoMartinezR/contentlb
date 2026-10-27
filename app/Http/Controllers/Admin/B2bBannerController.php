<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\B2bBanner;
use App\Models\B2bBannerItem;
use App\Models\Item;
use Illuminate\Http\Request;
use SoDe\Extend\Response;

class B2bBannerController extends BasicController
{
    public $model = B2bBanner::class;
    public $reactView = 'Admin/B2bBanners';
    public $imageFields = ['image'];
    public $defaultOrderBy = 'order_index';
    public $with4get = ['items'];

    public function beforeSave(Request $request)
    {
        $items = $request->input('items', []);
        if (is_string($items)) {
            $items = json_decode($items, true);
        }

        if (!is_array($items) || count($items) < 2) {
            throw new \Exception('Debe anexar como mínimo 2 productos del catálogo.');
        }

        $body = $request->all();
        $body['visible'] = filter_var($request->input('visible', true), FILTER_VALIDATE_BOOLEAN);

        return $body;
    }

    public function afterSave(Request $request, object $jpa, ?bool $isNew)
    {
        $items = $request->input('items', []);
        if (is_string($items)) {
            $items = json_decode($items, true);
        }

        if (is_array($items)) {
            // Eliminar anexos anteriores y recrear en el orden correspondiente
            B2bBannerItem::where('b2b_banner_id', $jpa->id)->delete();

            foreach ($items as $idx => $itemData) {
                $itemId = is_array($itemData) ? ($itemData['id'] ?? $itemData['item_id'] ?? null) : $itemData;
                if ($itemId) {
                    B2bBannerItem::create([
                        'b2b_banner_id' => $jpa->id,
                        'item_id' => $itemId,
                        'order_index' => $idx,
                    ]);
                }
            }
        }
    }

    public function show($id)
    {
        $banner = B2bBanner::with(['items'])->find($id);
        if (!$banner) {
            return response()->json(['message' => 'Banner B2B no encontrado'], 404);
        }

        return response()->json($banner);
    }

    public function get(Request $request, string $id)
    {
        $response = Response::simpleTryCatch(function () use ($id) {
            $jpa = B2bBanner::with(['items'])->find($id);
            if (!$jpa) {
                throw new \Exception('El banner B2B solicitado no existe');
            }
            return $jpa;
        });

        return response($response->toArray(), $response->status);
    }
}
