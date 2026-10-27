<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class B2bBannerItem extends Model
{
    use HasFactory, HasUuids;

    public $incrementing = false;
    protected $table = 'b2b_banner_items';
    protected $keyType = 'string';

    protected $fillable = [
        'b2b_banner_id',
        'item_id',
        'order_index',
    ];

    public function b2bBanner()
    {
        return $this->belongsTo(B2bBanner::class, 'b2b_banner_id');
    }

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }
}
