<?php

namespace App\Http\Controllers;

use App\Models\Badge;
use Illuminate\Http\Request;

class BadgeController extends Controller
{
    public function all()
    {
        return response()->json(
            Badge::where('status', true)
                ->where('visible', true)
                ->orderBy('order_index', 'asc')
                ->get()
        );
    }
}
