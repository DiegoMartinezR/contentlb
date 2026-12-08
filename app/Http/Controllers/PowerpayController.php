<?php

namespace App\Http\Controllers;

use App\Models\General;
use App\Models\Item;
use App\Models\Combo;
use App\Models\Coupon;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\SaleStatus;
use App\Models\User;
use App\Helpers\TaxHelper;
use App\Helpers\CommissionHelper;
use App\Helpers\NotificationHelper;
use App\Notifications\PurchaseSummaryNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cookie;

class PowerpayController extends Controller
{
    /**
     * Obtiene las credenciales de Powerpay configuradas en Generals
     */
    public function getPowerpayCredentials()
    {
        $enabled = General::where('correlative', 'checkout_powerpay')->first();
        $name = General::where('correlative', 'checkout_powerpay_name')->first();
        $merchantId = General::where('correlative', 'checkout_powerpay_merchant_id')->first();
        $secretKey = General::where('correlative', 'checkout_powerpay_secret_key')->first();
        $sandboxMode = General::where('correlative', 'checkout_powerpay_sandbox_mode')->first();
        $commission = General::where('correlative', 'checkout_powerpay_commission')->first();

        return [
            'enabled' => $enabled ? in_array(strtolower($enabled->description), ['true', '1', 'on', 'yes', 'si']) : false,
            'name' => $name ? $name->description : 'Powerpay (BBVA - Cuotas sin intereses)',
            'merchant_id' => $merchantId ? trim($merchantId->description) : '',
            'secret_key' => $secretKey ? trim($secretKey->description) : '',
            'sandbox_mode' => $sandboxMode ? in_array(strtolower($sandboxMode->description), ['true', '1', 'on', 'yes', 'si']) : true,
            'commission' => $commission ? (float) $commission->description : 0,
        ];
    }

    /**
     * URL base de la API según el ambiente
     */
    private function getApiUrl($sandboxMode)
    {
        return $sandboxMode
            ? 'https://mo-services-bbva-bnpl-pe-green.moprestamo.com/api/merchant-transactions'
            : 'https://api.powerpay.pe/api/merchant-transactions';
    }

    /**
     * Genera un número de orden único
     */
    private function generateOrderNumber()
    {
        return 'PP' . date('ymd') . strtoupper(substr(uniqid(), -6));
    }

    /**
     * Recalcula y valida el monto total del pedido en el servidor para evitar vulneraciones
     */
    private function calculateVerifiedOrderTotal(Request $request, $credentials)
    {
        $cart = $request->cart ?? [];
        if (empty($cart) || !is_array($cart)) {
            throw new \Exception('El carrito está vacío.');
        }

        $subtotal = 0;
        $validatedCart = [];

        foreach ($cart as $item) {
            $itemId = is_array($item) ? ($item['id'] ?? null) : ($item->id ?? null);
            $itemQty = is_array($item) ? ($item['quantity'] ?? 1) : ($item->quantity ?? 1);
            $itemType = is_array($item) ? ($item['type'] ?? 'item') : ($item->type ?? 'item');

            $itemQty = max(1, (int)$itemQty);

            if ($itemType === 'combo') {
                $combo = Combo::find($itemId);
                if (!$combo) {
                    throw new \Exception("Combo no encontrado o no disponible.");
                }
                $unitPrice = (float) ($combo->final_price ?? $combo->price ?? 0);
                $subtotal += $unitPrice * $itemQty;
                $validatedCart[] = [
                    'id' => $combo->id,
                    'type' => 'combo',
                    'name' => $combo->name,
                    'price' => $unitPrice,
                    'quantity' => $itemQty,
                    'image' => $combo->image ?? '',
                    'model' => $combo
                ];
            } else {
                $itemModel = Item::find($itemId);
                if (!$itemModel) {
                    throw new \Exception("Producto con ID {$itemId} no existe.");
                }

                if (!$itemModel->stock_unlimited && $itemModel->stock < $itemQty) {
                    throw new \Exception("El producto '{$itemModel->name}' no cuenta con stock suficiente (Stock disponible: {$itemModel->stock}).");
                }

                $unitPrice = (float) ($itemModel->final_price ?? $itemModel->price ?? 0);
                $subtotal += $unitPrice * $itemQty;
                $validatedCart[] = [
                    'id' => $itemModel->id,
                    'type' => 'item',
                    'name' => $itemModel->name,
                    'price' => $unitPrice,
                    'quantity' => $itemQty,
                    'image' => $itemModel->image ?? '',
                    'provider_id' => $itemModel->provider_id ?? null,
                    'provider_price' => $itemModel->provider_price ?? null,
                    'model' => $itemModel
                ];
            }
        }

        // 2. Descuento por cupón
        $couponDiscount = 0;
        $couponCode = null;
        if (!empty($request->coupon_code)) {
            $coupon = Coupon::where('code', $request->coupon_code)->first();
            if ($coupon && $coupon->isValid()) {
                $couponCode = $coupon->code;
                if ($coupon->type === 'percentage') {
                    $couponDiscount = ($subtotal * ($coupon->amount / 100));
                } else {
                    $couponDiscount = min($subtotal, (float)$coupon->amount);
                }
            }
        }

        // 3. Descuentos automáticos
        $automaticDiscountTotal = (float) ($request->promotion_discount ?? 0);

        // 4. Envío
        $shipping = (float) ($request->delivery ?? 0);

        // 5. Costos de importación
        $importationExtra = (float) ($request->seguro_importacion_total ?? 0) + (float) ($request->derecho_arancelario_total ?? 0);

        // 6. Base imponible y cálculo de IGV
        $igvRate = TaxHelper::getIgvRate();
        $igvType = TaxHelper::getIgvType();
        $discounts = $couponDiscount + $automaticDiscountTotal;
        $taxableBase = max(0, $subtotal - $discounts) + $shipping + $importationExtra;

        $igv = 0;
        if ($igvRate > 0) {
            if ($igvType === 'added') {
                $igv = round($taxableBase * ($igvRate / 100), 2);
            } else {
                $netBase = round($taxableBase / (1 + ($igvRate / 100)), 2);
                $igv = round($taxableBase - $netBase, 2);
            }
        }

        // Total sin comisión de pasarela
        $baseTotal = ($igvType === 'added') ? ($taxableBase + $igv) : $taxableBase;

        // 7. Comisión de Powerpay
        $commissionPct = $credentials['commission'];
        $commissionAmount = 0;
        if ($commissionPct > 0) {
            $commissionAmount = round($baseTotal * ($commissionPct / 100), 2);
        }

        $finalTotal = round($baseTotal + $commissionAmount, 2);

        return [
            'subtotal' => $subtotal,
            'coupon_code' => $couponCode,
            'coupon_discount' => $couponDiscount,
            'automatic_discount_total' => $automaticDiscountTotal,
            'shipping' => $shipping,
            'igv' => $igv,
            'commission_amount' => $commissionAmount,
            'final_total' => $finalTotal,
            'validated_cart' => $validatedCart
        ];
    }

    /**
     * Inicia una transacción en Powerpay y retorna la URL de redirección
     */
    public function createTransaction(Request $request)
    {
        try {
            $credentials = $this->getPowerpayCredentials();

            if (!$credentials['enabled']) {
                return response()->json([
                    'status' => false,
                    'message' => 'Powerpay está deshabilitado en este momento.'
                ], 400);
            }

            if (empty($credentials['merchant_id']) || empty($credentials['secret_key'])) {
                return response()->json([
                    'status' => false,
                    'message' => 'Credenciales de Powerpay (Merchant ID o Secret Key) no configuradas.'
                ], 400);
            }

            // Validar carrito y recalcular total
            $calculation = $this->calculateVerifiedOrderTotal($request, $credentials);
            $finalTotal = $calculation['final_total'];

            if ($finalTotal <= 0) {
                return response()->json([
                    'status' => false,
                    'message' => 'El monto de la transacción debe ser mayor a 0.'
                ], 400);
            }

            // Número de orden (alfanumérico, hasta 45 caracteres)
            $orderNumber = preg_replace('/[^A-Za-z0-9]/', '', $request->orderNumber ?? $this->generateOrderNumber());

            // URL de retorno (callback_url)
            $defaultCallback = url('/cart?gateway=powerpay');
            $callbackUrl = $request->callback_url ?? $defaultCallback;

            // Formatear conceptos de pago (nombres de productos separados por comas, hasta 300 caracteres)
            $productNames = array_map(function ($item) {
                return $item['name'];
            }, $calculation['validated_cart']);
            $paymentConcept = substr(implode(', ', $productNames), 0, 290);

            // Ubigeo y dirección
            $shippingPostalCode = preg_replace('/[^0-9]/', '', (string)($request->ubigeo ?? '150101'));
            if (empty($shippingPostalCode)) {
                $shippingPostalCode = '150101';
            }

            $shippingAddress = $request->delivery_type === 'store_pickup'
                ? 'InStore'
                : ($request->address ?? 'Dirección no provista');

            // Teléfono numérico
            $phone = preg_replace('/[^0-9]/', '', (string)($request->phone ?? '999999999'));
            if (strlen($phone) > 9) {
                $phone = substr($phone, -9);
            }

            // DNI
            $documentNumber = preg_replace('/[^0-9A-Za-z]/', '', (string)($request->document ?? $request->dni ?? '00000000'));

            // Construir payload según la documentación oficial de Powerpay
            $body = [
                'external_id' => $orderNumber,
                'callback_url' => $callbackUrl,
                'amount' => number_format($finalTotal, 2, '.', ''),
                'values' => [
                    'merchant_id' => $credentials['merchant_id'],
                    'currency' => 'PEN',
                    'document_number' => $documentNumber,
                    'document_type' => 'DNI',
                    'first_name' => $request->name ?? 'Cliente',
                    'last_name' => $request->lastname ?? 'Web',
                    'email' => $request->email ?? 'cliente@tienda.com',
                    'country_code' => '+51',
                    'phone_number' => $phone,
                    'payment_concept' => $paymentConcept,
                    'shipping_postal_code' => (int) $shippingPostalCode,
                    'shipping_address' => substr($shippingAddress, 0, 195),
                    'channel' => 'web'
                ]
            ];

            // Submerchant opcional si existe
            if (!empty($request->submerchant_id)) {
                $body['values']['submerchant_id'] = (string) $request->submerchant_id;
            }

            $apiUrl = $this->getApiUrl($credentials['sandbox_mode']);

            // Header Authorization: Codificación base64 de la clave secreta
            $authHeader = base64_encode($credentials['secret_key']);

            Log::info('Powerpay - Creando transacción', [
                'apiUrl' => $apiUrl,
                'external_id' => $orderNumber,
                'amount' => $body['amount'],
                'merchant_id' => $credentials['merchant_id']
            ]);

            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Authorization' => $authHeader
            ])->timeout(30)->post($apiUrl, $body);

            if (!$response->successful()) {
                Log::error('Powerpay - Error al invocar API', [
                    'status' => $response->status(),
                    'body' => $response->body()
                ]);
                $errJson = $response->json();
                $errMsg = $errJson['message'] ?? ($errJson['errors'][0]['message'] ?? 'Error al comunicarse con Powerpay.');
                return response()->json([
                    'status' => false,
                    'message' => "Powerpay: {$errMsg}"
                ], 400);
            }

            $resData = $response->json();

            // ID de transacción de Powerpay y URL de redirección
            $powerpayId = $resData['id'] ?? ($resData['Id'] ?? null);
            $redirectionUrl = $resData['redirection_url'] ?? ($resData['Redirection_url'] ?? null);

            if (!$redirectionUrl) {
                Log::error('Powerpay - Respuesta sin redirection_url', ['response' => $resData]);
                return response()->json([
                    'status' => false,
                    'message' => 'No se recibió la URL de redirección de Powerpay.'
                ], 400);
            }

            // Crear o preparar la venta en la BD como "pendiente de pago"
            $saleStatusPendiente = SaleStatus::getByName('Pendiente de Pago')
                ?? (SaleStatus::getByName('Pendiente') ?? SaleStatus::first());

            $saleData = [
                'code' => $orderNumber,
                'user_id' => Auth::check() ? Auth::id() : ($request->user_id ?? null),
                'referrer_id' => \App\Models\User::where('uuid', Cookie::get('referral_code'))->value('id'),
                'name' => $request->name,
                'lastname' => $request->lastname,
                'fullname' => trim(($request->name ?? '') . ' ' . ($request->lastname ?? '')),
                'email' => $request->email,
                'phone' => $phone,
                'country' => 'Perú',
                'department' => $request->department,
                'province' => $request->province,
                'district' => $request->district,
                'ubigeo' => $request->ubigeo,
                'address' => $request->address,
                'number' => $request->number,
                'reference' => $request->reference,
                'comment' => "Pago iniciado vía Powerpay BNPL (ID: {$powerpayId})",
                'amount' => $finalTotal,
                'total_amount' => $finalTotal,
                'delivery' => $calculation['shipping'],
                'delivery_type' => $request->delivery_type ?? 'delivery',
                'status_id' => $saleStatusPendiente ? $saleStatusPendiente->id : null,
                'payment_status' => 'pendiente',
                'payment_method' => 'powerpay',
                'culqi_charge_id' => $powerpayId,
                'coupon_id' => $request->coupon_id ?? null,
                'coupon_code' => $calculation['coupon_code'],
                'coupon_discount' => $calculation['coupon_discount'],
                'applied_promotions' => $request->applied_promotions ? (is_array($request->applied_promotions) ? json_encode($request->applied_promotions) : $request->applied_promotions) : null,
                'promotion_discount' => $calculation['automatic_discount_total'] ?? ($request->promotion_discount ?? 0),
                'igv_amount' => $calculation['igv'] ?? 0,
                'seguro_importacion_total' => $request->seguro_importacion_total ?? 0,
                'derecho_arancelario_total' => $request->derecho_arancelario_total ?? 0,
                'flete_total' => $request->flete_total ?? 0,
                'documentType' => $request->documentType ?? 'DNI',
                'document' => $documentNumber,
                'invoice_type' => $request->invoice_type ?? ($request->documentType === 'RUC' ? 'factura' : 'boleta'),
                'business_name' => $request->business_name,
                'fiscal_address' => $request->fiscal_address,
            ];

            $sale = Sale::updateOrCreate(['code' => $orderNumber], $saleData);

            // Guardar detalles de la orden
            SaleDetail::where('sale_id', $sale->id)->delete();
            foreach ($calculation['validated_cart'] as $itemData) {
                if ($itemData['type'] === 'combo') {
                    $combo = $itemData['model'];
                    SaleDetail::create([
                        'sale_id' => $sale->id,
                        'item_id' => null,
                        'combo_id' => $combo->id,
                        'type' => 'combo',
                        'name' => $combo->name,
                        'price' => $itemData['price'],
                        'quantity' => $itemData['quantity'],
                        'image' => $itemData['image'],
                    ]);
                } else {
                    $itemModel = $itemData['model'];
                    SaleDetail::create([
                        'sale_id' => $sale->id,
                        'item_id' => $itemModel->id,
                        'combo_id' => null,
                        'type' => 'item',
                        'name' => $itemModel->name,
                        'price' => $itemData['price'],
                        'quantity' => $itemData['quantity'],
                        'image' => $itemData['image'],
                        'provider_id' => $itemData['provider_id'] ?? null,
                        'provider_price' => $itemData['provider_price'] ?? null,
                    ]);
                }
            }

            return response()->json([
                'status' => true,
                'redirection_url' => $redirectionUrl,
                'transaction_id' => $powerpayId,
                'orderNumber' => $orderNumber,
                'sale_id' => $sale->id,
                'amount' => $finalTotal
            ]);

        } catch (\Exception $e) {
            Log::error('Powerpay - Excepción en createTransaction', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Webhook oficial de notificación de cambio de estado
     */
    public function webhook(Request $request)
    {
        try {
            $payload = $request->all();
            Log::info('Powerpay - Webhook recibido', ['payload' => $payload]);

            // Formato de entrada:
            // { "id": "uuid", "status": "Processed", "amount": "...", "created_at": "...", "signature": "..." }
            // O a veces viene anidado en { "data": { ... } }
            $data = isset($payload['data']) ? $payload['data'] : $payload;

            $transactionId = $data['id'] ?? null;
            $status = $data['status'] ?? null;
            $createdAt = $data['created_at'] ?? null;
            $receivedSignature = $data['signature'] ?? null;

            if (!$transactionId || !$status) {
                Log::warning('Powerpay Webhook - Parámetros incompletos', ['data' => $data]);
                return response()->json(['message' => 'Parámetros incompletos'], 400);
            }

            $credentials = $this->getPowerpayCredentials();
            $secretKey = $credentials['secret_key'];

            // Validación criptográfica de la firma:
            // Formato: secret_key~id~created_at (codificado con SHA256)
            if ($receivedSignature && $createdAt && !empty($secretKey)) {
                $stringToSign = "{$secretKey}~{$transactionId}~{$createdAt}";
                $calculatedSignature = hash('sha256', $stringToSign);

                if (!hash_equals($calculatedSignature, $receivedSignature)) {
                    Log::critical('Powerpay Webhook - Firma de seguridad inválida', [
                        'received' => $receivedSignature,
                        'calculated' => $calculatedSignature,
                        'stringToSign' => $stringToSign
                    ]);
                    return response()->json(['message' => 'Firma inválida'], 403);
                }
            }

            // Buscar la venta en la base de datos por culqi_charge_id (UUID de Powerpay), external_id (código de orden) o en comentario
            $externalId = $data['external_id'] ?? null;
            $sale = Sale::where('culqi_charge_id', $transactionId)->first();
            if (!$sale && $externalId) {
                $sale = Sale::where('code', $externalId)->first();
            }
            if (!$sale) {
                $sale = Sale::where('comment', 'LIKE', "%{$transactionId}%")->first();
            }

            if (!$sale) {
                Log::warning('Powerpay Webhook - Venta no encontrada para la transacción', ['transactionId' => $transactionId]);
                // Responder 200 para que Powerpay no reintente en bucle si fue una prueba
                return response()->json(['status' => 'OK', 'message' => 'Venta no encontrada'], 200);
            }

            // Procesar según el estado recibido de Powerpay
            if ($status === 'Processed') {
                if ($sale->payment_status !== 'pagado') {
                    $saleStatusPagado = SaleStatus::getByName('Pagado') ?? SaleStatus::first();

                    $sale->payment_status = 'pagado';
                    if ($saleStatusPagado) {
                        $sale->status_id = $saleStatusPagado->id;
                    }
                    $sale->save();

                    // Descontar stock
                    $details = SaleDetail::where('sale_id', $sale->id)->get();
                    foreach ($details as $detail) {
                        if ($detail->type === 'combo') {
                            $combo = Combo::find($detail->combo_id);
                            if ($combo && $combo->items) {
                                foreach ($combo->items as $comboItem) {
                                    if (!$comboItem->stock_unlimited) {
                                        $qtyToDeduct = ($comboItem->pivot->quantity ?? 1) * $detail->quantity;
                                        Item::where('id', $comboItem->id)->decrement('stock', $qtyToDeduct);
                                    }
                                }
                            }
                        } else {
                            $item = Item::find($detail->item_id);
                            if ($item && !$item->stock_unlimited) {
                                Item::where('id', $item->id)->decrement('stock', $detail->quantity);
                            }
                        }
                    }

                    // Registrar ganancias de proveedores si aplica
                    if (class_exists(CommissionHelper::class)) {
                        CommissionHelper::recordProviderEarnings($sale);
                    }

                    // Incrementar cupón si aplica
                    if ($sale->coupon_code) {
                        $coupon = Coupon::where('code', $sale->coupon_code)->first();
                        if ($coupon) {
                            $coupon->incrementUsage();
                        }
                    }

                    // Notificación por correo
                    try {
                        if (class_exists(NotificationHelper::class) && class_exists(PurchaseSummaryNotification::class)) {
                            NotificationHelper::sendToClientAndAdmin($sale, new PurchaseSummaryNotification($sale, $details));
                        }
                    } catch (\Exception $notifEx) {
                        Log::warning('Powerpay Webhook - Error enviando correo', ['error' => $notifEx->getMessage()]);
                    }

                    Log::info('Powerpay Webhook - Pago confirmado exitosamente', ['orderNumber' => $sale->code]);
                }
            } elseif (in_array($status, ['Canceled', 'Expired'])) {
                if ($sale->payment_status === 'pendiente') {
                    $statusName = $status === 'Canceled' ? 'Cancelado' : 'Expirado';
                    $saleStatusCancelado = SaleStatus::getByName($statusName) ?? SaleStatus::getByName('Cancelado');
                    $sale->payment_status = strtolower($statusName);
                    if ($saleStatusCancelado) {
                        $sale->status_id = $saleStatusCancelado->id;
                    }
                    $sale->save();
                    Log::info("Powerpay Webhook - Transacción {$status}", ['orderNumber' => $sale->code]);
                }
            }

            // Powerpay espera HTTP 200
            return response()->json(['status' => 'OK'], 200);

        } catch (\Exception $e) {
            Log::error('Powerpay Webhook - Excepción', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json(['message' => 'Error interno'], 500);
        }
    }

    /**
     * Consulta el estado de una orden Powerpay por código de orden o ID de transacción
     */
    public function checkStatus($code)
    {
        try {
            $sale = Sale::with(['details', 'status'])
                ->where('code', $code)
                ->orWhere('culqi_charge_id', $code)
                ->first();

            if (!$sale) {
                return response()->json([
                    'status' => false,
                    'message' => 'Pedido no encontrado.'
                ], 404);
            }

            return response()->json([
                'status' => true,
                'sale' => $sale,
                'payment_status' => $sale->payment_status
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }
}
