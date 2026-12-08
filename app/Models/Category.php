<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    use HasFactory, HasUuids,HasDynamic;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'slug',
        'order_index',
        // 'order',
        'name',
        'alias',
        'description',
        'banners',
        'stores',
        'banner',
        'image',
        'featured',
        'visible',
        'is_megamenu',
        'is_megamenu_ofertas',
        'price_filter',
        'status',
        'is_perception_taxable',
        'perception_percentage',
        'hide_title',
        'text_position',
        'featured_item_id',
        'focus_point_x',
        'focus_point_y',
    ];

    protected $casts = [
        'is_perception_taxable' => 'boolean',
        'perception_percentage' => 'float',
        'banners' => 'array',
        'stores' => 'array',
        'featured' => 'boolean',
        'visible' => 'boolean',
        'is_megamenu' => 'boolean',
        'is_megamenu_ofertas' => 'boolean',
        'price_filter' => 'array',
        'hide_title' => 'boolean',
        'status' => 'boolean',
        'focus_point_x' => 'float',
        'focus_point_y' => 'float',
    ];

    public function featuredItem()
    {
        return $this->belongsTo(Item::class, 'featured_item_id');
    }

    public function subcategories()
    {
        return $this->belongsToMany(SubCategory::class, 'category_sub_category', 'category_id', 'subcategory_id')->where('sub_categories.status', true);
    }

    public function categoryAttributes()
    {
        return $this->hasMany(CategoryAttribute::class, 'category_id');
    }

    public function items(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Item::class, 'category_id');
    }

    public function secondaryItems(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Item::class, 'category_item', 'category_id', 'item_id')->withTimestamps();
    }
}
