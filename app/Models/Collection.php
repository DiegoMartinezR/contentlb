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
        'button_text',
        'button_link',
        'show_overlay',
        'overlay_color',
        'overlay_opacity',
        'text_color',
        'title_font_size',
        'content_align',
        'vertical_align',
        'status',
    ];

    protected $casts = [
        'featured'=>'boolean',
        'visible' => 'boolean',
        'hide_title' => 'boolean',
        'hide_button' => 'boolean',
        'show_overlay' => 'boolean',
        'overlay_opacity' => 'integer',
        'title_font_size' => 'integer',
        'status' => 'boolean',
    ];
}
