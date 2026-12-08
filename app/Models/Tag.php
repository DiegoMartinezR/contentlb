<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use App\Models\ItemTag;
use Carbon\Carbon;

class Tag extends Model
{
    use HasFactory, HasUuids, HasDynamic;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'order_index',
        'name',
        'description',
        'background_color',
        'text_color',
        'icon',
        'image',
        'visible',
        'status',
        'start_date',
        'end_date',
        'promotional_status',
        'tag_type',
        'menu',
    ];

    

    protected $casts = [
        'start_date' => 'datetime:Y-m-d H:i:s',
        'end_date' => 'datetime:Y-m-d H:i:s',
        'visible' => 'boolean',
        'status' => 'boolean',
        'menu' => 'boolean',
    ];

    /**
     * Boot del modelo para actualizar automáticamente el estado promocional
     */
    protected static function boot()
    {
        parent::boot();

        static::saving(function ($tag) {
            $tag->updatePromotionalStatus();
        });

        // Sincronizar automáticamente las fechas/horas con todos los sliders vinculados a esta campaña
        // y desvincular productos si la campaña ya finalizó
        static::saved(function ($tag) {
            if ($tag->end_date && Carbon::now()->gte($tag->end_date)) {
                ItemTag::where('tag_id', $tag->id)->delete();
            }

            if (\Illuminate\Support\Facades\Schema::hasColumn('sliders', 'tag_id')) {
                Slider::where('tag_id', $tag->id)->update([
                    'start_date' => $tag->start_date,
                    'end_date' => $tag->end_date,
                ]);
            }
        });
    }

    /**
     * Elimina automáticamente las asociaciones de productos (item_tags) de todas aquellas
     * etiquetas cuya campaña programada ya finalizó (fecha y hora de fin <= now).
     *
     * @return int Número de asociaciones de productos desvinculadas.
     */
    public static function detachExpiredCampaignsProducts(): int
    {
        try {
            $now = Carbon::now()->format('Y-m-d H:i:s');

            // Buscar IDs de tags promocionales con fecha de fin que ya expiró y que tienen productos en item_tags
            $expiredTagIds = self::whereNotNull('end_date')
                ->where('end_date', '<=', $now)
                ->whereExists(function ($query) {
                    $query->select(DB::raw(1))
                        ->from('item_tags')
                        ->whereColumn('item_tags.tag_id', 'tags.id');
                })
                ->pluck('id')
                ->all();

            if (empty($expiredTagIds)) {
                return 0;
            }

            // Eliminar las asociaciones de la tabla pivot item_tags
            $deletedCount = ItemTag::whereIn('tag_id', $expiredTagIds)->delete();

            // Marcar los tags como expirados
            self::whereIn('id', $expiredTagIds)->update([
                'promotional_status' => 'expired'
            ]);

            return $deletedCount;
        } catch (\Throwable $th) {
            return 0;
        }
    }

    /**
     * Actualiza el estado promocional basado en las fechas
     */
    public function updatePromotionalStatus()
    {
        $now = Carbon::now();
        
        // Si no tiene fechas de inicio y fin, es permanente
        if (!$this->start_date && !$this->end_date) {
            $this->attributes['promotional_status'] = 'permanent';
            return;
        }

        // Si tiene fechas, verificar si está dentro del rango
        $isActive = true;
        
        if ($this->start_date && $now->lt($this->start_date)) {
            $isActive = false; // Aún no ha comenzado (Programado)
        }
        
        if ($this->end_date && $now->gte($this->end_date)) {
            $isActive = false; // Ya terminó (Expirado)
            if (!empty($this->id)) {
                ItemTag::where('tag_id', $this->id)->delete();
            }
        }

        $this->attributes['promotional_status'] = $isActive ? 'active' : 'expired';
    }

    /**
     * Accessor para obtener el estado promocional dinámico (incluye 'scheduled')
     */
    public function getPromotionalStatusAttribute($value)
    {
        if (!$this->start_date && !$this->end_date) {
            return 'permanent';
        }

        $now = Carbon::now();

        // Si tiene fecha de inicio y aún no llega: está PROGRAMADO
        if ($this->start_date && $now->lt($this->start_date)) {
            return 'scheduled';
        }

        // Si tiene fecha de fin y ya pasó: está EXPIRADO
        if ($this->end_date && $now->gt($this->end_date)) {
            return 'expired';
        }

        // Si está dentro del rango: está ACTIVO
        return 'active';
    }

    /**
     * Scope para obtener solo tags activos (permanentes o dentro del rango de fechas en tiempo real)
     */
    public function scopeActive($query)
    {
        $now = Carbon::now();
        return $query->where('status', true)
            ->where('visible', true)
            ->where(function($q) use ($now) {
                // Permanente: sin fechas definidas
                $q->where(function($sq) {
                    $sq->whereNull('start_date')->whereNull('end_date');
                })
                // O con fechas activas según la fecha y hora actual
                ->orWhere(function($sq) use ($now) {
                    $sq->where(function($d) use ($now) {
                        $d->whereNull('start_date')->orWhere('start_date', '<=', $now);
                    })->where(function($d) use ($now) {
                        $d->whereNull('end_date')->orWhere('end_date', '>=', $now);
                    });
                });
            });
    }

    /**
     * Scope para obtener solo tags promocionales (con fechas)
     */
    public function scopePromotional($query)
    {
        return $query->where(function($q) {
            $q->whereNotNull('start_date')
              ->orWhereNotNull('end_date');
        });
    }

    /**
     * Scope para obtener solo tags permanentes (sin fechas)
     */
    public function scopePermanent($query)
    {
        return $query->where('promotional_status', 'permanent');
    }

    /**
     * Scope para obtener solo tags expirados
     */
    public function scopeExpired($query)
    {
        return $query->where('promotional_status', 'expired');
    }

    /**
     * Scope para obtener solo tags de items
     */
    public function scopeForItems($query)
    {
        return $query->where(function($q) {
            $q->where('tag_type', 'item')
              ->orWhereNull('tag_type'); // Para compatibilidad con tags existentes
        });
    }

    /**
     * Scope para obtener solo tags de posts:
     * - 'post'        = tags maestros del panel Admin/PostTags
     * - 'post_inline' = tags auto-creados al escribir texto libre en un post
     */
    public function scopeForPosts($query)
    {
        return $query->whereIn('tag_type', ['post', 'post_inline']);
    }

    /**
     * Accessor para verificar si el tag está activo en tiempo real
     */
    public function getIsActiveAttribute()
    {
        if (!$this->status || !$this->visible) {
            return false;
        }

        $now = Carbon::now();
        if (!$this->start_date && !$this->end_date) {
            return true;
        }
        if ($this->start_date && $now->lt($this->start_date)) {
            return false;
        }
        if ($this->end_date && $now->gt($this->end_date)) {
            return false;
        }
        return true;
    }

    /**
     * Accessor para verificar si es promocional
     */
    public function getIsPromotionalAttribute()
    {
        return $this->start_date || $this->end_date;
    }

    /**
     * Accessor para obtener el estado legible
     */
    public function getStatusLabelAttribute()
    {
        return match($this->promotional_status) {
            'permanent' => 'Permanente',
            'scheduled' => 'Programado',
            'active' => 'Activo',
            'expired' => 'Expirado',
            default => 'Desconocido'
        };
    }

    /**
     * Accessor para obtener la clase CSS del estado
     */
    public function getStatusClassAttribute()
    {
        return match($this->promotional_status) {
            'permanent' => 'success',
            'scheduled' => 'warning',
            'active' => 'primary',
            'expired' => 'danger',
            default => 'secondary'
        };
    }

    /**
     * Accessor para obtener información completa del estado promocional
     */
    public function getPromotionalInfoAttribute()
    {
        $info = [
            'status' => $this->promotional_status,
            'label' => $this->status_label,
            'is_active' => $this->is_active,
            'is_promotional' => $this->is_promotional,
        ];

        if ($this->is_promotional) {
            $info['start_date'] = $this->start_date?->format('Y-m-d H:i:s');
            $info['end_date'] = $this->end_date?->format('Y-m-d H:i:s');
            
            if ($this->promotional_status === 'active') {
                $info['time_remaining'] = $this->end_date ? 
                    Carbon::now()->diffForHumans($this->end_date, true) : null;
            }
        }

        return $info;
    }

    /**
     * Accessor para obtener el tiempo restante de una promoción
     */
    public function getTimeRemainingAttribute()
    {
        if ($this->promotional_status !== 'active' || !$this->end_date) {
            return null;
        }

        return Carbon::now()->diffForHumans($this->end_date, true);
    }

    /**
     * Productos asociados a esta etiqueta / campaña
     */
    public function items()
    {
        return $this->belongsToMany(Item::class, 'item_tags', 'tag_id', 'item_id');
    }
}
