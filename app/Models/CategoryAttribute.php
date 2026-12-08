<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CategoryAttribute extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'category_attribute';

    protected $fillable = [
        'category_id',
        'attribute_id',
        'display_type',
        'ranges',
        'order_index',
        'visible',
    ];

    protected $casts = [
        'ranges' => 'array',
        'order_index' => 'integer',
        'visible' => 'boolean',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function attribute()
    {
        return $this->belongsTo(Attribute::class, 'attribute_id');
    }
}

