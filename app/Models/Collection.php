<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Collection extends Model
{
    use HasFactory, HasUuids;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'slug',
        'order_index',
        'name',
        'description',
        'image',
        'featured',
        'visible',
        'hide_title',
        'hide_button',
        'status',
    ];

    protected $casts = [
        'featured'=>'boolean',
        'visible' => 'boolean',
        'hide_title' => 'boolean',
        'hide_button' => 'boolean',
        'status' => 'boolean',
    ];
}
