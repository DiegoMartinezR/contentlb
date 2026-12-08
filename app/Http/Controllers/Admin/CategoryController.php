<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use SoDe\Extend\Crypto;

class CategoryController extends BasicController
{
    public $model = Category::class;
    public $reactView = 'Admin/Categories';
    public $imageFields = ['banner', 'image'];
    public $defaultOrderBy = 'order_index'; // Ordenar por order_index por defecto
    public $booleanLimits = [
        'featured' => [
            'max' => 10,
            'general' => 'limit.categories.featured',
            'label' => 'categorías destacadas',
            'message' => 'Solo se permiten :max categorías destacadas.'
        ],
    ];

    public function setPaginationInstance(Request $request, string $model)
    {
        return $model::with(['featuredItem']);
    }

    public function beforeSave(Request $request)
    {
        $body = parent::beforeSave($request);

        // Just pass the banners JSON as-is, we'll process images in save() override
        if ($request->has('banners')) {
            $body['banners'] = json_decode($request->input('banners'), true);
        }

        // Process stores JSON array
        if ($request->has('stores')) {
            $storesData = $request->input('stores');
            $body['stores'] = is_string($storesData) ? json_decode($storesData, true) : $storesData;
        }

        $body['is_perception_taxable'] = $request->boolean('is_perception_taxable');
        $body['hide_title'] = $request->boolean('hide_title');
        if ($request->has('is_megamenu')) {
            $body['is_megamenu'] = $request->boolean('is_megamenu');
        }
        if ($request->has('is_megamenu_ofertas')) {
            $body['is_megamenu_ofertas'] = $request->boolean('is_megamenu_ofertas');
        }

        // Exclusividad mutua: sólo 1 switch puede estar activo a la vez (o ninguno)
        if (!empty($body['is_megamenu']) && !empty($body['is_megamenu_ofertas'])) {
            $body['is_megamenu_ofertas'] = false;
        }
        if ($request->has('text_position')) {
            $body['text_position'] = $request->input('text_position');
        }
        $body['featured_item_id'] = $request->input('featured_item_id') ?: null;
        if ($request->has('focus_point_x') && $request->input('focus_point_x') !== null && $request->input('focus_point_x') !== '') {
            $body['focus_point_x'] = floatval($request->input('focus_point_x'));
        }
        if ($request->has('focus_point_y') && $request->input('focus_point_y') !== null && $request->input('focus_point_y') !== '') {
            $body['focus_point_y'] = floatval($request->input('focus_point_y'));
        }

        return $body;
    }

    public function save(\Illuminate\Http\Request $request): \Illuminate\Http\Response|\Illuminate\Routing\ResponseFactory
    {
        $response = new \SoDe\Extend\Response();
        try {
            // Log ALL files in request
            Log::info('CategoryController - FILES en request:', [
                'all_files' => array_keys($request->allFiles()),
                'has_banner_image_0' => $request->hasFile('banner_image_0'),
                'file_details' => $request->file('banner_image_0') ? [
                    'name' => $request->file('banner_image_0')->getClientOriginalName(),
                    'size' => $request->file('banner_image_0')->getSize()
                ] : 'no file'
            ]);

            $body = $this->beforeSave($request);

            Log::info('CategoryController - Body después de beforeSave:', [
                'has_banners' => isset($body['banners']),
                'banners' => $body['banners'] ?? null
            ]);

            $snake_case = 'category';

            // Process standard image fields (banner, image)
            foreach ($this->imageFields as $field) {
                $deleteFlag = $request->input($field . '_delete');

                if ($deleteFlag === 'DELETE') {
                    if (isset($body['id'])) {
                        $existingRecord = $this->model::find($body['id']);
                        if ($existingRecord && $existingRecord->{$field}) {
                            $oldFilename = $existingRecord->{$field};
                            if (!\SoDe\Extend\Text::has($oldFilename, '.')) {
                                $oldFilename = "{$oldFilename}.enc";
                            }
                            $oldPath = "images/{$snake_case}/{$oldFilename}";
                            Storage::delete($oldPath);
                        }
                    }
                    $body[$field] = null;
                    continue;
                }

                if (!$request->hasFile($field)) continue;

                if (isset($body['id'])) {
                    $existingRecord = $this->model::find($body['id']);
                    if ($existingRecord && $existingRecord->{$field}) {
                        $oldFilename = $existingRecord->{$field};
                        if (!\SoDe\Extend\Text::has($oldFilename, '.')) {
                            $oldFilename = "{$oldFilename}.enc";
                        }
                        $oldPath = "images/{$snake_case}/{$oldFilename}";
                        Storage::delete($oldPath);
                    }
                }

                $full = $request->file($field);
                $body[$field] = \App\Http\Controllers\BasicController::saveImage($full, $snake_case);
            }
 
            // Process banner images from JSON array
            if (isset($body['banners']) && is_array($body['banners'])) {
                foreach ($body['banners'] as $index => $banner) {
                    $fieldName = "banner_image_{$index}";
 
                    if ($request->hasFile($fieldName)) {
                        $file = $request->file($fieldName);
                        $body['banners'][$index]['image'] = \App\Http\Controllers\BasicController::saveImage($file, $snake_case);
 
                        Log::info('CategoryController - Imagen de banner guardada:', [
                            'index' => $index,
                            'filename' => $body['banners'][$index]['image']
                        ]);
                    }
                }
            }

            Log::info('CategoryController - Body final antes de save:', [
                'has_banners' => isset($body['banners']),
                'banners' => $body['banners'] ?? null
            ]);

            // Find or create
            $jpa = $this->model::find(isset($body['id']) ? $body['id'] : null);

            if (!$jpa) {
                $body['slug'] = \SoDe\Extend\Crypto::randomUUID();
                $jpa = $this->model::create($body);
                $isNew = true;
            } else {
                $jpa->update($body);
                $isNew = false;
            }

            Log::info('CategoryController - Después de update:', [
                'banners_in_model' => $jpa->banners
            ]);

            $data = $this->afterSave($request, $jpa, $isNew);
            if ($data) {
                return $data;
            }

            $response->status = 200;
            $response->message = 'Operacion correcta';
            $this->clearCache();
        } catch (\Throwable $th) {
            Log::error('CategoryController - Error:', [
                'message' => $th->getMessage(),
                'line' => $th->getLine()
            ]);
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response(
            $response->toArray(),
            $response->status
        );
    }

    public function boolean(Request $request)
    {
        $body = $request->all();
        if (empty($body)) {
            $body = json_decode($request->getContent(), true) ?? [];
        }

        $id = $body['id'] ?? $request->id;
        $field = (string) ($body['field'] ?? $request->route('field') ?? $request->field ?? '');
        $rawValue = $body['value'] ?? $request->value;
        $value = filter_var($rawValue, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

        // Exclusividad mutua: Al activar Megamenú Tienda, apagar Megamenú Ofertas
        if ($field === 'is_megamenu' && $value === true) {
            $record = Category::findOrFail($id);
            $record->is_megamenu = true;
            $record->is_megamenu_ofertas = false;
            $record->save();

            $this->clearCache();
            return response()->json([
                'status' => 200,
                'message' => 'Actualizado correctamente',
                'data' => $record,
            ]);
        }

        // Exclusividad mutua: Al activar Megamenú Ofertas, apagar Megamenú Tienda
        if ($field === 'is_megamenu_ofertas' && $value === true) {
            $record = Category::findOrFail($id);
            $record->is_megamenu_ofertas = true;
            $record->is_megamenu = false;
            $record->save();

            $this->clearCache();
            return response()->json([
                'status' => 200,
                'message' => 'Actualizado correctamente',
                'data' => $record,
            ]);
        }

        $res = parent::boolean($request);
        $this->clearCache();
        return $res;
    }
}
