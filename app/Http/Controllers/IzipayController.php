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
use App\Helpers\CommissionHelper;
use App\Helpers\NotificationHelper;
use App\Helpers\PriceHelper;
use App\Notifications\PurchaseSummaryNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cookie;

class IzipayController extends Controller
{
    /**
     * Obtiene las credenciales de Izipay Web Core configuradas en Generals
     */
    public function getIzipayCredentials(): array
    {
        $enabled = General::where('correlative', 'checkout_izipay')->first();
        $name = General::where('correlative', 'checkout_izipay_name')->first();
        $clientId = General::where('correlative', 'checkout_izipay_client_id')->first();
        $publicKey = General::where('correlative', 'checkout_izipay_public_key')->first();
        $sha256Key = General::where('correlative', 'checkout_izipay_sha256_key')->first();
        $hashKey = General::where('correlative', 'checkout_izipay_hash_key')->first();
        $rsaKey = General::where('correlative', 'checkout_izipay_rsa_key')->first();
        $sandboxMode = General::where('correlative', 'checkout_izipay_sandbox_mode')->first();
        $supportsUsd = General::where('correlative', 'checkout_izipay_supports_usd')->first();
        $commission = General::where('correlative', 'checkout_izipay_commission')->first();

        $resolvedHashKey = $hashKey ? trim((string) $hashKey->description) : ($sha256Key ? trim((string) $sha256Key->description) : '');
        $resolvedRsaKey = $rsaKey ? trim((string) $rsaKey->description) : '';

        return [
            'enabled' => $enabled ? in_array(strtolower(trim((string) $enabled->description)), ['true', '1', 'on', 'yes', 'si']) : false,
            'name' => $name ? $name->description : 'Izipay - Tarjetas y Billeteras',
            'client_id' => $clientId ? trim((string) $clientId->description) : '',
            'public_key' => $publicKey ? trim((string) $publicKey->description) : '',
            'sha256_key' => $resolvedHashKey,
            'hash_key' => $resolvedHashKey,
            'rsa_key' => $resolvedRsaKey,
            'sandbox_mode' => $sandboxMode ? in_array(strtolower(trim((string) $sandboxMode->description)), ['true', '1', 'on', 'yes', 'si']) : true,
            'supports_usd' => ($supportsUsd && trim((string) $supportsUsd->description) !== '')
                ? in_array(strtolower(trim((string) $supportsUsd->description)), ['true', '1', 'on', 'yes', 'si'])
                : true,
            'commission' => $commission ? (float) $commission->description : 0,
        ];
    }

    /**
     * Resuelve la clave API (publicKey de 32 caracteres) usada por Izipay Web Core
     */
    private function resolveApiKey(array $credentials): string
    {
        if (strlen($credentials['public_key']) === 32) {
            return $credentials['public_key'];
        }
        if (strlen($credentials['sha256_key']) === 32) {
            return $credentials['sha256_key'];
        }
        return !empty($credentials['public_key']) ? $credentials['public_key'] : $credentials['sha256_key'];
    }

    /**
     * Genera un número de orden único numérico de 10 dígitos compatible con Izipay Web Core
     */
    private function generateOrderNumber(): string
    {
        $microParts = explode(' ', microtime());
        return (string) $microParts[1];
    }

    /**
     * Valida la firma criptográfica HMAC-SHA256 sobre payloadHttp según la documentación oficial
     * https://developers.izipay.pe/web-core/notifications/
     */
    private function verifyPayloadSignature(?string $payloadHttp, ?string $signature, string $hashKey): bool
    {
        if (empty($payloadHttp) || empty($signature) || empty($hashKey)) {
            return false;
        }

        $cleanSignature = trim($signature);

        // Formato estándar de Izipay Web Core: HMAC-SHA256 en binario codificado en Base64
        $computedBase64 = base64_encode(hash_hmac('sha256', $payloadHttp, $hashKey, true));
        if (hash_equals($computedBase64, $cleanSignature)) {
            return true;
        }

        // Soporte alternativo en hexadecimal si fuese enviado en hex
        $computedHex = hash_hmac('sha256', $payloadHttp, $hashKey, false);
        return hash_equals($computedHex, $cleanSignature);
    }

    /**
     * Recalcula y valida el monto total del pedido en el servidor para evitar vulneraciones (Price Tampering Prevention)
     */
    private function calculateVerifiedOrderTotal(Request $request, array $credentials): array
    {
        $cart = $request->cart ?? [];
        if (empty($cart) || !is_array($cart)) {
            throw new \Exception('El carrito está vacío.');
        }

        $currency = strtoupper(trim((string) ($request->currency ?? 'PEN')));
        if ($currency === 'USD' && !$credentials['supports_usd']) {
            $currency = 'PEN';
        }

        $subtotal = 0;
        $validatedCart = [];

        foreach ($cart as $item) {
            $itemId = is_array($item) ? ($item['id'] ?? null) : ($item->id ?? null);
            $itemQty = is_array($item) ? ($item['quantity'] ?? 1) : ($item->quantity ?? 1);
            $itemType = is_array($item) ? ($item['type'] ?? 'item') : ($item->type ?? 'item');

            $itemQty = max(1, (int) $itemQty);

            if ($itemType === 'combo') {
                $combo = Combo::find($itemId);
                if (!$combo) {
                    throw new \Exception("Combo no encontrado o no disponible.");
                }
                $comboPricePen = (float) ($combo->final_price ?? $combo->price ?? 0);
                $unitPrice = ($currency === 'USD') ? PriceHelper::convertPenToCurrency($comboPricePen, 'USD') : $comboPricePen;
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
                    throw new \Exception("Producto no encontrado o no disponible.");
                }

                // Validar stock disponible
                if (!$itemModel->stock_unlimited && $itemModel->stock < $itemQty) {
                    throw new \Exception("Stock insuficiente para: {$itemModel->name}");
                }

                // Resolver precio según jerarquía multimoneda (Prioridad 1: campos USD, Prioridad 2: TC)
                $resolvedPrices = PriceHelper::resolveItemPrices($itemModel, $currency);
                $unitPrice = $resolvedPrices['final_price'];

                $subtotal += $unitPrice * $itemQty;
                $validatedCart[] = [
                    'id' => $itemModel->id,
                    'type' => 'item',
                    'name' => $itemModel->name,
                    'price' => $unitPrice,
                    'quantity' => $itemQty,
                    'image' => $itemModel->image ?? '',
                    'provider_id' => $itemModel->provider_id,
                    'provider_price' => $itemModel->provider_price,
                    'model' => $itemModel
                ];
            }
        }

        // Validar cupón si fue provisto
        $couponDiscount = 0;
        $couponCode = $request->coupon_code ?? $request->couponCode ?? null;
        if ($couponCode) {
            $coupon = Coupon::where('code', $couponCode)->first();
            if ($coupon && $coupon->isValid()) {
                $couponDiscount = $coupon->calculateDiscount($subtotal, $currency);
                $couponDiscount = min($subtotal, $couponDiscount);
            }
        }

        // Costos adicionales e impuestos
        $shipping = (float) ($request->delivery ?? 0);
        $totalAfterDiscounts = max(0, $subtotal - $couponDiscount);

        // IGV
        $rawIgv = General::where('correlative', 'igv_checkout')->value('description');
        $igvRate = ($rawIgv !== null && $rawIgv !== '') ? (float) $rawIgv : 18;
        $igvType = General::where('correlative', 'igv_type')->value('description') ?? 'included';

        $igvAmount = 0;
        if ($igvRate > 0) {
            if ($igvType === 'added') {
                $igvAmount = $totalAfterDiscounts * ($igvRate / 100);
            } else {
                $igvAmount = $totalAfterDiscounts - ($totalAfterDiscounts / (1 + ($igvRate / 100)));
            }
        }

        $baseTotal = ($igvType === 'added')
            ? ($totalAfterDiscounts + $igvAmount + $shipping)
            : ($totalAfterDiscounts + $shipping);

        // Comisión de Izipay si aplica
        $commissionPct = (float) ($credentials['commission'] ?? 0);
        $commissionAmount = 0;
        if ($commissionPct > 0) {
            $commissionAmount = $baseTotal * ($commissionPct / 100);
        }

        $finalTotal = round($baseTotal + $commissionAmount, 2);

        return [
            'currency' => $currency,
            'subtotal' => round($subtotal, 2),
            'coupon_discount' => round($couponDiscount, 2),
            'coupon_code' => $couponCode,
            'shipping' => round($shipping, 2),
            'igv' => round($igvAmount, 2),
            'commission' => round($commissionAmount, 2),
            'final_total' => $finalTotal,
            'validated_cart' => $validatedCart
        ];
    }

    /**
     * Pre-registra o actualiza la orden en estado 'pendiente' antes de abrir el Pop-up.
     * Esto garantiza que si el cliente cierra el navegador tras pagar, el Webhook IPN de Izipay
     * encuentre la orden con todos sus productos y datos de envío en la BD y la marque como pagada.
     */
    private function createOrUpdatePendingSale(Request $request, string $orderNumber, array $calculation, string $currency): Sale
    {
        $saleStatusPendiente = SaleStatus::getByName('Pendiente') ?? SaleStatus::first();
        $finalTotal = $calculation['final_total'];

        $saleData = [
            'code' => $orderNumber,
            'user_id' => Auth::check() ? Auth::id() : ($request->user_id ?? null),
            'referrer_id' => User::where('uuid', Cookie::get('referral_code'))->value('id'),
            'name' => $request->name,
            'lastname' => $request->lastname,
            'fullname' => trim(($request->name ?? '') . ' ' . ($request->lastname ?? '')),
            'email' => $request->email,
            'phone' => $request->phone,
            'country' => $request->country ?? 'Perú',
            'department' => $request->department,
            'province' => $request->province,
            'district' => $request->district,
            'ubigeo' => $request->ubigeo,
            'address' => $request->address,
            'number' => $request->number,
            'reference' => $request->reference,
            'comment' => $request->comment ?? 'Orden iniciada vía Izipay Web Core',
            'amount' => $finalTotal,
            'total_amount' => $finalTotal,
            'delivery' => $calculation['shipping'],
            'delivery_type' => $request->delivery_type ?? 'delivery',
            'status_id' => $saleStatusPendiente ? $saleStatusPendiente->id : null,
            'payment_status' => 'pendiente',
            'payment_method' => 'izipay',
            'currency' => $currency,
            'exchange_rate' => PriceHelper::getExchangeRate(),
            'coupon_id' => $request->coupon_id ?? null,
            'coupon_code' => $calculation['coupon_code'],
            'coupon_discount' => $calculation['coupon_discount'],
            'applied_promotions' => $request->applied_promotions
                ? (is_array($request->applied_promotions) ? json_encode($request->applied_promotions) : $request->applied_promotions)
                : null,
            'promotion_discount' => $calculation['automatic_discount_total'] ?? ($request->promotion_discount ?? 0),
            'igv_amount' => $calculation['igv'] ?? 0,
            'seguro_importacion_total' => $request->seguro_importacion_total ?? 0,
            'derecho_arancelario_total' => $request->derecho_arancelario_total ?? 0,
            'flete_total' => $request->flete_total ?? 0,
            'documentType' => $request->documentType,
            'document' => $request->document,
            'invoice_type' => $request->invoice_type ?? ($request->documentType === 'RUC' ? 'factura' : 'boleta'),
            'business_name' => $request->business_name,
            'fiscal_address' => $request->fiscal_address,
        ];

        $existingSale = Sale::where('code', $orderNumber)->first();
        if ($existingSale) {
            if ($existingSale->payment_status === 'pagado') {
                return $existingSale;
            }
            $existingSale->update($saleData);
            $sale = $existingSale;
            SaleDetail::where('sale_id', $sale->id)->delete();
        } else {
            $sale = Sale::create($saleData);
        }

        // Registrar el detalle de productos asociados a la orden (sin descontar stock aún)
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

        return $sale;
    }

    /**
     * Marca una orden como PAGADA de forma atómica e idempotente (evita condiciones de carrera entre confirmPayment y Webhook IPN).
     * Descuenta stock, incrementa uso de cupón y registra comisiones dentro de una transacción con lockForUpdate,
     * y despacha los correos de confirmación en segundo plano (afterResponse) para responder HTTP 200 de inmediato.
     */
    private function markSaleAsPaid(Sale $sale, string $source = 'Pop-up'): Sale
    {
        $shouldSendNotifications = false;

        $updatedSale = DB::transaction(function () use ($sale, $source, &$shouldSendNotifications) {
            $lockedSale = Sale::where('id', $sale->id)->lockForUpdate()->first();
            if (!$lockedSale) {
                return $sale;
            }

            if ($lockedSale->payment_status === 'pagado') {
                return $lockedSale;
            }

            $saleStatusPagado = SaleStatus::getByName('Pagado') ?? SaleStatus::first();
            $lockedSale->payment_status = 'pagado';
            if ($saleStatusPagado) {
                $lockedSale->status_id = $saleStatusPagado->id;
            }
            $lockedSale->comment = "Pago procesado exitosamente vía Izipay ({$source})";
            $lockedSale->save();

            // Descontar stock en base a los detalles registrados de la orden
            $details = SaleDetail::where('sale_id', $lockedSale->id)->get();
            foreach ($details as $detail) {
                $qty = max(1, (int) $detail->quantity);
                if ($detail->type === 'combo' && $detail->combo_id) {
                    $combo = Combo::with('items')->find($detail->combo_id);
                    if ($combo && $combo->items) {
                        foreach ($combo->items as $comboItem) {
                            if (!$comboItem->stock_unlimited) {
                                $qtyToDeduct = ($comboItem->pivot->quantity ?? 1) * $qty;
                                Item::where('id', $comboItem->id)->decrement('stock', $qtyToDeduct);
                            }
                        }
                    }
                } elseif ($detail->item_id) {
                    $itemModel = Item::find($detail->item_id);
                    if ($itemModel && !$itemModel->stock_unlimited) {
                        Item::where('id', $itemModel->id)->decrement('stock', $qty);
                    }
                }
            }

            // Registrar ganancias de proveedores
            if (class_exists(CommissionHelper::class)) {
                CommissionHelper::recordProviderEarnings($lockedSale);
            }

            // Incrementar uso del cupón si aplica
            if (!empty($lockedSale->coupon_code)) {
                $coupon = Coupon::where('code', $lockedSale->coupon_code)->first();
                if ($coupon) {
                    $coupon->incrementUsage();
                }
            }

            $shouldSendNotifications = true;

            return $lockedSale;
        });

        // Enviar correos de confirmación después de enviar la respuesta HTTP 200 (no bloquea al webhook ni al checkout)
        if ($shouldSendNotifications && class_exists(NotificationHelper::class) && class_exists(PurchaseSummaryNotification::class)) {
            $saleId = $updatedSale->id;
            dispatch(function () use ($saleId) {
                try {
                    $freshSale = Sale::find($saleId);
                    if (!$freshSale) {
                        return;
                    }
                    $freshDetails = SaleDetail::where('sale_id', $freshSale->id)->get();
                    NotificationHelper::sendToClientAndAdmin(
                        $freshSale,
                        new PurchaseSummaryNotification($freshSale, $freshDetails)
                    );
                } catch (\Exception $notifEx) {
                    Log::warning('Izipay - Error enviando correo de confirmación (afterResponse)', [
                        'sale_id' => $saleId,
                        'error' => $notifEx->getMessage(),
                    ]);
                }
            })->afterResponse();
        }

        return $updatedSale;
    }

    /**
     * Endpoint: POST /api/izipay/checkout-token
     * Genera el token de sesión comunicándose de servidor a servidor con Izipay Web Core
     * y pre-registra la orden en estado 'pendiente' para soporte completo de Webhook IPN.
     */
    public function createPaymentToken(Request $request)
    {
        try {
            $credentials = $this->getIzipayCredentials();

            if (!$credentials['enabled']) {
                return response()->json([
                    'status' => false,
                    'message' => 'Izipay está deshabilitado en este momento.'
                ], 400);
            }

            if (empty($credentials['client_id'])) {
                return response()->json([
                    'status' => false,
                    'message' => 'Código de comercio de Izipay no configurado en el panel administrativo.'
                ], 400);
            }

            // Recalcular montos en el backend para evitar manipulación de costos
            $calculation = $this->calculateVerifiedOrderTotal($request, $credentials);
            $finalTotal = $calculation['final_total'];
            $currency = $calculation['currency'];

            $microParts = explode(' ', microtime());
            $millis = sprintf("%d%03d", $microParts[1], (int) ($microParts[0] * 1000));
            $dateTimeTransaction = sprintf("%s%03d", $millis, 0); // 16 dígitos numéricos
            $transactionId = $dateTimeTransaction; // 16 dígitos numéricos
            $orderNumber = (string) $microParts[1]; // 10 dígitos numéricos
            $formattedAmount = number_format($finalTotal, 2, '.', '');

            $pwApiKey = $this->resolveApiKey($credentials);
            $pwUrl = $credentials['sandbox_mode']
                ? 'https://sandbox-api-pw.izipay.pe/security/v1/Token/Generate'
                : 'https://api-pw.izipay.pe/security/v1/Token/Generate';

            $pwPayload = [
                'requestSource' => 'ECOMMERCE',
                'merchantCode' => $credentials['client_id'],
                'orderNumber' => $orderNumber,
                'publicKey' => $pwApiKey,
                'amount' => $formattedAmount
            ];

            Log::info('Izipay Web Core - Solicitando Token de Sesión', [
                'url' => $pwUrl,
                'merchantCode' => $credentials['client_id'],
                'orderNumber' => $orderNumber,
                'amount' => $formattedAmount,
                'currency' => $currency,
                'transactionId' => $transactionId
            ]);

            $pwResponse = Http::withHeaders([
                'Content-Type' => 'application/json',
                'transactionId' => $transactionId
            ])->timeout(30)->post($pwUrl, $pwPayload);

            if (!$pwResponse->successful()) {
                Log::error('Izipay Web Core - Error HTTP al contactar API Token/Generate', [
                    'status' => $pwResponse->status(),
                    'body' => $pwResponse->body()
                ]);
                $errJson = $pwResponse->json();
                $errMsg = $errJson['message'] ?? 'Error de comunicación con la pasarela Izipay.';
                return response()->json([
                    'status' => false,
                    'message' => $errMsg
                ], 400);
            }

            $resData = $pwResponse->json();
            $token = $resData['response']['token'] ?? null;
            $code = $resData['code'] ?? null;

            if ($code !== '00' || !$token) {
                $errMsg = $resData['message'] ?? 'Error desconocido al generar sesión en Izipay.';
                Log::warning('Izipay Web Core - Respuesta no exitosa en Token/Generate', ['data' => $resData]);
                return response()->json([
                    'status' => false,
                    'message' => "Izipay respondió: {$errMsg}"
                ], 400);
            }

            // Pre-registrar la orden en estado 'pendiente' para que el Webhook IPN pueda procesarla incluso si el navegador se cierra
            $this->createOrUpdatePendingSale($request, $orderNumber, $calculation, $currency);

            // Generar firma HMAC-SHA256 para cardSelector si se cuenta con hash_key
            $hashKeyToUse = !empty($credentials['hash_key']) ? $credentials['hash_key'] : $credentials['sha256_key'];
            $signature = '';
            $buyerId = 'MB' . $orderNumber;
            if (!empty($hashKeyToUse)) {
                $docType = strtoupper(trim((string) ($request->documentType ?? $request->document_type ?? 'DNI')));
                $docNum = trim((string) ($request->document ?? $request->dni ?? $request->document_number ?? '12345678'));
                if ($docType === 'DNI') {
                    $cleanDoc = preg_replace('/\D/', '', $docNum);
                    $docNum = strlen($cleanDoc) === 8 ? $cleanDoc : substr(str_pad($cleanDoc, 8, '0'), 0, 8);
                }
                $message = "{$dateTimeTransaction}{$transactionId}{$formattedAmount}{$currency}{$buyerId}{$docType}{$docNum}";
                $signature = base64_encode(hash_hmac('sha256', $message, $hashKeyToUse, true));
            }

            return response()->json([
                'status' => true,
                'token' => $token,
                'merchantCode' => $credentials['client_id'],
                'publicKey' => $credentials['public_key'],
                'keyRSA' => !empty($credentials['rsa_key']) ? $credentials['rsa_key'] : 'RSA',
                'urlIPN' => url('/api/izipay/webhook'),
                'transactionId' => $transactionId,
                'orderNumber' => $orderNumber,
                'dateTimeTransaction' => $dateTimeTransaction,
                'merchantBuyerId' => $buyerId,
                'signature' => $signature,
                'amount' => $formattedAmount,
                'currency' => $currency,
                'sandboxMode' => $credentials['sandbox_mode'],
                'calculation' => $calculation
            ]);
        } catch (\Exception $e) {
            Log::error('Izipay Web Core - Excepción en createPaymentToken', [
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
     * Consulta activa del estado de una transacción en los servidores de Izipay (Search Transaction API)
     * https://developers.izipay.pe/api/#/operations/search_transaction
     */
    public function searchTransaction(string $orderNumber, ?string $transactionId = null, ?array $credentials = null): array
    {
        $credentials = $credentials ?? $this->getIzipayCredentials();
        $baseUrl = $credentials['sandbox_mode']
            ? 'https://sandbox-api-pw.izipay.pe'
            : 'https://api-pw.izipay.pe';

        $txId = $transactionId ?: sprintf("%d000000", time());
        $pwApiKey = $this->resolveApiKey($credentials);

        // 1. Generar token de autorización para la consulta
        $tokenResponse = Http::withHeaders([
            'Content-Type' => 'application/json',
            'transactionId' => $txId,
        ])->timeout(20)->post("{$baseUrl}/security/v1/Token/Generate", [
            'requestSource' => 'ECOMMERCE',
            'merchantCode' => $credentials['client_id'],
            'orderNumber' => $orderNumber,
            'publicKey' => $pwApiKey,
            'amount' => '0.00',
        ]);

        if (!$tokenResponse->successful()) {
            return [
                'status' => false,
                'message' => 'No se pudo obtener token para consultar la transacción en Izipay.',
                'http_status' => $tokenResponse->status(),
            ];
        }

        $tokenData = $tokenResponse->json();
        $token = $tokenData['response']['token'] ?? null;
        if (!$token) {
            return [
                'status' => false,
                'message' => $tokenData['message'] ?? 'Token vacío al consultar transacción en Izipay.',
            ];
        }

        // 2. Consultar Search Transaction en Izipay Web Core
        $searchPayload = [
            'merchantCode' => $credentials['client_id'],
            'numberOrder' => $orderNumber,
            'orderNumber' => $orderNumber,
            'language' => 'ESP',
        ];

        $searchUrl = "{$baseUrl}/orderinfo/v1/Transaction/Search";
        $searchResponse = Http::withHeaders([
            'Authorization' => "Bearer {$token}",
            'Content-Type' => 'application/json',
            'transactionId' => $txId,
        ])->timeout(25)->post($searchUrl, $searchPayload);

        $searchJson = $searchResponse->json() ?? [];
        $code = $searchJson['code'] ?? null;

        Log::info('Izipay Web Core - Resultado Search Transaction', [
            'url' => $searchUrl,
            'http_status' => $searchResponse->status(),
            'orderNumber' => $orderNumber,
            'transactionId' => $txId,
            'code' => $code,
            'response' => $searchJson,
        ]);

        $orderInfo = $searchJson['response']['order'][0] ?? (is_array($searchJson['response']['order'] ?? null) ? $searchJson['response']['order'] : []);
        $orderState = strtolower(trim((string) ($orderInfo['stateMessage'] ?? $orderInfo['orderStatus'] ?? '')));
        $isApproved = ($code === '00') && (
            $orderState === '' || in_array($orderState, ['autorizado', 'aprobado', 'paid', 'authorised', 'authorized'])
        );

        return [
            'status' => $searchResponse->successful(),
            'approved' => $isApproved,
            'code' => $code,
            'data' => $searchJson,
        ];
    }

    /**
     * Endpoint REST para consultar y sincronizar una orden con Izipay Search Transaction:
     * POST /api/izipay/search-transaction
     */
    public function searchTransactionEndpoint(Request $request)
    {
        try {
            $orderNumber = trim((string) ($request->orderNumber ?? $request->code ?? ''));
            $transactionId = $request->transactionId ? trim((string) $request->transactionId) : null;

            if (empty($orderNumber)) {
                return response()->json([
                    'status' => false,
                    'message' => 'El número de orden (orderNumber) es obligatorio.'
                ], 400);
            }

            $result = $this->searchTransaction($orderNumber, $transactionId);

            // Si la transacción figura aprobada en Izipay y la orden existe en BD, asegurar que esté marcada como pagada
            if (!empty($result['approved'])) {
                $sale = Sale::where('code', $orderNumber)->first();
                if ($sale && $sale->payment_status !== 'pagado') {
                    $sale = $this->markSaleAsPaid($sale, 'Search Transaction');
                }
                $result['sale'] = $sale;
            }

            return response()->json($result);
        } catch (\Exception $e) {
            Log::error('Izipay Web Core - Error en searchTransactionEndpoint', ['error' => $e->getMessage()]);
            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Endpoint: POST /api/izipay/confirm
     * Valida la respuesta y firma de Izipay Web Core tras el Pop-up y confirma la venta
     */
    public function confirmPayment(Request $request)
    {
        try {
            $credentials = $this->getIzipayCredentials();
            $clientAnswer = $request->clientAnswer;

            if (empty($clientAnswer)) {
                return response()->json([
                    'status' => false,
                    'message' => 'Datos de verificación de pago incompletos.'
                ], 400);
            }

            $parsedAnswer = is_array($clientAnswer) ? $clientAnswer : json_decode((string) $clientAnswer, true);
            $pwCode = $parsedAnswer['code'] ?? null;
            $pwStatus = strtoupper((string) ($parsedAnswer['status'] ?? $parsedAnswer['message'] ?? ''));
            $payloadHttp = $parsedAnswer['payloadHttp'] ?? $request->input('payloadHttp');
            $signature = $parsedAnswer['signature'] ?? $request->input('signature');

            // Validar firma criptográfica HMAC-SHA256 si viene payloadHttp y signature
            $hashKey = !empty($credentials['hash_key']) ? $credentials['hash_key'] : $credentials['sha256_key'];
            if (!empty($payloadHttp) && !empty($signature) && !empty($hashKey)) {
                if (!$this->verifyPayloadSignature((string) $payloadHttp, (string) $signature, $hashKey)) {
                    Log::critical('Izipay Web Core - Firma inválida en confirmPayment', [
                        'orderNumber' => $request->orderNumber,
                        'receivedSignature' => $signature,
                    ]);
                    return response()->json([
                        'status' => false,
                        'message' => 'Firma criptográfica de pago inválida. La transacción fue rechazada.'
                    ], 403);
                }
            }

            $orderNumber = (string) (
                $parsedAnswer['response']['order'][0]['orderNumber']
                ?? $parsedAnswer['orderNumber']
                ?? $request->orderNumber
                ?? $this->generateOrderNumber()
            );

            // Verificar código de autorización de Izipay Web Core
            if ($pwCode !== '00' && $pwStatus !== 'SUCCESS') {
                // Respaldo: consultar directamente Search Transaction por si el callback tuvo código parcial
                $searchCheck = $this->searchTransaction($orderNumber, $request->transactionId, $credentials);
                if (empty($searchCheck['approved'])) {
                    $errMsg = $parsedAnswer['messageUser'] ?? $parsedAnswer['message'] ?? 'Transacción no aprobada por Izipay.';
                    return response()->json([
                        'status' => false,
                        'message' => $errMsg
                    ], 400);
                }
            }

            // Buscar si la venta ya fue procesada por el Webhook IPN previamente
            $existingSale = Sale::where('code', $orderNumber)->first();
            if ($existingSale && $existingSale->payment_status === 'pagado') {
                $existingSale->load(['details', 'status', 'coupon']);
                return response()->json([
                    'status' => true,
                    'message' => 'Pago confirmado exitosamente.',
                    'sale' => $existingSale,
                    'orderNumber' => $existingSale->code,
                    'code' => $existingSale->code,
                    'delivery' => $existingSale->delivery,
                ]);
            }

            // Recalcular orden y asegurar registro actualizado antes de marcar como pagada
            $calculation = $this->calculateVerifiedOrderTotal($request, $credentials);
            $currency = $calculation['currency'] ?? strtoupper(trim((string) ($request->currency ?? 'PEN')));

            $sale = $this->createOrUpdatePendingSale($request, $orderNumber, $calculation, $currency);
            $sale = $this->markSaleAsPaid($sale, 'Pop-up Web Core');

            // Actualizar perfil de usuario autenticado si corresponde
            if (Auth::check()) {
                $user = User::find(Auth::id());
                if ($user) {
                    $user->phone = $request->phone ?? $user->phone;
                    $user->document_type = $request->documentType ?? $user->document_type;
                    $user->document_number = $request->document ?? $user->document_number;
                    $user->department = $request->department ?? $user->department;
                    $user->province = $request->province ?? $user->province;
                    $user->district = $request->district ?? $user->district;
                    $user->ubigeo = $request->ubigeo ?? $user->ubigeo;
                    $user->address = $request->address ?? $user->address;
                    $user->save();
                }
            }

            $sale->load(['details', 'status', 'coupon']);
            return response()->json([
                'status' => true,
                'message' => 'Pago confirmado exitosamente.',
                'sale' => $sale,
                'orderNumber' => $sale->code,
                'code' => $sale->code,
                'delivery' => $sale->delivery,
            ]);
        } catch (\Exception $e) {
            Log::error('Izipay Web Core - Excepción en confirmPayment', [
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
     * Registra eventos del Webhook IPN en un archivo dedicado (storage/logs/izipay-ipn.log)
     * además del log general de Laravel para facilitar auditoría y depuración en vivo.
     */
    private function logIpn(string $level, string $message, array $context = []): void
    {
        try {
            $channel = Log::build([
                'driver' => 'single',
                'path' => storage_path('logs/izipay-ipn.log'),
            ]);
            $channel->{$level}($message, $context);
        } catch (\Throwable $e) {
            // Nunca interrumpir el flujo del webhook si falla el archivo de log dedicado
        }

        Log::{$level}($message, $context);
    }

    /**
     * Endpoint: POST /api/izipay/webhook
     * Servicio de Notificaciones IPN oficial de Izipay Web Core
     * Documentación: https://developers.izipay.pe/web-core/notifications/
     */
    public function webhook(Request $request)
    {
        try {
            $rawBody = (string) $request->getContent();
            $this->logIpn('info', 'Izipay Webhook IPN - RAW RECIBIDO', [
                'ip' => $request->ip(),
                'method' => $request->method(),
                'url' => $request->fullUrl(),
                'headers' => $request->headers->all(),
                'body' => $request->all(),
                'raw_body' => $rawBody,
            ]);

            $credentials = $this->getIzipayCredentials();
            $transactionId = $request->header('transactionId') ?? $request->input('transactionId');

            $payloadHttp = $request->input('payloadHttp');
            $signature = $request->input('signature')
                ?? $request->header('signature')
                ?? $request->header('x-signature')
                ?? $request->header('hash')
                ?? $request->header('x-izipay-signature');

            // Si payloadHttp viene como string JSON, podemos extraer también datos de allí si faltan en la raíz
            $decodedPayloadHttp = null;
            if (is_string($payloadHttp) && trim($payloadHttp) !== '') {
                $decodedPayloadHttp = json_decode($payloadHttp, true);
            }

            // Extraer campos principales de la notificación de Izipay Web Core
            $code = $request->input('code') ?? ($decodedPayloadHttp['code'] ?? null);
            $message = $request->input('message') ?? ($decodedPayloadHttp['message'] ?? '');
            $responseObj = $request->input('response') ?? ($decodedPayloadHttp['response'] ?? []);
            $orderItem = $responseObj['order'][0] ?? [];

            $orderNumber = (string) (
                $orderItem['orderNumber']
                ?? $request->input('orderNumber')
                ?? ($decodedPayloadHttp['response']['order'][0]['orderNumber'] ?? '')
            );
            $stateMessage = (string) ($orderItem['stateMessage'] ?? '');

            // 1. Validación estricta de autenticidad (Firma HMAC-SHA256 obligatoria; respaldo vía Search Transaction si falta firma)
            $hashKey = !empty($credentials['hash_key']) ? $credentials['hash_key'] : $credentials['sha256_key'];
            $verifiedViaSearch = false;

            if (!empty($signature)) {
                $dataToVerify = (is_string($payloadHttp) && trim($payloadHttp) !== '') ? $payloadHttp : $rawBody;
                if (empty($hashKey) || empty($dataToVerify) || !$this->verifyPayloadSignature($dataToVerify, (string) $signature, $hashKey)) {
                    $this->logIpn('critical', 'Izipay Webhook IPN - Firma HMAC-SHA256 inválida', [
                        'transactionId' => $transactionId,
                        'orderNumber' => $orderNumber,
                        'hasHashKey' => !empty($hashKey),
                        'hasPayloadHttp' => !empty($payloadHttp),
                        'receivedSignature' => $signature,
                        'ip' => $request->ip(),
                    ]);
                    return response()->json([
                        'status' => false,
                        'message' => 'Invalid signature'
                    ], 403);
                }
            } else {
                // Sin firma en body/headers: no confiar en el payload entrante; solo aceptar si Izipay confirma la orden vía Search Transaction
                if (!empty($orderNumber)) {
                    $searchCheck = $this->searchTransaction($orderNumber, $transactionId ? (string) $transactionId : null, $credentials);
                    if (!empty($searchCheck['approved'])) {
                        $verifiedViaSearch = true;
                        $this->logIpn('info', 'Izipay Webhook IPN - Notificación sin firma validada activamente vía Search Transaction', [
                            'transactionId' => $transactionId,
                            'orderNumber' => $orderNumber,
                        ]);
                    }
                }

                if (!$verifiedViaSearch) {
                    $this->logIpn('critical', 'Izipay Webhook IPN - Notificación rechazada por ausencia de firma HMAC-SHA256 válida', [
                        'transactionId' => $transactionId,
                        'orderNumber' => $orderNumber,
                        'ip' => $request->ip(),
                    ]);
                    return response()->json([
                        'status' => false,
                        'message' => 'Invalid signature'
                    ], 403);
                }
            }

            $this->logIpn('info', 'Izipay Webhook IPN - Notificación autenticada recibida', [
                'transactionId' => $transactionId,
                'code' => $code,
                'orderNumber' => $orderNumber,
                'stateMessage' => $stateMessage,
                'message' => $message,
                'verifiedVia' => $verifiedViaSearch ? 'search_transaction' : 'hmac_signature',
            ]);

            if (empty($orderNumber)) {
                return response()->json([
                    'status' => false,
                    'message' => 'orderNumber no presente en la notificación.'
                ], 400);
            }

            // 2. Buscar la orden pre-registrada en la base de datos
            $sale = Sale::where('code', $orderNumber)->first();
            if (!$sale) {
                $this->logIpn('warning', "Izipay Webhook IPN - Orden {$orderNumber} no encontrada en base de datos.");
                return response()->json([
                    'status' => true,
                    'message' => 'Notificación recibida (orden no encontrada en BD).',
                    'orderNumber' => $orderNumber,
                ], 200);
            }

            // 3. Evaluar si la transacción fue autorizada/aprobada (code === "00" o confirmada por Search Transaction)
            $isApproved = $verifiedViaSearch
                || ($code === '00')
                || in_array(strtolower(trim($stateMessage)), ['autorizado', 'aprobado', 'paid', 'authorised']);

            if ($isApproved) {
                $sale = $this->markSaleAsPaid($sale, $verifiedViaSearch ? 'Webhook IPN + Search Transaction' : 'Webhook IPN');
                $this->logIpn('info', "Izipay Webhook IPN - Orden {$orderNumber} confirmada como PAGADA exitosamente.", [
                    'orderNumber' => $sale->code,
                    'payment_status' => $sale->payment_status,
                ]);

                return response()->json([
                    'status' => true,
                    'code' => '00',
                    'message' => 'Orden actualizada a pagada exitosamente.',
                    'orderNumber' => $sale->code,
                ], 200);
            }

            // Si la notificación indica rechazo o denegación y la orden aún estaba pendiente
            if ($sale->payment_status === 'pendiente') {
                $sale->comment = "Notificación Izipay IPN: Pago no aprobado ({$code} - {$stateMessage} {$message})";
                $sale->save();
            }

            $this->logIpn('info', "Izipay Webhook IPN - Notificación de estado no aprobado registrada para orden {$orderNumber}.", [
                'code' => $code,
                'stateMessage' => $stateMessage,
                'message' => $message,
            ]);

            return response()->json([
                'status' => true,
                'code' => $code,
                'message' => 'Notificación de estado no aprobado registrada.',
                'orderNumber' => $orderNumber,
            ], 200);
        } catch (\Exception $e) {
            $this->logIpn('error', 'Izipay Webhook IPN - Error procesando notificación', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => false,
                'message' => 'Error interno procesando webhook.'
            ], 500);
        }
    }
}
