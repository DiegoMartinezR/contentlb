<?php

namespace App\Imports;

use App\Models\Item;
use App\Models\Category;
use App\Models\SubCategory;
use App\Models\Collection;
use App\Models\Brand;
use App\Models\ItemSpecification;
use App\Models\ItemImage;
use App\Models\Store;
use App\Models\Tag;
use App\Models\DiscountRule;
use Exception;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Validators\Failure;
use Illuminate\Support\Str;
use SoDe\Extend\Crypto;
use Throwable;
use Illuminate\Support\Facades\Log;
use SoDe\Extend\File;

class UnifiedItemImport implements ToModel, WithHeadingRow, SkipsOnError, SkipsOnFailure
{
    use \Maatwebsite\Excel\Concerns\Importable;

    private $errors = [];
    private $fieldMappings = [];
    private $importMode = 'reset'; // 'reset' o 'add_update'
    private $forceAllVisible = false; // true: todos visibles, false: ocultar productos sin imagenes
    private $skuImagesCache = [];
    private static $downloadCache = [];
    private $rowCount = 0;

    /**
     * Constructor con configuración flexible
     * 
     * @param array $options Opciones de configuración:
     *   - truncate: bool - Si debe limpiar las tablas (default: true)
     *   - mode: string - Modo de importación: 'reset' o 'add_update' (default: 'reset')
     *   - force_all_visible: bool - Si debe hacer visibles todos los productos incluso sin imagen
     *   - fieldMappings: array - Mapeo de campos alternativos
     */
    public function __construct(array $options = [])
    {
        $this->importMode = $options['mode'] ?? 'reset';
        $this->forceAllVisible = filter_var($options['force_all_visible'] ?? false, FILTER_VALIDATE_BOOLEAN);

        // Respetar explícitamente el parámetro 'truncate' si se pasa en $options (ej. al previsualizar)
        if (array_key_exists('truncate', $options)) {
            $this->truncateMode = filter_var($options['truncate'], FILTER_VALIDATE_BOOLEAN);
        } else {
            $this->truncateMode = ($this->importMode === 'reset');
        }

        $this->fieldMappings = $options['fieldMappings'] ?? $this->getDefaultFieldMappings();

        self::$downloadCache = [];
        $this->skuImagesCache = [];

        if ($this->truncateMode) {
            $this->truncateTables();
        }
    }

    /**
     * Configuración de mapeo de campos por defecto
     * Permite usar diferentes nombres de columnas para el mismo campo
     */
    private function getDefaultFieldMappings(): array
    {
        return [
            'collection' => ['collection', 'colleccion', 'coleccion'],
            'categoria' => ['categoria', 'category', 'Categoria'],
            'categorias_secundarias' => [
                'categorias_secundarias',
                'categorías_secundarias',
                'categorias secundarias',
                'categorías secundarias',
                'Categorias Secundarias',
                'Categorías Secundarias',
                'secondary_categories',
                'categorias_y_subcategorias_secundarias'
            ],
            'summary' => ['summary', 'resumen', 'descripcion_corta'],
            'subcategoria' => ['subcategoria', 'subcategory', 'sub_categoria'],
            'marca' => ['marca', 'brand'],
            'sku' => ['sku', 'codigo', 'code', 'SKU', 'código'],
            'nombre_producto' => ['nombre_de_producto', 'nombre_producto', 'nombre_del_producto', 'name', 'producto', 'Nombre del producto'],
            'descripcion' => ['descripcion', 'description', 'Descripcion'],
            'precio' => ['precio', 'price', 'Precio'],
            'descuento' => ['descuento', 'discount', 'precio_descuento'],
            'precio_dolar' => ['precio_dolar', 'precio_dolares', 'precio_usd', 'price_usd', 'Precio Dolar', 'Precio Dólar', 'Precio USD', 'precio_en_dolares'],
            'precio_oferta_dolar' => ['precio_oferta_dolar', 'precio_oferta_usd', 'descuento_dolar', 'descuento_usd', 'final_price_usd', 'Precio Oferta Dolar', 'Precio Oferta Dólar', 'Precio Oferta USD', 'precio_descuento_dolar'],
            'stock' => ['stock', 'cantidad', 'inventory', 'Stock'],
            'stock_unlimited' => ['stock_unlimited', 'is_stock_unlimited', 'stock_ilimitado', 'es_stock_ilimitado', 'ilimitado', 'Stock ilimitado', 'Stock Ilimitado', 'stock_unlimited_1_0'],
            'color' => ['color', 'colour', 'Color', 'COLOR', 'nombre_color', 'color_nombre', 'Nombre del color'],
            'codigo_color' => [
                'codigo_color', 'codigo_de_color', 'código_color', 'color_code',
                'color_hex', 'hex_color', 'hex', 'Codigo color', 'Código color',
                'Codigo de color', 'Código de color', 'codigo color', 'Codigo_color'
            ],
            'talla' => ['size', 'talla', 'size_talla'],
            'agrupador' => ['agrupador'],
            'tienda' => ['tienda', 'store', 'store_id', 'Tienda'],
            'peso' => ['peso', 'weight', 'Peso'],
            // Nuevos campos para estado del producto
            'es_nuevo' => ['es_nuevo', 'is_new', 'nuevo', 'new', 'Es nuevo'],
            'en_oferta' => ['en_oferta', 'offering', 'oferta', 'offer', 'En oferta'],
            'recomendado' => ['recomendado', 'recommended', 'recomendar', 'Recomendado'],
            'destacado' => ['destacado', 'featured', 'destacar', 'Destacado'],
            'visible' => ['visible', 'activo', 'active', 'Visible'],
            'estado' => ['estado', 'status', 'Estado'],
            'es_maestro' => ['es_maestro', 'is_master', 'maestro', 'master', 'Es maestro'],
            // Nuevos campos para promociones y reglas
            'regla_descuento' => ['regla_descuento', 'regla_de_descuento', 'discount_rule', 'Regla de descuento'],
            'promociones' => ['promociones', 'tags', 'etiquetas', 'Promociones'],
            'especificaciones_principales' => [
                'especificaciones_principales_separadas_por_comas',
                'especificaciones_principales_separadas_por_coma',
                'especificaciones_principales',
                'specs_principales',
                'Especificaciones principales (separadas por coma)'
            ],
            'especificaciones_generales' => [
                'especificaciones_generales_separado_por_comas_y_dos_puntos',
                'especificaciones_adicionales_separadas_por_coma_y_dos_puntos',
                'especificaciones_generales',
                'specs_generales',
                'Especificaciones adicionales (separadas por coma y dos puntos)'
            ],
            'especificaciones_tecnicas' => [
                'especificaciones_tecnicas_separado_por_slash_para_filas_y_dos_puntos_para_columnas',
                'especificaciones_tecnicas_separadas_por_coma',
                'especificaciones_tecnicas_separado_por_comas',
                'especificaciones_tecnicas',
                'especificacion_tecnica',
                'specs_tecnicas'
            ],
            'especificaciones_iconos' => [
                'especificaciones_iconos_separado_por_comas',
                'especificaciones_iconos',
                'specs_iconos'
            ],
            'atributos' => ['atributos', 'attribute', 'atrib', 'Atributos', 'atributo'],
            'valores' => ['valores', 'values', 'valor', 'Valores', 'valores_atributos', 'valor del attribute', 'valor_del_attribute'],
            'tipos_atributos' => [
                'tipos_de_atributos',
                'tipo_de_atributo',
                'tipo_atributo',
                'tipos_atributos',
                'tipos',
                'attribute_types',
                'attribute_type',
                'Tipos de atributos',
                'Tipo de atributo',
                'tipo_de_atributos',
                'tipo_atributos'
            ],
            'badges' => [
                'badges',
                'badge',
                'insignias',
                'insignia',
                'etiquetas_destacadas',
                'Badges',
                'Badge',
                'Insignias',
                'Insignia'
            ],
            'cualidades' => [
                'cualidades',
                'cualidad',
                'amenities',
                'amenity',
                'beneficios',
                'Cualidades',
                'Cualidad',
                'Amenities',
                'Amenity'
            ],
            'imagen' => ['imagen', 'image', 'imagen_principal', 'Image', 'Imagen'],
            'galeria' => ['galeria', 'gallery', 'imagenes_galeria', 'imágenes_galería', 'galería', 'gallery_images'],
            'pdf' => [
                'pdf', 'pdfs', 'ficha_tecnica', 'fichas_tecnicas', 'ficha', 'fichas',
                'url_pdf', 'archivo_pdf', 'manual_pdf', 'descargables',
                'Ficha técnica', 'Ficha tecnica', 'Ficha Tecnica', 'PDF', 'PDFs',
                'ficha_tecnica_url', 'pdf_url', 'documentos', 'manuales', 'fichas_pdf'
            ]
        ];
    }

    /**
     * Preparar tablas de forma segura (solo limpiar items y sus dependencias directas)
     */
    private function truncateTables(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        // Solo limpiar tablas de items y sus dependencias directas
        // Las tablas de categorías, marcas, etc. se mantienen para reutilizar
        ItemImage::truncate();
        ItemSpecification::truncate();
        Item::truncate();

        if (Schema::hasTable('category_item')) {
            DB::table('category_item')->truncate();
        }
        if (Schema::hasTable('item_sub_category')) {
            DB::table('item_sub_category')->truncate();
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=1;');
    }

    /**
     * Obtener valor de campo usando mapeos alternativos
     */
    private function getFieldValue(array $row, string $fieldKey, $default = null)
    {
        $possibleKeys = $this->fieldMappings[$fieldKey] ?? [$fieldKey];

        foreach ($possibleKeys as $key) {
            $variants = [
                $key,
                strtolower($key),
                strtolower(trim($key)),
                Str::slug($key, '_'),
                str_replace('-', '_', Str::slug($key, '_')),
            ];

            foreach (array_unique($variants) as $variant) {
                if (array_key_exists($variant, $row) && !is_null($row[$variant]) && trim(strval($row[$variant])) !== '') {
                    return trim(strval($row[$variant]));
                }
            }
        }

        return $default;
    }

    /**
     * Verificar si existe al menos uno de los campos mapeados
     */
    private function hasField(array $row, string $fieldKey): bool
    {
        $possibleKeys = $this->fieldMappings[$fieldKey] ?? [$fieldKey];

        foreach ($possibleKeys as $key) {
            $variants = [
                $key,
                strtolower($key),
                strtolower(trim($key)),
                Str::slug($key, '_'),
                str_replace('-', '_', Str::slug($key, '_')),
            ];

            foreach (array_unique($variants) as $variant) {
                if (array_key_exists($variant, $row) && !is_null($row[$variant]) && trim(strval($row[$variant])) !== '') {
                    return true;
                }
            }
        }

        return false;
    }

    public function model(array $row)
    {
        $this->rowCount++;
        try {
            // Verificar si la fila está vacía
            if ($this->isRowEmpty($row)) {
                return null;
            }

            // Obtener datos básicos del producto
            $sku = $this->getFieldValue($row, 'sku');
            $nombreProducto = $this->getFieldValue($row, 'nombre_producto');

            // Debug temporal - agregar logging
            $pesoValue = $this->getFieldValue($row, 'peso');
            $pesoNumeric = $this->getNumericValue($row, 'peso', 0);

            Log::info("Procesando fila:", [
                'sku_encontrado' => $sku,
                'nombre_encontrado' => $nombreProducto,
                'peso_raw' => $pesoValue,
                'peso_numeric' => $pesoNumeric,
                'campos_disponibles' => array_keys($row),
                'mapeo_peso' => $this->fieldMappings['peso'] ?? 'no definido',
                'mapeo_nombre' => $this->fieldMappings['nombre_producto'] ?? 'no definido'
            ]);

            if (!$sku || !$nombreProducto) {
                throw new Exception("SKU y nombre del producto son requeridos");
            }

            // 1️⃣ Crear/obtener categoría (requerida)
            $categoria = $this->getFieldValue($row, 'categoria');
            if (!$categoria) {
                throw new Exception("La categoría es requerida");
            }
            $category = Category::firstOrCreate(
                ['name' => $categoria],
                [
                    'slug' => Str::slug($categoria),
                    'status' => true
                ]
            );

            // Si el slug o status han cambiado, actualizarlos
            $category->status = true;
            $category->save();

            // 2️⃣ Crear/obtener subcategoría (opcional)
            $subCategory = null;
            if ($this->hasField($row, 'subcategoria')) {
                $subcategoria = $this->getFieldValue($row, 'subcategoria');
                if ($subcategoria) {
                    $subCategorySlug = Str::slug($subcategoria);
                    $slugExists = SubCategory::where('slug', $subCategorySlug)->exists();
                    if ($slugExists) {
                        $subCategorySlug = $subCategorySlug . '-' . Crypto::short();
                    }

                    $subCategory = SubCategory::firstOrCreate(
                        ['name' => $subcategoria],
                        [
                            'slug' => $subCategorySlug,
                            'status' => true
                        ]
                    );
                    $subCategory->status = true;
                    $subCategory->save();

                    $subCategory->categories()->syncWithoutDetaching([$category->id]);
                }
            }

            // 3️⃣ Crear/obtener colección (opcional)
            $collection = null;
            if ($this->hasField($row, 'collection')) {
                $collectionName = $this->getFieldValue($row, 'collection');
                if ($collectionName) {
                    $collection = Collection::firstOrCreate(
                        ['name' => $collectionName],
                        [
                            'slug' => Str::slug($collectionName),
                            'status' => true
                        ]
                    );
                    $collection->status = true;
                    $collection->save();
                }
            }

            // 4️⃣ Crear/obtener marca (opcional)
            $brand = null;
            if ($this->hasField($row, 'marca')) {
                $marca = $this->getFieldValue($row, 'marca');
                if ($marca) {
                    $brand = Brand::firstOrCreate(
                        ['name' => $marca],
                        [
                            'slug' => Str::slug($marca),
                            'statud' => true
                        ]
                    );
                    $brand->status = true;
                    $brand->save();
                }
            }

            // 5️⃣ Generar slug único para el producto (pasando SKU para optimización en add_update)
            $slug = $this->generateUniqueSlug($nombreProducto, $this->getFieldValue($row, 'color'), $this->getFieldValue($row, 'talla'), $sku);

            // 6️⃣ Preparar datos del precio (Soles y Dólares)
            $precio = $this->getNumericValue($row, 'precio');
            $descuento = $this->getNumericValue($row, 'descuento');
            $finalPrice = $this->calculateFinalPrice($precio, $descuento);
            $discountPercent = $this->calculateDiscountPercent($precio, $descuento);

            // Precios en Dólares
            $precioDolar = $this->getNumericValue($row, 'precio_dolar');
            $precioOfertaDolar = $this->getNumericValue($row, 'precio_oferta_dolar');
            $finalPriceUsd = null;
            if ($precioOfertaDolar && $precioOfertaDolar > 0) {
                $finalPriceUsd = $precioOfertaDolar;
            } elseif ($precioDolar && $precioDolar > 0) {
                $finalPriceUsd = $precioDolar;
            }

            // 7️⃣ Crear el producto
            // 7️⃣ Obtener tienda/store_id si existe
            $store = null;
            if ($this->hasField($row, 'tienda')) {
                $store = $this->getFieldValue($row, 'tienda');
                if ($store) {
                    $store = Store::firstOrCreate(
                        ['name' => $store],
                        [
                            'slug' => Str::slug($store),
                            'status' => true
                        ]
                    );

                    $store->status = true;
                    $store->save();
                }
            }

            // Determinar si el stock es ilimitado
            $rawStock = strtolower(trim((string)$this->getFieldValue($row, 'stock', '')));
            $isUnlimitedByStockField = in_array($rawStock, ['ilimitado', 'unlimited', 'infinito', '-1']);
            $isUnlimitedByField = $this->getBooleanValue($row, 'stock_unlimited', false);
            $stockUnlimited = $isUnlimitedByStockField || $isUnlimitedByField;

            $itemData = [
                'sku' => $sku,
                'agrupador' => $this->getFieldValue($row, 'agrupador', ''),
                'name' => $nombreProducto,
                'description' => $this->getFieldValue($row, 'descripcion', ''),
                'summary' => $this->getFieldValue($row, 'summary', ''),
                'price' => $precio ?? 0,
                'price_usd' => $precioDolar,
                'discount' => $descuento,
                'final_price' => $finalPrice,
                'final_price_usd' => $finalPriceUsd,
                'discount_percent' => $discountPercent,
                'category_id' => $category->id,
                'subcategory_id' => $subCategory ? $subCategory->id : null,
                'collection_id' => $collection ? $collection->id : null,
                'brand_id' => $brand ? $brand->id : null,
                'store_id' => $store ? $store->id : null,
                'image' => $this->resolveMainImage($row, $sku),
                'slug' => $slug,
                'stock' => $stockUnlimited ? 0 : $this->getNumericValue($row, 'stock', 10),
                'stock_unlimited' => $stockUnlimited,
                'weight' => $this->getNumericValue($row, 'peso', 0),
                'pdf' => $this->resolvePdfFiles($row, $sku),
                // Nuevos campos booleanos
                'is_new' => $this->getBooleanValue($row, 'es_nuevo', false),
                'offering' => $this->getBooleanValue($row, 'en_oferta', false),
                'recommended' => $this->getBooleanValue($row, 'recomendado', false),
                'featured' => $this->getBooleanValue($row, 'destacado', false),
                'visible' => $this->forceAllVisible ? true : ($this->resolveMainImage($row, $sku) ? $this->getBooleanValue($row, 'visible', true) : false),
                'status' => $this->getBooleanValue($row, 'estado', true),
                'is_attributes' => $this->hasField($row, 'atributos'),
                'is_amenities' => $this->hasField($row, 'cualidades'),
                'is_specifications' => $this->hasField($row, 'especificaciones_principales') || $this->hasField($row, 'especificaciones_generales') || $this->hasField($row, 'especificaciones_tecnicas'),
                'is_tags' => $this->hasField($row, 'promociones'),
                'is_master' => $this->getBooleanValue($row, 'es_maestro', false),
            ];

            // Debug: verificar datos antes de crear el item
            Log::info("Datos del item antes de crear:", [
                'sku' => $sku,
                'weight_en_itemData' => $itemData['weight'],
                'itemData_completo' => $itemData
            ]);

            // Agregar campos opcionales si existen
            if ($this->hasField($row, 'color')) {
                $itemData['color'] = $this->getFieldValue($row, 'color');
            }

            if ($this->hasField($row, 'codigo_color')) {
                $codigoColorRaw = $this->getFieldValue($row, 'codigo_color');
                $colorSwatch = $this->parseColorCodes($codigoColorRaw);
                $itemData['color_type'] = $colorSwatch['color_type'];
                $itemData['color_hex'] = $colorSwatch['color_hex'];
                $itemData['color_hex_secondary'] = $colorSwatch['color_hex_secondary'];
            }

            if ($this->hasField($row, 'talla')) {
                $itemData['size'] = $this->getFieldValue($row, 'talla');
            }

            // 7️⃣ Crear/Actualizar el producto según el modo
            if ($this->importMode === 'add_update') {
                // Modo: Agregar/Actualizar - Buscar por SKU
                $result = $this->createOrUpdateItem($itemData, $sku);
                $item = $result['item'];
                $shouldProcessImages = $result['shouldProcessNewImages'];
            } else {
                // Modo: Reset - Crear siempre nuevo
                $item = Item::create($itemData);
                $shouldProcessImages = true;
            }

            if ($item) {
                // 8️⃣ Guardar especificaciones si existen
                $this->saveSpecificationsIfExists($item, $row);

                // 9️⃣ Guardar imágenes de galería (solo si hay nuevas imágenes o es un item nuevo)
                if ($shouldProcessImages) {
                    $this->saveGalleryImages($item, $row, 'sku');
                }

                // 9.5️⃣ Guardar imágenes de galería desde URLs si existen
                if ($shouldProcessImages) {
                    $this->saveGalleryImagesFromExcel($item, $row);
                }

                // 🔟 Asociar regla de descuento si existe
                $this->associateDiscountRule($item, $row);

                // 1️⃣1️⃣ Asociar promociones/tags si existen
                $this->associatePromotions($item, $row);

                // 12️⃣ Asociar atributos dinámicos si existen
                $this->associateAttributes($item, $row);

                // 13️⃣ Asociar badges (insignias) si existen
                $this->associateBadges($item, $row);

                // 14️⃣ Asociar cualidades (amenities) si existen
                $this->associateAmenities($item, $row);

                // 15️⃣ Asociar categorías y subcategorías secundarias si existen
                $this->associateSecondaryCategoriesAndSubcategories($item, $row);
            } else {
                throw new Exception("No se pudo crear el producto con SKU: {$sku}");
            }

            return $item;
        } catch (\Exception $e) {
            $rowSku = $this->getFieldValue($row, 'sku');
            $rowName = $this->getFieldValue($row, 'nombre_producto');

            // Truncar para evitar textos gigantes en el mensaje si el mapeo está cruzado
            $displaySku = $rowSku ? (strlen($rowSku) > 35 ? substr($rowSku, 0, 35) . '...' : $rowSku) : null;
            $displayName = $rowName ? (strlen($rowName) > 35 ? substr($rowName, 0, 35) . '...' : $rowName) : null;

            // Formatear un mensaje de error súper amigable para el cliente
            if ($e->getMessage() === 'SKU y nombre del producto son requeridos') {
                if (empty($rowSku) && empty($rowName)) {
                    $userMessage = "Fila {$this->rowCount}: No se pudo importar porque el SKU y el Nombre del producto están vacíos.";
                } elseif (empty($rowSku)) {
                    $userMessage = "Fila {$this->rowCount} (Nombre: '{$displayName}'): Falta el SKU del producto, el cual es obligatorio.";
                } else {
                    $userMessage = "Fila {$this->rowCount} (SKU: '{$displaySku}'): Falta el Nombre del producto, el cual es obligatorio.";
                }
            } else {
                $userMessage = "Fila {$this->rowCount}" .
                    ($displaySku ? " (SKU: '{$displaySku}')" : "") .
                    ": No se pudo procesar debido a: " . $e->getMessage();
            }

            $this->addError($userMessage);

            // Registro técnico en logs de Laravel para el desarrollador (con archivo y línea exacta)
            $technicalMessage = sprintf(
                "Error al procesar fila con SKU '%s' en fila %d: %s (Línea: %s, Archivo: %s)",
                $rowSku ?? 'sin SKU',
                $this->rowCount,
                $e->getMessage(),
                $e->getLine(),
                basename($e->getFile())
            );

            Log::error($technicalMessage, [
                'row_data' => $row,
                'trace' => $e->getTraceAsString()
            ]);

            return null;
        }
    }

    /**
     * Obtener valor numérico de un campo
     */
    private function getNumericValue(array $row, string $fieldKey, $default = null)
    {
        $value = $this->getFieldValue($row, $fieldKey);

        if (is_null($value) || $value === '') {
            return $default;
        }

        // Limpiar el valor (remover espacios, comas, etc.)
        $cleanValue = preg_replace('/[^\d.-]/', '', $value);

        return is_numeric($cleanValue) ? (float)$cleanValue : $default;
    }

    /**
     * Obtener valor booleano de un campo
     */
    private function getBooleanValue(array $row, string $fieldKey, $default = false): bool
    {
        $value = $this->getFieldValue($row, $fieldKey);

        if (is_null($value) || $value === '') {
            return $default;
        }

        $value = strtolower(trim($value));

        // Valores que se consideran true
        $trueValues = ['1', 'true', 'verdadero', 'si', 'sí', 'yes', 'y', 'activo', 'active'];
        // Valores que se consideran false
        $falseValues = ['0', 'false', 'falso', 'no', 'n', 'inactivo', 'inactive'];

        if (in_array($value, $trueValues)) {
            return true;
        }

        if (in_array($value, $falseValues)) {
            return false;
        }

        return $default;
    }

    /**
     * Calcular precio final
     */
    private function calculateFinalPrice($precio, $descuento): float
    {
        if ($descuento && $descuento > 0 && $descuento < $precio) {
            return $descuento;
        }

        return $precio ?? 0;
    }

    /**
     * Calcular porcentaje de descuento
     */
    private function calculateDiscountPercent($precio, $descuento): int
    {
        if ($descuento && $descuento > 0 && $precio && $precio > 0 && $descuento < $precio) {
            return round((100 - ($descuento / $precio) * 100));
        }

        return 0;
    }

    /**
     * Generar slug único para el producto
     */
    private function generateUniqueSlug(string $nombre, ?string $color = null, ?string $talla = null, ?string $sku = null): string
    {
        // Si estamos en add_update y el item ya existe con este SKU, conservar su slug actual
        if ($sku && $this->importMode === 'add_update') {
            $existingItem = Item::where('sku', $sku)->first();
            if ($existingItem && $existingItem->slug) {
                return $existingItem->slug;
            }
        }

        $baseSlug = Str::slug($nombre . ($color ? '-' . $color : '') . '-' . ($talla ? '-' . $talla : ''));
        $slug = $baseSlug;

        $counter = 1;
        while (Item::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . ($counter > 1 ? $counter : Crypto::short());
            $counter++;
        }

        return $slug;
    }

    /**
     * Guardar especificaciones si existen en la fila
     */
    private function saveSpecificationsIfExists(Item $item, array $row): void
    {
        // Especificaciones principales
        if ($this->hasField($row, 'especificaciones_principales')) {
            $specs = $this->getFieldValue($row, 'especificaciones_principales');
            $this->saveSpecifications($item, $specs, 'principal');
        }

        // Especificaciones generales
        if ($this->hasField($row, 'especificaciones_generales')) {
            $specs = $this->getFieldValue($row, 'especificaciones_generales');
            $this->saveSpecifications($item, $specs, 'general');
        }

        // Especificaciones técnicas
        if ($this->hasField($row, 'especificaciones_tecnicas')) {
            $specs = $this->getFieldValue($row, 'especificaciones_tecnicas');
            $this->saveSpecificationsTecnicas($item, $specs, 'tecnica');
        }

        // Especificaciones con iconos
        if ($this->hasField($row, 'especificaciones_iconos')) {
            $specs = $this->getFieldValue($row, 'especificaciones_iconos');
            $this->saveSpecificationsIcon($item, $specs, 'icono');
        }
    }

    /**
     * Guardar especificaciones principales y generales
     */
    private function saveSpecifications(Item $item, ?string $specs, string $type): void
    {
        if (empty($specs) || !is_string($specs)) {
            return;
        }

        $specsArray = explode(',', $specs);
        foreach ($specsArray as $spec) {
            $spec = trim($spec);
            if (empty($spec)) {
                continue;
            }

            if ($type === 'principal') {
                ItemSpecification::create([
                    'item_id' => $item->id,
                    'type' => $type,
                    'title' => $spec,
                    'description' => $spec,
                ]);
            } else {
                $parts = explode(':', $spec, 2);
                if (count($parts) == 2) {
                    $title = trim($parts[0]);
                    $description = trim($parts[1]);
                    ItemSpecification::create([
                        'item_id' => $item->id,
                        'type' => $type,
                        'title' => $title,
                        'description' => $description,
                    ]);
                }
            }
        }
    }

    /**
     * Guardar especificaciones técnicas (formato especial)
     * Separa por comas (,), barras (/) o saltos de línea para crear una nueva fila por cada elemento.
     * Por defecto asigna todo a descripción/valor y nada a título si no viene ":" explícito
     */
    private function saveSpecificationsTecnicas(Item $item, ?string $specs, string $type): void
    {
        if (empty($specs)) {
            return;
        }

        // Formato: separado por comas (,), barras (/) o saltos de línea (\n, \r)
        // Cada elemento se convierte en una nueva fila en item_specifications
        $rows = preg_split('/[,\/\n\r]+/', $specs);
        foreach ($rows as $row) {
            $row = trim($row);
            if (empty($row)) {
                continue;
            }

            // Si incluye ":" explícito con contenido en ambos lados, separar título y descripción
            $parts = explode(':', $row, 2);
            if (count($parts) === 2 && trim($parts[0]) !== '' && trim($parts[1]) !== '') {
                $title = trim($parts[0]);
                $description = trim($parts[1]);
            } else {
                // Por defecto: todo se asigna a descripción/valor y nada a título
                $title = '';
                $description = $row;
            }

            if (!empty($description)) {
                ItemSpecification::create([
                    'item_id' => $item->id,
                    'type' => $type,
                    'title' => $title,
                    'description' => $description,
                ]);
            }
        }
    }


    private function saveSpecificationsIcon(Item $item, ?string $specs, string $type): void
    {
        if (empty($specs) || !is_string($specs)) {
            return;
        }

        $specsArray = explode(',', $specs);
        foreach ($specsArray as $spec) {
            $spec = trim($spec);
            if (empty($spec)) {
                continue;
            }

            if ($type === 'icono') {
                ItemSpecification::create([
                    'item_id' => $item->id,
                    'type' => $type,
                    'title' => '',
                    'description' => $spec,
                ]);
            } else {
                $parts = explode(':', $spec, 2);
                if (count($parts) == 2) {
                    $title = trim($parts[0]);
                    $description = trim($parts[1]);
                    ItemSpecification::create([
                        'item_id' => $item->id,
                        'type' => $type,
                        'title' => $title,
                        'description' => $description,
                    ]);
                }
            }
        }
    }

    /**
     * Obtener imagen principal del producto
     */

    private function getMainImage(array $row, string $format): ?string
    {
        if ($format === 'agrupador') {
            $codigoagrupador = $this->getFieldValue($row, 'agrupador');
            $color = $this->getFieldValue($row, 'color');
            $images = $this->getColorNumberImages($codigoagrupador, $color);
        } else {
            $sku = $this->getFieldValue($row, 'sku');
            $images = $this->getSkuBasedImages($sku);
        }

        return $images[0] ?? null;
    }

    // private function getMainImage(string $sku): ?string
    // {
    //     $extensions = ['png', 'jpg', 'jpeg', 'webp'];
        
    //     // Buscar imagen principal (sku.ext)
    //     foreach ($extensions as $ext) {
    //         $path = "images/item/{$sku}.{$ext}";
    //         if (Storage::exists($path)) {
    //             return "{$sku}.{$ext}";
    //         }
    //     }

    //     // Buscar imagen con índice (sku_1.ext)
    //     foreach ($extensions as $ext) {
    //         $path = "images/item/{$sku}_1.{$ext}";
    //         if (Storage::exists($path)) {
    //             return "{$sku}_1.{$ext}";
    //         }
    //     }
        
    //     return null;
    // }



    /**
     * Guardar imágenes de galería
     */
    private function saveGalleryImages(Item $item, array $row, string $format): void
    {
        if ($format === 'agrupador') {
            $codigoagrupador = $this->getFieldValue($row, 'agrupador');
            $color = $this->getFieldValue($row, 'color');

            if (!$codigoagrupador || !$color) {
                if (!$this->forceAllVisible) {
                    $item->update(['visible' => false]);
                }
                return;
            }

            $this->saveColorNumberImages($item, $codigoagrupador, $color);
        } else {
            $sku = $this->getFieldValue($row, 'sku');
            $this->saveSkuBasedImages($item, $sku);
        }
    }

    // Método para formato codigoagrupador_color_numero
    private function saveColorNumberImages(Item $item, string $codigoagrupador, string $color): void
    {
        $images = $this->getColorNumberImages($codigoagrupador, $color);

        if (empty($images)) {
            // Solo ocultar si no tiene una imagen principal asignada previamente y no se forzó visibilidad
            if (empty($item->image)) {
                $item->update(['visible' => $this->forceAllVisible ? true : false]);
            }
            return;
        }

        $item->update([
            'image' => $images[0],
            'visible' => $this->forceAllVisible ? true : ($item->visible ?? true),
        ]);

        if (count($images) > 1) {
            foreach (array_slice($images, 1) as $index => $image) {
                ItemImage::create([
                    'item_id' => $item->id,
                    'url' => $image,
                    'order' => $index + 1,
                ]);
            }
        }
    }


    private function saveSkuBasedImages(Item $item, string $sku): void
    {
        $images = $this->getSkuBasedImages($sku);

        if (empty($images)) {
            // Solo ocultar si no tiene una imagen principal asignada previamente y no se forzó visibilidad
            if (empty($item->image)) {
                $item->update(['visible' => $this->forceAllVisible ? true : false]);
            }
            return;
        }

        $item->update([
            'image' => $images[0],
            'visible' => $this->forceAllVisible ? true : ($item->visible ?? true),
        ]);

        if (count($images) > 1) {
            foreach (array_slice($images, 1) as $index => $image) {
                ItemImage::create([
                    'item_id' => $item->id,
                    'url' => $image,
                    'order' => $index + 1,
                ]);
            }
        }
    }

    /**
     * Obtener imágenes basadas en el formato codigoagrupador_color_numero
     */
    /**
     * Sincroniza imagenes o archivos locales desde carpetas alternativas
     * (como storage/item, public/storage/item, etc.) hacia storage/app/images/item
     * para asegurar que el importador las detecte y el navegador las pueda cargar via /storage/images/item/
     */
    private function syncImagesFromAlternativePaths(?string $prefixOrFilename = null): void
    {
        $targetDir = storage_path('app/images/item');
        if (!is_dir($targetDir)) {
            @mkdir($targetDir, 0755, true);
        }

        $candidateDirs = [
            base_path('storage/item'),
            storage_path('item'),
            public_path('storage/item'),
            public_path('item'),
            base_path('storage/images/item'),
            storage_path('app/public/images/item'),
            storage_path('app/public/item'),
        ];

        foreach ($candidateDirs as $srcDir) {
            if (!is_dir($srcDir)) {
                continue;
            }

            // Evitar copiar sobre si mismo si es el mismo directorio real
            $realSrc = realpath($srcDir);
            $realTarget = realpath($targetDir);
            if ($realSrc && $realTarget && $realSrc === $realTarget) {
                continue;
            }

            if ($prefixOrFilename) {
                $pattern = $srcDir . DIRECTORY_SEPARATOR . $prefixOrFilename . '*';
                $files = glob($pattern);
                if (is_array($files)) {
                    foreach ($files as $file) {
                        if (is_file($file)) {
                            $dest = $targetDir . DIRECTORY_SEPARATOR . basename($file);
                            if (!file_exists($dest)) {
                                @copy($file, $dest);
                            }
                        }
                    }
                }
            } else {
                $files = glob($srcDir . DIRECTORY_SEPARATOR . '*.*');
                if (is_array($files)) {
                    foreach ($files as $file) {
                        if (is_file($file)) {
                            $dest = $targetDir . DIRECTORY_SEPARATOR . basename($file);
                            if (!file_exists($dest)) {
                                @copy($file, $dest);
                            }
                        }
                    }
                }
            }
        }
    }

    private function getColorNumberImages(string $codigoagrupador, string $color): array
    {
        $prefix = "{$codigoagrupador}_{$color}";
        $this->syncImagesFromAlternativePaths($prefix);

        $validExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        $dir = storage_path('app/images/item');
        $allFiles = [];

        if (is_dir($dir)) {
            $pattern = $dir . DIRECTORY_SEPARATOR . $prefix . '*';
            $matchingFiles = glob($pattern);
            if (is_array($matchingFiles)) {
                foreach ($matchingFiles as $file) {
                    if (!is_file($file)) continue;
                    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
                    if (!in_array($ext, $validExtensions)) continue;

                    $nameWithoutExt = pathinfo($file, PATHINFO_FILENAME);
                    $isMatch = (strcasecmp($nameWithoutExt, $prefix) === 0) ||
                        (stripos($nameWithoutExt, $prefix . '_') === 0);

                    if ($isMatch) {
                        $allFiles[] = basename($file);
                    }
                }
            }
        }

        if (empty($allFiles)) {
            return [];
        }

        natsort($allFiles);
        $allFiles = array_values($allFiles);

        $mainImage = null;

        // 1. Buscar prefix_01
        foreach ($allFiles as $f) {
            $name = pathinfo($f, PATHINFO_FILENAME);
            if (strcasecmp($name, "{$prefix}_01") === 0) {
                $mainImage = $f;
                break;
            }
        }

        // 2. Buscar prefix exacto
        if (!$mainImage) {
            foreach ($allFiles as $f) {
                $name = pathinfo($f, PATHINFO_FILENAME);
                if (strcasecmp($name, $prefix) === 0) {
                    $mainImage = $f;
                    break;
                }
            }
        }

        // 3. Buscar prefix_1
        if (!$mainImage) {
            foreach ($allFiles as $f) {
                $name = pathinfo($f, PATHINFO_FILENAME);
                if (strcasecmp($name, "{$prefix}_1") === 0) {
                    $mainImage = $f;
                    break;
                }
            }
        }

        if (!$mainImage) {
            $mainImage = $allFiles[0];
        }

        $gallery = [];
        foreach ($allFiles as $f) {
            if ($f !== $mainImage) {
                $gallery[] = $f;
            }
        }

        return array_merge([$mainImage], $gallery);
    }

    /**
     * Obtener imagenes basadas en SKU
     * Soporta los formatos:
     * - sku_01, sku_02, sku_03... (donde sku_01 es la imagen principal y el resto galeria)
     * - sku, sku_1, sku_2... (donde sku es la principal y el resto galeria)
     * - sku_1, sku_2, sku_3... (donde sku_1 es la principal y el resto galeria)
     */
    private function getSkuBasedImages(string $sku): array
    {
        // Retornar del cache si ya se busco este SKU en la misma importacion
        if (isset($this->skuImagesCache[$sku])) {
            return $this->skuImagesCache[$sku];
        }

        // Sincronizar si el usuario coloco archivos en storage/item o similares
        $this->syncImagesFromAlternativePaths($sku);

        $validExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        $dir = storage_path('app/images/item');
        $allFiles = [];

        if (is_dir($dir)) {
            $pattern = $dir . DIRECTORY_SEPARATOR . $sku . '*';
            $matchingFiles = glob($pattern);
            if (is_array($matchingFiles)) {
                foreach ($matchingFiles as $file) {
                    if (!is_file($file)) continue;
                    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
                    if (!in_array($ext, $validExtensions)) continue;

                    $nameWithoutExt = pathinfo($file, PATHINFO_FILENAME);
                    // Comprobar que realmente pertenece a este SKU y no a otro con prefijo similar (ej. PROD-1 vs PROD-10)
                    $isMatch = (strcasecmp($nameWithoutExt, $sku) === 0) ||
                        (stripos($nameWithoutExt, $sku . '_') === 0);

                    if ($isMatch) {
                        $allFiles[] = basename($file);
                    }
                }
            }
        }

        if (empty($allFiles)) {
            $this->skuImagesCache[$sku] = [];
            return [];
        }

        // Ordenamiento natural (natsort) para que _01, _02 o _1, _2, _10 queden ordenados numericamente
        natsort($allFiles);
        $allFiles = array_values($allFiles);

        // Determinar imagen principal:
        // 1. Prioridad: Formato sku_01 (sku_01 es la imagen principal)
        // 2. Prioridad: Formato sku (sku exacto como imagen principal)
        // 3. Prioridad: Formato sku_1 (sku_1 como imagen principal si no hay sku ni sku_01)
        // 4. Fallback: El primer archivo en orden natural
        $mainImage = null;

        // Buscar sku_01
        foreach ($allFiles as $f) {
            $name = pathinfo($f, PATHINFO_FILENAME);
            if (strcasecmp($name, "{$sku}_01") === 0) {
                $mainImage = $f;
                break;
            }
        }

        // Buscar sku exacto
        if (!$mainImage) {
            foreach ($allFiles as $f) {
                $name = pathinfo($f, PATHINFO_FILENAME);
                if (strcasecmp($name, $sku) === 0) {
                    $mainImage = $f;
                    break;
                }
            }
        }

        // Buscar sku_1
        if (!$mainImage) {
            foreach ($allFiles as $f) {
                $name = pathinfo($f, PATHINFO_FILENAME);
                if (strcasecmp($name, "{$sku}_1") === 0) {
                    $mainImage = $f;
                    break;
                }
            }
        }

        // Fallback: primer archivo
        if (!$mainImage) {
            $mainImage = $allFiles[0];
        }

        // Los restantes archivos corresponden a la galeria en orden
        $gallery = [];
        foreach ($allFiles as $f) {
            if ($f !== $mainImage) {
                $gallery[] = $f;
            }
        }

        $result = array_merge([$mainImage], $gallery);
        $this->skuImagesCache[$sku] = $result;
        return $result;
    }
    

    // private function saveGalleryImages(Item $item, string $sku): void
    // {
    //     $extensions = ['png', 'jpg', 'jpeg', 'webp'];
        
    //     // Primero verificar si existe la imagen principal (sku.extension)
    //     $hasMainImage = false;
    //     foreach ($extensions as $ext) {
    //         if (Storage::exists("images/item/{$sku}.{$ext}")) {
    //             $hasMainImage = true;
    //             break;
    //         }
    //     }
        
    //     // Determinar el índice inicial
    //     $startIndex = $hasMainImage ? 1 : 2;
    //     $index = $startIndex;
        
    //     while (true) {
    //         $found = false;
            
    //         // Probar ambos formatos: _01 y _1
    //         $formats = [
    //             sprintf("_%02d", $index), // Formato _01, _02, etc.
    //             "_".$index                // Formato _1, _2, etc.
    //         ];
            
    //         foreach ($formats as $suffix) {
    //             foreach ($extensions as $ext) {
    //                 $filename = "{$sku}{$suffix}.{$ext}";
    //                 $path = "images/item/{$filename}";
                    
    //                 if (Storage::exists($path)) {
    //                     ItemImage::create([
    //                         'item_id' => $item->id,
    //                         'url' => $filename,
    //                     ]);
    //                     $found = true;
    //                     break 2; // Salir de ambos foreachs
    //                 }
    //             }
    //         }

    //         if (!$found) {
    //             break;
    //         }
    //         $index++;
    //     }
    // }
    

    // private function saveGalleryImages(Item $item, string $sku): void
    // {
    //     $extensions = ['png', 'jpg', 'jpeg', 'webp'];
    //     $index = 2; // Empezar desde _2 ya que _1 puede ser la imagen principal

    //     while (true) {
    //         $found = false;
            
    //         foreach ($extensions as $ext) {
    //             $filename = "{$sku}_{$index}.{$ext}";
    //             $path = "images/item/{$filename}";
                
    //             if (Storage::exists($path)) {
    //                 ItemImage::create([
    //                     'item_id' => $item->id,
    //                     'url' => $filename,
    //                 ]);
    //                 $found = true;
    //                 break;
    //             }
    //         }

    //         if (!$found) {
    //             break;
    //         }
    //         $index++;
    //     }
    // }

    /**
     * Crear o actualizar un item basado en el SKU
     * 
     * @return array ['item' => Item, 'shouldProcessNewImages' => bool]
     */
    private function createOrUpdateItem(array $itemData, string $sku): array
    {
        // Buscar el item existente por SKU
        $existingItem = Item::where('sku', $sku)->first();

        if ($existingItem) {
            // Actualizar el item existente
            Log::info("Actualizando producto existente", [
                'sku' => $sku,
                'item_id' => $existingItem->id
            ]);

            // Verificar si hay nuevas imágenes disponibles para importar
            $newImages = $this->getSkuBasedImages($sku);
            $hasNewImages = !empty($newImages);

            // Solo eliminar especificaciones (siempre se reemplazan del Excel)
            ItemSpecification::where('item_id', $existingItem->id)->delete();

            // Solo eliminar imágenes de galería si hay nuevas imágenes para reemplazar
            if ($hasNewImages) {
                ItemImage::where('item_id', $existingItem->id)->delete();
                Log::info("Reemplazando imágenes del producto", [
                    'sku' => $sku,
                    'nuevas_imagenes' => count($newImages)
                ]);
            } else {
                // Preservar la imagen principal existente si no hay nuevas imágenes
                if ($existingItem->image) {
                    $itemData['image'] = $existingItem->image;
                }
                Log::info("Preservando imágenes existentes del producto (no hay nuevas imágenes)", [
                    'sku' => $sku,
                    'imagen_preservada' => $existingItem->image
                ]);
            }

            // Preservar PDF existente si el Excel no especificó nuevos PDFs en modo add_update
            if (empty($itemData['pdf']) && !empty($existingItem->pdf)) {
                $itemData['pdf'] = $existingItem->pdf;
            }

            // Preservar configuración de color existente si el Excel no especificó codigo_color en modo add_update
            if (!isset($itemData['color_type']) && !empty($existingItem->color_type)) {
                $itemData['color_type'] = $existingItem->color_type;
                $itemData['color_hex'] = $existingItem->color_hex;
                $itemData['color_hex_secondary'] = $existingItem->color_hex_secondary;
            }

            // Desasociar tags antiguos
            $existingItem->tags()->detach();

            // Recalcular visibilidad según switch y presencia de imagen
            if ($this->forceAllVisible) {
                $itemData['visible'] = true;
            } elseif (empty($itemData['image']) && !$hasNewImages) {
                $itemData['visible'] = false;
            }

            // Actualizar los datos del item
            $existingItem->update($itemData);

            return [
                'item' => $existingItem,
                'shouldProcessNewImages' => $hasNewImages
            ];
        } else {
            // Crear nuevo item
            Log::info("Creando nuevo producto", [
                'sku' => $sku
            ]);

            $newItem = Item::create($itemData);

            return [
                'item' => $newItem,
                'shouldProcessNewImages' => true
            ];
        }
    }

    /**
     * Verificar si una fila está vacía
     */
    private function isRowEmpty(array $row): bool
    {
        // Si no hay SKU, la fila está vacía
        if (!$this->hasField($row, 'sku')) {
            return true;
        }

        // Verificar si todas las columnas están vacías
        foreach ($row as $value) {
            if (!is_null($value) && trim(strval($value)) !== '') {
                return false;
            }
        }

        return true;
    }

    /**
     * Manejo de errores
     */
    public function onError(Throwable $e)
    {
        $this->addError("Error general: " . $e->getMessage());
    }

    public function onFailure(Failure ...$failures)
    {
        foreach ($failures as $failure) {
            $this->addError(sprintf(
                "Fila %d, Columna '%s': %s",
                $failure->row(),
                $failure->attribute(),
                implode(', ', $failure->errors())
            ));
        }
    }

    public function getErrors(): array
    {
        return $this->errors;
    }

    private function addError(string $message): void
    {
        $this->errors[] = $message;
    }

    /**
     * Configurar mapeos de campos personalizados
     */
    public function setFieldMappings(array $mappings): self
    {
        $this->fieldMappings = array_merge($this->fieldMappings, $mappings);
        return $this;
    }

    /**
     * Obtener mapeos de campos actuales
     */
    public function getFieldMappings(): array
    {
        return $this->fieldMappings;
    }

    /**
     * Parsea la columna codigo_color para soportar 1 color (#a49389) o 2 colores separados por '>' (#a49389 > #f1ede1)
     *
     * @param string|null $raw
     * @return array ['color_type' => 'single'|'double', 'color_hex' => ?string, 'color_hex_secondary' => ?string]
     */
    private function parseColorCodes(?string $raw): array
    {
        if (empty($raw) || !is_string($raw)) {
            return [
                'color_type' => 'single',
                'color_hex' => null,
                'color_hex_secondary' => null
            ];
        }

        $raw = trim($raw);
        if ($raw === '' || in_array(strtolower($raw), ['null', 'undefined', 'none', 'n/a', '-'])) {
            return [
                'color_type' => 'single',
                'color_hex' => null,
                'color_hex_secondary' => null
            ];
        }

        if (str_contains($raw, '>')) {
            $parts = explode('>', $raw);
            $hex1 = $this->sanitizeHexColor($parts[0] ?? null);
            $hex2 = $this->sanitizeHexColor($parts[1] ?? null);

            if ($hex1 && $hex2) {
                return [
                    'color_type' => 'double',
                    'color_hex' => $hex1,
                    'color_hex_secondary' => $hex2
                ];
            } elseif ($hex1 || $hex2) {
                return [
                    'color_type' => 'single',
                    'color_hex' => $hex1 ?: $hex2,
                    'color_hex_secondary' => null
                ];
            }
        }

        $hex = $this->sanitizeHexColor($raw);
        return [
            'color_type' => 'single',
            'color_hex' => $hex,
            'color_hex_secondary' => null
        ];
    }

    /**
     * Limpia y valida que un string sea un código hexadecimal válido con '#' inicial
     */
    private function sanitizeHexColor(?string $val): ?string
    {
        if (!$val || !is_string($val)) return null;
        $s = trim($val);
        if ($s === '' || in_array(strtolower($s), ['null', 'undefined', 'none', 'n/a', '-'])) return null;

        $clean = ltrim($s, '#');
        if (preg_match('/^[0-9A-Fa-f]{3,8}$/', $clean)) {
            return '#' . $clean;
        }

        return null;
    }

    /**
     * Resuelve y descarga los archivos PDF especificados en la fila del Excel
     * o busca localmente según el SKU como fallback.
     *
     * Formatos aceptados en la celda del Excel:
     * 1. Nombre: URL | Nombre: URL (ej: Ficha Técnica: https://drive.google.com/... | Manual: https://...)
     * 2. URL1 | URL2 (sin nombre explícito)
     * 3. URLs separadas por coma, punto y coma o salto de línea
     * 4. URLs de Google Drive (se convierten automáticamente a descarga directa)
     * 
     * @return array|null Arreglo de PDFs en formato [['name' => '...', 'url' => '...', 'order' => 1], ...]
     */
    private function resolvePdfFiles(array $row, string $sku): ?array
    {
        $pdfCell = $this->getFieldValue($row, 'pdf');

        // Si la celda está vacía, fallback: buscar archivo local {sku}.pdf
        if (empty($pdfCell) || !is_string($pdfCell)) {
            $localPdf = "images/item/{$sku}.pdf";
            if (Storage::exists($localPdf)) {
                return [
                    [
                        'name' => 'Ficha Técnica',
                        'url' => "{$sku}.pdf",
                        'order' => 1
                    ]
                ];
            }
            return null;
        }

        $pdfCell = trim($pdfCell);
        if (empty($pdfCell)) {
            return null;
        }

        // Separar múltiples entradas por comas (,), barras (|), punto y coma (;), o saltos de línea (\n)
        if (str_contains($pdfCell, 'http://') || str_contains($pdfCell, 'https://')) {
            $segments = preg_split('/[\|\;\n]+|,(?=\s*[^:,]+:\s*https?:\/\/|\s*https?:\/\/)/i', $pdfCell);
        } else {
            $segments = preg_split('/[\|\;\n,]+/', $pdfCell);
        }
        $result = [];
        $order = 1;

        foreach ($segments as $segment) {
            $segment = trim($segment);
            if (empty($segment)) {
                continue;
            }

            $displayName = null;
            $urlOrPath = null;

            // 1. URL directa (sin etiqueta: empieza por http:// o https://)
            if (str_starts_with($segment, 'http://') || str_starts_with($segment, 'https://')) {
                $urlOrPath = $segment;
            }
            // 2. Formato: "Nombre del PDF : URL"
            elseif (preg_match('/^([^:]+?)\s*:\s*(https?:\/\/.+)$/i', $segment, $matches)) {
                $displayName = trim($matches[1]);
                $urlOrPath = trim($matches[2]);
            }
            // 3. Formato: "Nombre : archivo_local.pdf"
            elseif (preg_match('/^([^:]+?)\s*:\s*([^:]+)$/i', $segment, $matches)) {
                $displayName = trim($matches[1]);
                $urlOrPath = trim($matches[2]);
            }
            // 4. Solo nombre de archivo o texto local
            else {
                $urlOrPath = $segment;
            }

            if (empty($urlOrPath)) {
                continue;
            }

            // Descargar si es una URL remota
            if (str_starts_with($urlOrPath, 'http://') || str_starts_with($urlOrPath, 'https://')) {
                $filename = $this->downloadAndSavePdfFromUrl($urlOrPath, $sku, $order);
                if ($filename) {
                    $result[] = [
                        'name' => $displayName ?: ($order === 1 ? 'Ficha Técnica' : "Documento {$order}"),
                        'url' => $filename,
                        'order' => $order
                    ];
                    $order++;
                }
            } else {
                // Archivo local existente
                $cleanPath = ltrim($urlOrPath, '/');
                $filename = basename($cleanPath);
                if (Storage::exists("images/item/{$filename}")) {
                    $result[] = [
                        'name' => $displayName ?: pathinfo($filename, PATHINFO_FILENAME),
                        'url' => $filename,
                        'order' => $order
                    ];
                    $order++;
                }
            }
        }

        return !empty($result) ? $result : null;
    }

    /**
     * Descarga un archivo PDF desde una URL remota (incluyendo Google Drive)
     * y lo guarda en storage/app/images/item/
     */
    private function downloadAndSavePdfFromUrl(string $url, string $sku, int $index = 1): ?string
    {
        try {
            $url = trim($url);
            if (empty($url) || !filter_var($url, FILTER_VALIDATE_URL)) {
                return null;
            }

            // Cache durante el proceso de importación
            if (isset(self::$downloadCache['pdf_' . $url])) {
                return self::$downloadCache['pdf_' . $url];
            }

            // Transformar enlaces de Google Drive a descarga directa
            $downloadUrl = $this->transformGoogleDriveUrl($url);

            // Crear archivo temporal
            $tempFile = tempnam(sys_get_temp_dir(), 'import_pdf_');
            if (!$tempFile) {
                return null;
            }

            $ch = curl_init($downloadUrl);
            $fp = fopen($tempFile, 'wb');
            curl_setopt($ch, CURLOPT_FILE, $fp);
            curl_setopt($ch, CURLOPT_HEADER, 0);
            curl_setopt($ch, CURLOPT_TIMEOUT, 60);
            curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($ch, CURLOPT_MAXREDIRS, 10);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
            curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

            $success = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            fclose($fp);

            if (!$success || $httpCode >= 400 || !file_exists($tempFile) || filesize($tempFile) === 0) {
                @unlink($tempFile);
                Log::warning("No se pudo descargar el PDF desde {$url} (HTTP {$httpCode})");
                return null;
            }

            // Generar nombre seguro para el PDF
            $safeSku = Str::slug($sku);
            $uuid = Crypto::randomUUID();
            $filename = !empty($safeSku) ? "{$safeSku}_pdf_{$uuid}.pdf" : "pdf_{$uuid}.pdf";
            $storagePath = "images/item/{$filename}";

            Storage::put($storagePath, file_get_contents($tempFile));
            @unlink($tempFile);

            self::$downloadCache['pdf_' . $url] = $filename;
            Log::info("PDF descargado y guardado exitosamente: {$filename} para SKU {$sku}");
            return $filename;
        } catch (\Exception $e) {
            Log::error("Error al descargar PDF desde {$url}: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Convierte una URL de visualización o compartición de Google Drive
     * en una URL de descarga directa de binario.
     */
    private function transformGoogleDriveUrl(string $url): string
    {
        if (str_contains($url, 'drive.google.com') || str_contains($url, 'docs.google.com')) {
            $fileId = null;

            // Patrón 1: /file/d/{FILE_ID}/view o /d/{FILE_ID}
            if (preg_match('/\/d\/([a-zA-Z0-9_-]+)/', $url, $matches)) {
                $fileId = $matches[1];
            }
            // Patrón 2: ?id={FILE_ID} o &id={FILE_ID}
            elseif (preg_match('/[?&]id=([a-zA-Z0-9_-]+)/', $url, $matches)) {
                $fileId = $matches[1];
            }

            if ($fileId) {
                return "https://drive.usercontent.google.com/download?id={$fileId}&export=download";
            }
        }

        return $url;
    }

    /**
     * Obtener archivo PDF del producto basado en el SKU (método legacy para compatibilidad)
     */
    private function getPdfFile(string $sku): ?string
    {
        $path = "images/item/{$sku}.pdf";

        if (Storage::exists($path)) {
            return "{$sku}.pdf";
        }

        return null;
    }

    /**
     * Asociar regla de descuento al producto
     */
    private function associateDiscountRule(Item $item, array $row): void
    {
        if (!$this->hasField($row, 'regla_descuento')) {
            return;
        }

        $discountRuleName = $this->getFieldValue($row, 'regla_descuento');
        if (empty($discountRuleName)) {
            return;
        }

        // Buscar la regla de descuento por nombre exacto primero, luego con LIKE
        $discountRule = DiscountRule::where('name', $discountRuleName)->first();

        if (!$discountRule) {
            $discountRule = DiscountRule::where('name', 'like', "%{$discountRuleName}%")
                ->orWhere('description', 'like', "%{$discountRuleName}%")
                ->first();
        }

        if (!$discountRule) {
            // Solo crear nueva regla si no existe ninguna coincidencia
            // Usar un tipo por defecto más seguro
            $ruleType = 'quantity_discount'; // Tipo por defecto más común para productos
            $defaultConfig = $this->getDefaultRuleConfig($ruleType, $item);

            $discountRule = DiscountRule::create([
                'name' => $discountRuleName,
                'description' => "Regla creada automáticamente desde Excel: {$discountRuleName}",
                'active' => true,
                'rule_type' => $ruleType,
                'priority' => 1,
                'starts_at' => now(),
                'ends_at' => now()->addMonths(12),
                'conditions' => $defaultConfig['conditions'],
                'actions' => $defaultConfig['actions']
            ]);

            Log::info("Nueva regla de descuento creada", [
                'rule_name' => $discountRuleName,
                'rule_type' => $ruleType,
                'rule_id' => $discountRule->id
            ]);
        } else {
            // Si la regla existe, usar su tipo real de la base de datos
            Log::info("Regla de descuento encontrada", [
                'rule_name' => $discountRule->name,
                'rule_type' => $discountRule->rule_type,
                'rule_id' => $discountRule->id
            ]);
        }

        // Solo asociar a productos específicos si el tipo de regla lo permite
        if ($this->canRuleBeAssociatedToProducts($discountRule->rule_type)) {
            $this->associateRuleToProduct($discountRule, $item);
        } else {
            // Para reglas globales (como cart_discount), solo crear un tag informativo
            $this->createInformationalTag($discountRule, $item);
        }
    }

    /**
     * Obtener configuración por defecto según el tipo de regla
     */
    private function getDefaultRuleConfig(string $ruleType, Item $item): array
    {
        switch ($ruleType) {
            case 'quantity_discount':
                return [
                    'conditions' => [
                        'min_quantity' => 2,
                        'product_ids' => [$item->id],
                        'category_ids' => []
                    ],
                    'actions' => [
                        'discount_type' => 'percentage',
                        'discount_value' => 10
                    ]
                ];

            case 'buy_x_get_y':
                return [
                    'conditions' => [
                        'buy_quantity' => 2,
                        'product_ids' => [$item->id]
                    ],
                    'actions' => [
                        'get_quantity' => 1,
                        'discount_type' => 'fixed',
                        'discount_value' => 0
                    ]
                ];

            case 'bundle_discount':
                return [
                    'conditions' => [
                        'required_products' => [$item->id],
                        'min_quantity_each' => 1
                    ],
                    'actions' => [
                        'discount_type' => 'percentage',
                        'discount_value' => 25
                    ]
                ];

            case 'cart_discount':
            default:
                return [
                    'conditions' => [
                        'min_amount' => 100,
                        'currency' => 'PEN'
                    ],
                    'actions' => [
                        'discount_type' => 'percentage',
                        'discount_value' => 10
                    ]
                ];
        }
    }

    /**
     * Verificar si el tipo de regla puede ser asociado a productos específicos
     */
    private function canRuleBeAssociatedToProducts(string $ruleType): bool
    {
        $productSpecificRules = [
            'quantity_discount',  // Descuento por cantidad de productos específicos
            'buy_x_get_y',       // Compra X lleva Y de productos específicos
            'bundle_discount'     // Descuento por paquete de productos específicos
        ];

        return in_array($ruleType, $productSpecificRules);
    }

    /**
     * Asociar regla a producto específico (actualizar conditions)
     */
    private function associateRuleToProduct(DiscountRule $discountRule, Item $item): void
    {
        try {
            $conditions = $discountRule->conditions ?? [];

            // Agregar el producto a las condiciones según el tipo de regla
            switch ($discountRule->rule_type) {
                case 'quantity_discount':
                case 'buy_x_get_y':
                    $productIds = $conditions['product_ids'] ?? [];
                    if (!in_array($item->id, $productIds)) {
                        $productIds[] = $item->id;
                        $conditions['product_ids'] = $productIds;
                    }
                    break;

                case 'bundle_discount':
                    $requiredProducts = $conditions['required_products'] ?? [];
                    if (!in_array($item->id, $requiredProducts)) {
                        $requiredProducts[] = $item->id;
                        $conditions['required_products'] = $requiredProducts;
                    }
                    break;
            }

            // Actualizar las condiciones de la regla
            $discountRule->update(['conditions' => $conditions]);

            // Crear tag informativo para el producto
            $this->createInformationalTag($discountRule, $item);

            Log::info("Producto asociado a regla de descuento", [
                'item_id' => $item->id,
                'item_sku' => $item->sku,
                'discount_rule_id' => $discountRule->id,
                'rule_type' => $discountRule->rule_type,
                'updated_conditions' => $conditions
            ]);
        } catch (Exception $e) {
            Log::error("Error al asociar producto a regla de descuento: " . $e->getMessage(), [
                'item_id' => $item->id,
                'discount_rule_id' => $discountRule->id,
                'rule_type' => $discountRule->rule_type
            ]);
        }
    }

    /**
     * Crear tag informativo para identificar productos con reglas
     */
    private function createInformationalTag(DiscountRule $discountRule, Item $item): void
    {
        try {
            $ruleTagName = "Regla: {$discountRule->name}";
            $ruleTag = Tag::firstOrCreate(
                ['name' => $ruleTagName],
                [
                    'description' => "Tag automático para regla de descuento: {$discountRule->name} (Tipo: {$discountRule->rule_type})",
                    'tag_type' => 'discount_rule',
                    'status' => true,
                    'visible' => false, // No visible en el front, solo para organización
                    'promotional_status' => 'permanent'
                ]
            );

            // Asociar el tag al producto para facilitar búsquedas y reportes
            if (!$item->tags()->where('tag_id', $ruleTag->id)->exists()) {
                $item->tags()->attach($ruleTag->id);
            }
        } catch (Exception $e) {
            Log::error("Error al crear tag informativo: " . $e->getMessage(), [
                'item_id' => $item->id,
                'discount_rule_id' => $discountRule->id
            ]);
        }
    }

    /**
     * Asociar promociones/tags al producto
     */
    private function associatePromotions(Item $item, array $row): void
    {
        if (!$this->hasField($row, 'promociones')) {
            return;
        }

        $promotions = $this->getFieldValue($row, 'promociones');
        if (empty($promotions)) {
            return;
        }

        // Separar múltiples promociones por coma
        $promotionsList = explode(',', $promotions);

        foreach ($promotionsList as $promotionName) {
            $promotionName = trim($promotionName);
            if (empty($promotionName)) {
                continue;
            }

            // Buscar o crear el tag
            $tag = Tag::firstOrCreate(
                ['name' => $promotionName],
                [
                    'slug' => Str::slug($promotionName),
                    'tag_type' => 'item', // Especificar que es para items
                    'status' => true,
                ]
            );

            // Asociar el tag al producto usando la tabla pivot item_tags
            try {
                // Verificar si ya está asociado para evitar duplicados
                if (!$item->tags()->where('tag_id', $tag->id)->exists()) {
                    $item->tags()->attach($tag->id);
                }
            } catch (Exception $e) {
                Log::error("Error al asociar tag: " . $e->getMessage(), [
                    'item_id' => $item->id,
                    'tag_id' => $tag->id,
                    'tag_name' => $promotionName
                ]);
            }
        }
    }

    /**
     * Asociar atributos dinámicos con soporte para tipo de atributo
     */
    private function associateAttributes(Item $item, array $row): void
    {
        $atributosStr = $this->getFieldValue($row, 'atributos');
        $valoresStr = $this->getFieldValue($row, 'valores');

        if (!$atributosStr || !$valoresStr) {
            return;
        }

        $atributos = explode(',', $atributosStr);
        $valores = explode(',', $valoresStr);

        $tiposStr = $this->getFieldValue($row, 'tipos_atributos');
        $tipos = $tiposStr ? array_map('trim', explode(',', $tiposStr)) : [];

        // Limpiar espacios en blanco
        $atributos = array_map('trim', $atributos);
        $valores = array_map('trim', $valores);

        $validTypes = ['text', 'number', 'select', 'color'];
        $syncData = [];

        foreach ($atributos as $index => $attrRaw) {
            if (empty($attrRaw)) continue;

            // El valor correspondiente está en el mismo índice
            $value = $valores[$index] ?? null;
            if (is_null($value) || $value === '') continue;

            // Soporta sintaxis inline en el nombre: "Potencia:number" o "Potencia:number:W" o solo "Potencia"
            $parts = explode(':', $attrRaw);
            $cleanName = trim($parts[0]);
            $typeInline = isset($parts[1]) ? strtolower(trim($parts[1])) : null;
            $unitInline = isset($parts[2]) ? trim($parts[2]) : null;

            if (empty($cleanName)) continue;

            // Determinar tipo: columna tipos_atributos > inline > 'text'
            $type = 'text';
            if ($typeInline && in_array($typeInline, $validTypes)) {
                $type = $typeInline;
            } elseif (isset($tipos[$index])) {
                $candidateType = strtolower(trim($tipos[$index]));
                if (in_array($candidateType, $validTypes)) {
                    $type = $candidateType;
                }
            }

            // Buscar o crear atributo
            $attribute = \App\Models\Attribute::where('name', $cleanName)->first();
            if (!$attribute) {
                $attribute = \App\Models\Attribute::create([
                    'name' => $cleanName,
                    'slug' => \Illuminate\Support\Str::slug($cleanName),
                    'type' => $type,
                    'unit' => $unitInline,
                    'status' => true,
                    'visible' => true,
                    'order_index' => $index,
                ]);
            } else {
                // Si el tipo actual es 'text' pero ahora se especificó 'number', 'select', etc., actualizarlo
                $updates = [];
                if ($type !== 'text' && $attribute->type !== $type) {
                    $updates['type'] = $type;
                }
                if ($unitInline && empty($attribute->unit)) {
                    $updates['unit'] = $unitInline;
                }
                if (!empty($updates)) {
                    $attribute->update($updates);
                }
            }

            // Para atributos de tipo texto o número con múltiples valores separados por guión "-",
            // normalizar los valores limpiando espacios para que queden "val1 - val2 - val3"
            if (($type === 'text' || $type === 'number') && str_contains($value, '-')) {
                $subValues = array_filter(array_map('trim', explode('-', $value)), fn($v) => $v !== '');
                if (!empty($subValues)) {
                    $value = implode(' - ', $subValues);
                }
            }

            $syncData[$attribute->id] = [
                'value' => $value,
                'order_index' => $index
            ];
        }

        if (!empty($syncData)) {
            $item->attributes()->sync($syncData);
            $item->update(['is_attributes' => true]);
        }
    }

    /**
     * Asociar badges (insignias) al producto
     */
    private function associateBadges(Item $item, array $row): void
    {
        $badgesStr = $this->getFieldValue($row, 'badges');
        if (!$badgesStr) {
            return;
        }

        $badgeNames = array_filter(array_map('trim', explode(',', $badgesStr)));
        if (empty($badgeNames)) {
            return;
        }

        $syncData = [];
        $order = 0;
        $firstBadgeId = null;

        foreach ($badgeNames as $name) {
            if (empty($name)) continue;

            $badge = \App\Models\Badge::firstOrCreate(
                ['name' => $name],
                [
                    'order_index' => $order,
                    'background_color' => '#000000',
                    'text_color' => '#FFFFFF',
                    'visible' => true,
                    'status' => true,
                ]
            );

            if (!$firstBadgeId) {
                $firstBadgeId = $badge->id;
            }

            $syncData[$badge->id] = [
                'id' => (string) Str::uuid(),
                'order_index' => $order++
            ];
        }

        if (!empty($syncData)) {
            $item->badges()->sync($syncData);
            if ($firstBadgeId) {
                $item->update(['badge_id' => $firstBadgeId]);
            }
        }
    }

    /**
     * Asociar cualidades (amenities destacadas) al producto
     */
    private function associateAmenities(Item $item, array $row): void
    {
        $amenitiesStr = $this->getFieldValue($row, 'cualidades');
        if (!$amenitiesStr) {
            return;
        }

        $amenityNames = array_filter(array_map('trim', explode(',', $amenitiesStr)));
        if (empty($amenityNames)) {
            return;
        }

        $amenityIds = [];
        foreach ($amenityNames as $name) {
            if (empty($name)) continue;

            $amenity = \App\Models\Amenity::firstOrCreate(
                ['name' => $name],
                [
                    'slug' => Str::slug($name),
                    'visible' => true,
                    'status' => true,
                ]
            );

            $amenityIds[] = $amenity->id;
        }

        if (!empty($amenityIds)) {
            $item->amenities()->sync($amenityIds);
            $item->update(['is_amenities' => true]);
        }
    }

    /**
     * Asociar categorías y subcategorías secundarias si se definieron en el Excel.
     * Formato esperado por celda: "Categoría > Subcategoría, Otra Categoría > Otra Subcategoría"
     * o simplemente "Categoría, Otra Categoría"
     * 
     * Reglas de duplicados:
     * 1. No duplicar categorías extras cuando no tengan subcategoría (ej: "CatA, CatA" -> solo una vez).
     * 2. No duplicar pares idénticos de categoría con subcategoría (ej: "CatA > SubA, CatA > SubA" -> solo una vez).
     * 3. Si una categoría secundaria se repite pero con subcategorías DIFERENTES (ej: "CatA > Sub1, CatA > Sub2"),
     *    se importa la categoría secundaria (una sola vez) y se importan TODAS sus subcategorías diferentes asociadas.
     * 4. Evitar asociar como secundaria si coincide con la categoría o subcategoría principal del item.
     */
    private function associateSecondaryCategoriesAndSubcategories(Item $item, array $row): void
    {
        if (!$this->hasField($row, 'categorias_secundarias')) {
            return;
        }

        $raw = $this->getFieldValue($row, 'categorias_secundarias');
        if ($raw === null || trim((string)$raw) === '') {
            return;
        }

        // Normalizar saltos de línea a comas y separar por comas
        $rawClean = str_replace(["\r\n", "\r", "\n"], ',', (string)$raw);
        $entries = array_filter(array_map('trim', explode(',', $rawClean)));
        if (empty($entries)) {
            return;
        }

        $categoryIds = [];
        $subcategoryIds = [];
        $seenPairs = [];
        $hasSubcategorySpecified = false;

        foreach ($entries as $entry) {
            $entry = trim($entry);
            if (empty($entry)) {
                continue;
            }

            if (str_contains($entry, '>')) {
                $parts = array_map('trim', explode('>', $entry, 2));
                $catPart = $parts[0] ?? '';
                $subPart = $parts[1] ?? '';
            } else {
                $catPart = $entry;
                $subPart = '';
            }

            $catPart = trim($catPart);
            $subPart = trim($subPart);

            if (empty($catPart)) {
                continue;
            }

            // Claves normalizadas para detección estricta de duplicados (insensible a mayúsculas y espacios múltiples)
            $normCat = mb_strtolower(trim(preg_replace('/\s+/', ' ', $catPart)), 'UTF-8');
            $normSub = !empty($subPart) ? mb_strtolower(trim(preg_replace('/\s+/', ' ', $subPart)), 'UTF-8') : '';

            $pairKey = $normCat . '>>>' . $normSub;

            // Si este par exacto (Categoría o Categoría > Subcategoría) ya fue procesado en esta celda, ignorar duplicado
            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            // 1. Buscar o crear la Categoría
            $catSlug = Str::slug($catPart);
            $category = Category::where('slug', $catSlug)
                ->orWhereRaw('LOWER(name) = ?', [$normCat])
                ->first();

            if (!$category) {
                if (Category::where('slug', $catSlug)->exists()) {
                    $catSlug .= '-' . Crypto::short();
                }
                $category = Category::create([
                    'name' => $catPart,
                    'slug' => $catSlug,
                    'status' => true,
                ]);
            } elseif (!$category->status) {
                $category->status = true;
                $category->save();
            }

            $isPrimaryCategory = $category && (string)$category->id === (string)$item->category_id;
            $hasValidSecondarySub = false;

            // 2. Si se especificó subcategoría, buscar o crear y vincularla a la categoría
            if (!empty($subPart) && $category) {
                $hasSubcategorySpecified = true;

                $subSlug = Str::slug($subPart);
                $subCategory = SubCategory::where('slug', $subSlug)
                    ->orWhereRaw('LOWER(name) = ?', [$normSub])
                    ->first();

                if (!$subCategory) {
                    if (SubCategory::where('slug', $subSlug)->exists()) {
                        $subSlug .= '-' . Crypto::short();
                    }
                    $subCategory = SubCategory::create([
                        'name' => $subPart,
                        'slug' => $subSlug,
                        'status' => true,
                    ]);
                } elseif (!$subCategory->status) {
                    $subCategory->status = true;
                    $subCategory->save();
                }

                // Asegurar que la subcategoría esté vinculada a la categoría en category_sub_category
                $subCategory->categories()->syncWithoutDetaching([$category->id]);

                // Evitar asociar como secundaria si es la subcategoría principal del item
                if ((string)$subCategory->id !== (string)$item->subcategory_id) {
                    $hasValidSecondarySub = true;
                    if (!isset($subcategoryIds[$subCategory->id])) {
                        $subcategoryIds[$subCategory->id] = ['id' => (string) Str::uuid()];
                    }
                }
            }

            // Asociar categoría secundaria:
            // - Si es una categoría distinta a la principal: se asocia siempre.
            // - Si es igual a la categoría principal: se asocia si aportó una subcategoría secundaria válida diferente.
            if ($category) {
                if (!$isPrimaryCategory || $hasValidSecondarySub) {
                    if (!isset($categoryIds[$category->id])) {
                        $categoryIds[$category->id] = ['id' => (string) Str::uuid()];
                    }
                }
            }
        }

        try {
            if (!empty($categoryIds)) {
                $item->secondaryCategories()->sync($categoryIds);
            }

            if (!empty($subcategoryIds) || $hasSubcategorySpecified) {
                $item->secondarySubcategories()->sync($subcategoryIds);
            }
        } catch (\Throwable $e) {
            Log::error("Error al asociar categorías/subcategorías secundarias para item {$item->sku}: " . $e->getMessage());
        }
    }

    /**
     * Resuelve la imagen principal descargándola si es una URL,
     * o buscando localmente en caso contrario.
     */
    private function resolveMainImage(array $row, ?string $sku = null): ?string
    {
        $mainImageUrl = $this->getFieldValue($row, 'imagen');
        if ($mainImageUrl && (str_starts_with($mainImageUrl, 'http://') || str_starts_with($mainImageUrl, 'https://'))) {
            // Si el producto ya tiene imagen local y existe el archivo, no volver a descargarla en add_update
            if ($sku && $this->importMode === 'add_update') {
                $existingItem = Item::where('sku', $sku)->first();
                if ($existingItem && $existingItem->image && Storage::exists("images/item/{$existingItem->image}")) {
                    return $existingItem->image;
                }
            }
            return $this->downloadAndSaveImageFromUrl($mainImageUrl);
        }
        return $this->getMainImage($row, 'sku');
    }

    /**
     * Descarga y guarda imágenes para la galería desde las URLs definidas en el Excel.
     */
    private function saveGalleryImagesFromExcel(Item $item, array $row): void
    {
        if (!$this->hasField($row, 'galeria')) {
            return;
        }

        $galleryStr = $this->getFieldValue($row, 'galeria');
        if (empty($galleryStr)) {
            return;
        }

        // Si estamos en add_update y ya existen imágenes de galería, no volver a descargarlas
        if ($this->importMode === 'add_update' && $item->images()->exists()) {
            return;
        }

        // Separar múltiples URLs por comas o saltos de línea
        $urls = preg_split('/[\n,]+/', $galleryStr);
        $lastOrder = $item->images()->max('order') ?? 0;
        $orderIndex = 1;

        foreach ($urls as $url) {
            $url = trim($url);
            if (empty($url)) {
                continue;
            }

            if (str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
                $filename = $this->downloadAndSaveImageFromUrl($url);
                if ($filename) {
                    $item->images()->create([
                        'url' => $filename,
                        'order' => $lastOrder + $orderIndex
                    ]);
                    $orderIndex++;
                }
            }
        }
    }

    /**
     * Descarga una imagen desde una URL remota, la optimiza convirtiéndola a WebP
     * y la guarda en storage utilizando una lógica similar a BasicController::saveImage.
     */
    private function downloadAndSaveImageFromUrl(string $url): ?string
    {
        try {
            $url = trim($url);
            if (empty($url) || !filter_var($url, FILTER_VALIDATE_URL)) {
                return null;
            }

            // Verificar si la imagen ya fue descargada en este proceso
            if (isset(self::$downloadCache[$url])) {
                return self::$downloadCache[$url];
            }

            // Crear archivo temporal
            $tempFile = tempnam(sys_get_temp_dir(), 'import_img_');
            if (!$tempFile) {
                return null;
            }

            // Descargar usando cURL
            $ch = curl_init($url);
            $fp = fopen($tempFile, 'wb');
            curl_setopt($ch, CURLOPT_FILE, $fp);
            curl_setopt($ch, CURLOPT_HEADER, 0);
            curl_setopt($ch, CURLOPT_TIMEOUT, 30);
            curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
            curl_exec($ch);
            curl_close($ch);
            fclose($fp);

            if (!file_exists($tempFile) || !filesize($tempFile)) {
                @unlink($tempFile);
                return null;
            }

            // Optimizar y convertir a WebP
            $uuid = Crypto::randomUUID();
            $imgInfo = @getimagesize($tempFile);
            if ($imgInfo) {
                $mime = $imgInfo['mime'];
                $sourceImage = null;
                switch ($mime) {
                    case 'image/jpeg':
                    case 'image/jpg':
                        if (function_exists('imagecreatefromjpeg')) {
                            $sourceImage = @imagecreatefromjpeg($tempFile);
                        }
                        break;
                    case 'image/png':
                        if (function_exists('imagecreatefrompng')) {
                            $sourceImage = @imagecreatefrompng($tempFile);
                            if ($sourceImage) {
                                imagealphablending($sourceImage, false);
                                imagesavealpha($sourceImage, true);
                            }
                        }
                        break;
                    case 'image/webp':
                        if (function_exists('imagecreatefromwebp')) {
                            $sourceImage = @imagecreatefromwebp($tempFile);
                        }
                        break;
                }

                if ($sourceImage && function_exists('imagewebp')) {
                    $webpTempPath = tempnam(sys_get_temp_dir(), 'webp_');
                    if (@imagewebp($sourceImage, $webpTempPath, 90)) {
                        $path = "images/item/{$uuid}.webp";
                        Storage::put($path, file_get_contents($webpTempPath));
                        @imagedestroy($sourceImage);
                        @unlink($webpTempPath);
                        @unlink($tempFile);

                        self::$downloadCache[$url] = "{$uuid}.webp";
                        return "{$uuid}.webp";
                    }
                    @imagedestroy($sourceImage);
                    @unlink($webpTempPath);
                }
            }

            // Fallback: guardar archivo original si no se puede convertir
            $ext = strtolower(pathinfo($url, PATHINFO_EXTENSION));
            if (empty($ext) || !in_array($ext, ['png', 'jpg', 'jpeg', 'webp', 'gif'])) {
                $ext = 'png'; // default
            }
            $path = "images/item/{$uuid}.{$ext}";
            Storage::put($path, file_get_contents($tempFile));
            @unlink($tempFile);

            $filename = "{$uuid}.{$ext}";
            self::$downloadCache[$url] = $filename;
            return $filename;
        } catch (\Exception $e) {
            Log::error("Error al descargar imagen desde URL {$url}: " . $e->getMessage());
            return null;
        }
    }
}
