<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Comment extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'item_id',
        'user_id',
        'name',
        'email',
        'rating',
        'title',
        'comment',
        'recommends',
        'status',
        'archived',
        'helpful_count',
    ];

    protected $casts = [
        'rating' => 'integer',
        'recommends' => 'boolean',
        'status' => 'boolean',
        'archived' => 'boolean',
        'helpful_count' => 'integer',
    ];

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
