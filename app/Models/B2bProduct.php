<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class B2bProduct extends Model
{
    use HasFactory, HasUuids, HasDynamic;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'title',
        'description',
        'has_header',
        'image',
        'image_position',
        'name',
        'product_description',
        'button_text',
        'button_url',
        'is_whatsapp',
        'whatsapp_phone',
        'whatsapp_message',
        'order_index',
        'visible',
        'status',
    ];

    protected $casts = [
        'has_header' => 'boolean',
        'is_whatsapp' => 'boolean',
        'visible' => 'boolean',
        'status' => 'boolean',
        'order_index' => 'integer',
    ];
}
