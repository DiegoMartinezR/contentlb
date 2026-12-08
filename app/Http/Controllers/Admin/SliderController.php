<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Slider;
use App\Http\Requests\StoreSliderRequest;
use App\Http\Requests\UpdateSliderRequest;
use Illuminate\Http\Request;

class SliderController extends BasicController
{
    public $model = Slider::class;
    public $reactView = 'Admin/Sliders';
    public $imageFields = ['bg_image', 'bg_image_mobile', 'image'];
    public $softDeletion = false;
    public $defaultOrderBy = 'order_index'; // Ordenar por order_index por defecto

    public $booleanLimits = [
        'is_seo' => [
            'max' => 1,
            'label' => 'SEO H1',
            'message' => 'Solo se permite un slider con SEO H1 activo.',
        ]
    ];

    public function beforeSave(Request $request)
    {
        $data = parent::beforeSave($request);
        if (isset($data['is_seo']) && filter_var($data['is_seo'], FILTER_VALIDATE_BOOLEAN)) {
            $id = $data['id'] ?? null;
            $query = Slider::where('is_seo', true);
            if ($id) {
                $query->where('id', '<>', $id);
            }
            $query->update(['is_seo' => false]);
        }

        // Normalizar tag_id, start_date y end_date (cadenas vacías -> null)
        if (array_key_exists('tag_id', $data)) {
            $data['tag_id'] = !empty($data['tag_id']) && trim((string) $data['tag_id']) !== ''
                ? trim((string) $data['tag_id'])
                : null;
        }
        if (array_key_exists('start_date', $data)) {
            $data['start_date'] = !empty($data['start_date']) && trim((string) $data['start_date']) !== ''
                ? trim((string) $data['start_date'])
                : null;
        }
        if (array_key_exists('end_date', $data)) {
            $data['end_date'] = !empty($data['end_date']) && trim((string) $data['end_date']) !== ''
                ? trim((string) $data['end_date'])
                : null;
        }

        // Si está vinculado a una campaña (Tag), sincronizar siempre sus fechas/horas desde el Tag vigente
        if (!empty($data['tag_id'])) {
            $tag = \App\Models\Tag::find($data['tag_id']);
            if ($tag) {
                $data['start_date'] = $tag->start_date;
                $data['end_date'] = $tag->end_date;
            }
        }

        return $data;
    }

    public function afterSave(Request $request, $jpa, ?bool $isNew)
    {
        $this->clearCache();
        return null;
    }

    public function setReactViewProperties(Request $request)
    {
        $tags = \App\Models\Tag::forItems()
            ->where('status', true)
            ->where('visible', true)
            ->orderBy('name', 'asc')
            ->get();

        return [
            'tags' => $tags,
        ];
    }

    public function setPaginationInstance(Request $request, string $model)
    {
        return $model::with(['tag']);
    }


}
