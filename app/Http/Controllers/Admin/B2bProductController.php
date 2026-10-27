<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\B2bProduct;
use Illuminate\Http\Request;

class B2bProductController extends BasicController
{
    public $model = B2bProduct::class;
    public $reactView = 'Admin/B2bProducts';
    public $imageFields = ['image'];
    public $defaultOrderBy = 'order_index';

    public function beforeSave(Request $request)
    {
        $name = trim($request->input('name', ''));
        if (empty($name)) {
            throw new \Exception('El campo Nombre de producto B2B es obligatorio.');
        }

        $body = $request->all();
        // Asegurar valores booleanos correctos
        $body['has_header'] = filter_var($request->input('has_header', false), FILTER_VALIDATE_BOOLEAN);
        $body['is_whatsapp'] = filter_var($request->input('is_whatsapp', false), FILTER_VALIDATE_BOOLEAN);
        $body['image_position'] = $request->input('image_position', 'left') === 'right' ? 'right' : 'left';

        return $body;
    }
}
