<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use SoDe\Extend\JSON;

class Item extends Model
{
    use HasFactory, HasUuids, HasDynamic;

    public $incrementing = false;
    protected $table = 'items';
    protected $keyType = 'string';

    protected $fillable = [
        // 'id',
        'order_index',
        'type', // 'product' o 'room'
        'slug',
        'name',
        'summary',
        'description',
        'provider_price',
        'price',
        'price_usd',
        'discount',
        'final_price',
        'final_price_usd',
        'discount_percent',
        'banner',
        'image',
        'category_id',
        'badge_id',
        'collection_id',
        'subcategory_id',
        'brand_id',
        'is_new',
        'offering',
        'recommended',
        'featured',
        'most_view',
        'is_detail',
        'visible',
        'status',
        'views',
        'sku',
        'stock',
        'stock_unlimited',
        'sold_out',
        'color',
        'color_type',
        'color_hex',
        'color_hex_secondary',
        'texture',
        'pdf',
        'linkvideo',
        'size',
        'agrupador',
        'is_master',
        'weight',
        'store_id',
        'provider_id',
        'review_status',

        'file_catalogo_general',

        // Campos para habitaciones
        'max_occupancy',
        'beds_count',
        'size_m2',
        'room_type',
        'total_rooms',

        // Campos de control de visibilidad
        'is_amenities',
        'is_features',
        'is_specifications',
        'is_tags',
        'is_applications',
        'is_attributes',

        // Campos SEO
        'meta_title',
        'meta_description',
        'meta_keywords',
        'faqs',

        // Campos virtuales para importación y manejo dinámico
        'atributo',
        'valor',
        'is_taxable',
        'is_custom_relations',
        'categorias_secundarias',
    ];

    protected $casts = [
        'price_usd' => 'decimal:2',
        'final_price_usd' => 'decimal:2',
        'is_taxable' => 'boolean',
        'is_new' => 'boolean',
        'offering' => 'boolean',
        'recommended' => 'boolean',
        'featured' => 'boolean',
        'most_view' => 'boolean',
        'is_detail' => 'boolean',
        'sold_out' => 'boolean',
        'stock_unlimited' => 'boolean',
        'visible' => 'boolean',
        'status' => 'boolean',
        'views' => 'integer',
        'pdf' => 'array',
        'linkvideo' => 'array',
        'is_amenities' => 'boolean',
        'is_features' => 'boolean',
        'is_specifications' => 'boolean',
        'is_tags' => 'boolean',
        'is_applications' => 'boolean',
        'is_attributes' => 'boolean',
        'is_master' => 'boolean',
        'file_catalogo_general' => 'boolean',
        'is_custom_relations' => 'boolean',
        'faqs' => 'array',
    ];

    static function getForeign(Builder $builder, string $model, $relation)
    {
        $table = (new $model)->getTable();
        return (clone $builder)->reorder()
            ->join($table, $table . '.id', '=', 'items.' . $relation)
            ->select($table . '.*')
            ->distinct()
            ->orderBy($table . '.name', 'ASC')
            ->get()
            ->map(function ($item) use ($model) {
                $jpa = new $model((array) $item->toArray());
                $jpa->id = $item->id;
                return $jpa;
            });
    }

    static function getForeignMany(Builder $builder, string $through, string $model, string $foreignKey = 'tag_id')
    {
        $table = (new $model)->getTable();
        $tableThrough = (new $through)->getTable();
        return (clone $builder)->reorder()
            ->join($tableThrough, $tableThrough . '.item_id', '=', 'items.id')
            ->join($table, $table . '.id', '=', $tableThrough . '.' . $foreignKey)
            ->select($table . '.*')
            ->distinct()
            ->orderBy($table . '.name', 'ASC')
            ->get()
            ->map(function ($item) use ($model) {
                $jpa = new $model((array) $item->toArray());
                $jpa->id = $item->id;
                return $jpa;
            });
    }

    public function collection()
    {
        return $this->hasOne(Collection::class, 'id', 'collection_id');
    }

    public function category()
    {
        return $this->hasOne(Category::class, 'id', 'category_id');
    }

    public function subcategory()
    {
        return $this->hasOne(SubCategory::class, 'id', 'subcategory_id');
    }

    public function secondaryCategories(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'category_item', 'item_id', 'category_id')->withTimestamps();
    }

    public function secondarySubcategories(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(SubCategory::class, 'item_sub_category', 'item_id', 'subcategory_id')->withTimestamps();
    }

    public function brand()
    {
        return $this->hasOne(Brand::class, 'id', 'brand_id');
    }

    public function store()
    {
        return $this->hasOne(Store::class, 'id', 'store_id');
    }

    public function provider()
    {
        return $this->belongsTo(User::class, 'provider_id');
    }

    public function tags()
    {
        $now = \Carbon\Carbon::now();
        return $this->belongsToMany(Tag::class, 'item_tags', 'item_id', 'tag_id')
            ->where('tags.status', true)
            ->where('tags.visible', true)
            ->where(function ($query) {
                $query->where('tags.tag_type', 'item')
                    ->orWhereNull('tags.tag_type');
            })
            ->where(function ($q) use ($now) {
                // Permanente: sin fechas
                $q->where(function ($sq) {
                    $sq->whereNull('tags.start_date')->whereNull('tags.end_date');
                })
                // O activo dentro del rango de fecha y hora actual
                ->orWhere(function ($sq) use ($now) {
                    $sq->where(function ($d) use ($now) {
                        $d->whereNull('tags.start_date')->orWhere('tags.start_date', '<=', $now);
                    })->where(function ($d) use ($now) {
                        $d->whereNull('tags.end_date')->orWhere('tags.end_date', '>=', $now);
                    });
                });
            })
            ->whereNotNull('tags.name')
            ->where('tags.name', '!=', '');
    }

    public function allTags()
    {
        return $this->belongsToMany(Tag::class, 'item_tags', 'item_id', 'tag_id');
    }

    public function combos()
    {

        return $this->belongsToMany(Combo::class, 'combo_items')->withPivot('is_main_item');
    }

    public function images()
    {
        return $this->hasMany(ItemImage::class)->orderBy('order');
    }

    public function specifications()
    {
        return $this->hasMany(ItemSpecification::class);
    }

    public function features()
    {
        return $this->hasMany(ItemFeature::class);
    }

    public function comments()
    {
        return $this->hasMany(Comment::class, 'item_id');
    }

    /**
     * Amenidades de la habitación (relación muchos a muchos)
     */
    public function amenities()
    {
        return $this->belongsToMany(Amenity::class, 'item_amenity');
    }

    /**
     * Aplicaciones del producto (relación muchos a muchos)
     */
    public function applications()
    {
        return $this->belongsToMany(Application::class, 'application_item');
    }

    /**
     * Atributos del producto (relación muchos a muchos con valor)
     */
    public function attributes()
    {
        return $this->belongsToMany(Attribute::class, 'item_attribute')
            ->withPivot('value', 'order_index')
            ->withTimestamps()
            ->orderBy('item_attribute.order_index');
    }

    /**
     * Reservas de la habitación
     */
    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * Disponibilidad de la habitación
     */
    public function availability()
    {
        return $this->hasMany(RoomAvailability::class);
    }

    // ============ SCOPES ============

    /**
     * Scope para filtrar solo productos
     */
    public function scopeProducts($query)
    {
        return $query->where('type', 'product');
    }

    /**
     * Scope para filtrar solo habitaciones
     */
    public function scopeRooms($query)
    {
        return $query->where('type', 'room');
    }

    /**
     * Scope para filtrar solo productos aprobados o sin proveedor (admin)
     */
    public function scopeApproved($query)
    {
        return $query->where(function ($q) {
            $q->where('review_status', 'approved')
                ->orWhereNull('provider_id');
        });
    }

    /**
     * Scope para habitaciones disponibles en un rango de fechas
     */
    public function scopeAvailableRooms($query, $checkIn, $checkOut)
    {
        return $query->rooms()
            ->whereHas('availability', function ($q) use ($checkIn, $checkOut) {
                $q->whereBetween('date', [$checkIn, $checkOut])
                    ->where('available_rooms', '>', 0)
                    ->where('is_blocked', false);
            });
    }

    /**
     * Scope para visualización de productos.
     * Los productos se muestran SIEMPRE en catálogo, buscador y listas,
     * sin importar la vigencia o estado de sus etiquetas.
     * La programación de fechas solo determina la visibilidad del badge en los cards.
     */
    public function scopeWithoutExpiredCampaignTags($query)
    {
        return $query;
    }

    protected static function booted()
    {
        static::creating(function ($item) {
            if (empty($item->sku)) {
                $item->sku = 'PROD-' . strtoupper(substr($item->categoria_id, 0, 3)) . '-' . strtoupper(substr($item->name, 0, 3)) . '-' . uniqid();
            }

            // Auto marcar como agotado si stock es 0 (solo para productos)
            if ($item->type === 'product' && isset($item->stock) && $item->stock <= 0) {
                $item->sold_out = true;
            }
        });

        static::updating(function ($item) {
            // Auto marcar como agotado si stock cambia a 0 (solo para productos)
            if ($item->type === 'product' && $item->isDirty('stock')) {
                if ($item->stock <= 0) {
                    $item->sold_out = true;
                }
            }
        });
    }


    // Método para obtener variantes del mismo producto (mismo nombre)

    // En tu modelo Item.php
    public function variants()
    {
        return $this->hasMany(Item::class, 'name', 'name')
            ->where('id', '!=', $this->id)
            ->select(['id', 'slug', 'name', 'color', 'color_type', 'color_hex', 'color_hex_secondary', 'texture', 'image', 'final_price']);
    }

    // Scope para obtener un producto representante de cada grupo
    public function scopeGroupRepresentatives($query)
    {
        return $query->select('items.*')
            ->join(
                DB::raw('(SELECT MIN(id) as min_id FROM items GROUP BY name) as grouped'),
                function ($join) {
                    $join->on('items.id', '=', 'grouped.min_id');
                }
            );
    }

    /**
     * Grupos de relacionados a los que pertenece este producto
     */
    public function relatedGroups()
    {
        return $this->belongsToMany(RelatedGroup::class, 'related_group_items', 'item_id', 'group_id');
    }

    /**
     * Productos relacionados de forma individual (manual)
     */
    public function manualRelated()
    {
        return $this->belongsToMany(Item::class, 'item_related', 'item_id', 'related_item_id')
            ->where('items.status', true)
            ->where('items.visible', true)
            ->select(['items.id', 'items.slug', 'items.name', 'items.image', 'items.final_price', 'items.price', 'items.discount', 'items.discount_percent', 'items.category_id', 'items.brand_id']);
    }

    // En tu modelo Item.php
    public function getVariantsAttribute()
    {
        return self::where('name', $this->name)
            ->where('id', '!=', $this->id)
            ->get(['id', 'color', 'color_type', 'color_hex', 'color_hex_secondary', 'texture', 'slug', 'image']);
    }

    public function badge()
    {
        return $this->belongsTo(Badge::class, 'badge_id');
    }

    public function badges()
    {
        return $this->belongsToMany(Badge::class, 'item_badges', 'item_id', 'badge_id')
            ->orderBy('item_badges.order_index', 'asc');
    }
}
