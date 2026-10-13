<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Badge;
use Illuminate\Http\Request;

class BadgeController extends BasicController
{
    public $model = Badge::class;
    public $reactView = 'Admin/Badges';
    public $prefix4filter = 'badges';
    public $defaultOrderBy = 'order_index';

    public function setReactViewProperties(Request $request)
    {
        return [];
    }
}
