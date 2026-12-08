<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Statistic;
use Illuminate\Http\Request;

class StatisticController extends BasicController
{
    public $model = Statistic::class;
    public $reactView = 'Admin/Statistics';
    public $imageFields = ['symbol'];
    public $defaultOrderBy = 'order_index';

    public function setReactViewProperties(Request $request)
    {
        return [];
    }
}

