<?php

namespace App\Http\Controllers;

use App\Models\Statistic;

class StatisticController extends Controller
{
    public function getStatistics()
    {
        $statistics = Statistic::where('visible', true)
            ->where('status', true)
            ->orderBy('order_index', 'asc')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json($statistics);
    }
}

