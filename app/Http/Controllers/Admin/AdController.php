<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Http\Controllers\Controller;
use App\Models\Ad;
use Illuminate\Http\Request;

class AdController extends BasicController
{
    public $model = Ad::class;
    public $reactView = 'Admin/Ads';
    public $imageFields = ['image'];

    public function beforeSave(Request $request)
    {
        $body = $request->all();

        $onlyImage = filter_var($request->input('only_image', false), FILTER_VALIDATE_BOOLEAN);
        $isSubscription = !$onlyImage && filter_var($request->input('is_subscription', false), FILTER_VALIDATE_BOOLEAN);

        $body['only_image'] = $onlyImage;
        $body['is_subscription'] = $isSubscription;
        $body['invasivo'] = filter_var($request->input('invasivo', false), FILTER_VALIDATE_BOOLEAN);

        $rawMaxImpressions = $request->input('max_impressions');
        if ($rawMaxImpressions === null || $rawMaxImpressions === '' || (int) $rawMaxImpressions <= 0) {
            $body['max_impressions'] = null;
        } else {
            $body['max_impressions'] = (int) $rawMaxImpressions;
        }

        if ($onlyImage) {
            $body['name'] = null;
            $body['description'] = null;
            $body['button_text'] = null;
        } elseif ($isSubscription) {
            $body['link'] = null;
        }

        return $body;
    }
}
