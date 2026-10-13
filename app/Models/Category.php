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
}
