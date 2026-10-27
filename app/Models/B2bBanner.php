<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class B2bBanner extends Model
{
    use HasFactory, HasUuids;

    public $incrementing = false;
    protected $table = 'b2b_banners';
    protected $keyType = 'string';

    protected $fillable = [
        'title',
        'description',
        'image',
        'banner_url',
        'order_index',
        'visible',
        'status',
    ];

    protected $casts = [
        'visible' => 'boolean',
        'status' => 'boolean',
        'order_index' => 'integer',
    ];

    /**
     * Productos anexados a este banner B2B
     */
    public function items()
    {
        return $this->belongsToMany(Item::class, 'b2b_banner_items', 'b2b_banner_id', 'item_id')
            ->withTimestamps()
            ->withPivot('order_index')
            ->orderBy('b2b_banner_items.order_index', 'asc');
    }

    /**
     * Relación con los registros pivote
     */
    public function bannerItems()
    {
        return $this->hasMany(B2bBannerItem::class, 'b2b_banner_id')->orderBy('order_index', 'asc');
    }
}
