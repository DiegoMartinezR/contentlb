<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\Wishlist;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class WishlistController extends Controller
{
    /**
     * Obtiene los productos vigentes de la lista de deseos del usuario autenticado.
     */
    private function getUserWishlistItems(int|string $userId)
    {
        $entries = Wishlist::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->get(['item_id', 'created_at']);

        if ($entries->isEmpty()) {
            return collect();
        }

        $orderedIds = $entries->pluck('item_id')->values()->all();

        $itemsById = Item::with([
            'category',
            'brand',
            'images',
            'tags',
            'badge',
            'badges',
            'comments' => function ($q) {
                $q->where('status', true)
                    ->where(function ($sq) {
                        $sq->where('archived', false)->orWhereNull('archived');
                    });
            },
        ])
            ->whereIn('id', $orderedIds)
            ->where('status', true)
            ->where('visible', true)
            ->withoutExpiredCampaignTags()
            ->get()
            ->keyBy('id');

        $result = collect();
        foreach ($entries as $entry) {
            $item = $itemsById->get($entry->item_id);
            if ($item) {
                $item->wishlist_added_at = $entry->created_at?->toISOString();
                $result->push($item);
            }
        }

        return $result->values();
    }

    /**
     * GET /api/wishlist
     * Retorna la lista de deseos del usuario autenticado (o vacía si no hay sesión).
     */
    public function index()
    {
        if (!Auth::check()) {
            return response()->json([
                'status' => 200,
                'authenticated' => false,
                'data' => [],
                'ids' => [],
                'count' => 0,
            ]);
        }

        $items = $this->getUserWishlistItems(Auth::id());

        return response()->json([
            'status' => 200,
            'authenticated' => true,
            'data' => $items,
            'ids' => $items->pluck('id')->values(),
            'count' => $items->count(),
        ]);
    }

    /**
     * POST /api/wishlist/toggle
     * Agrega o quita un producto de la lista de deseos del usuario autenticado.
     */
    public function toggle(Request $request)
    {
        if (!Auth::check()) {
            return response()->json([
                'status' => 401,
                'message' => 'Debes iniciar sesión para gestionar tu lista de deseos.',
            ], 401);
        }

        $request->validate([
            'item_id' => 'required|string|exists:items,id',
        ]);

        $userId = Auth::id();
        $itemId = $request->input('item_id');

        $existing = Wishlist::where('user_id', $userId)
            ->where('item_id', $itemId)
            ->first();

        if ($existing) {
            $existing->delete();
            $added = false;
        } else {
            Wishlist::create([
                'user_id' => $userId,
                'item_id' => $itemId,
            ]);
            $added = true;
        }

        $items = $this->getUserWishlistItems($userId);

        return response()->json([
            'status' => 200,
            'added' => $added,
            'item_id' => $itemId,
            'data' => $items,
            'ids' => $items->pluck('id')->values(),
            'count' => $items->count(),
        ]);
    }

    /**
     * DELETE /api/wishlist/{itemId}
     * Elimina un producto específico de la lista de deseos del usuario autenticado.
     */
    public function remove(string $itemId)
    {
        if (!Auth::check()) {
            return response()->json([
                'status' => 401,
                'message' => 'Debes iniciar sesión para gestionar tu lista de deseos.',
            ], 401);
        }

        $userId = Auth::id();

        Wishlist::where('user_id', $userId)
            ->where('item_id', $itemId)
            ->delete();

        $items = $this->getUserWishlistItems($userId);

        return response()->json([
            'status' => 200,
            'item_id' => $itemId,
            'data' => $items,
            'ids' => $items->pluck('id')->values(),
            'count' => $items->count(),
        ]);
    }

    /**
     * DELETE /api/wishlist
     * Vacía la lista de deseos completa del usuario autenticado.
     */
    public function clear()
    {
        if (!Auth::check()) {
            return response()->json([
                'status' => 401,
                'message' => 'Debes iniciar sesión para gestionar tu lista de deseos.',
            ], 401);
        }

        Wishlist::where('user_id', Auth::id())->delete();

        return response()->json([
            'status' => 200,
            'data' => [],
            'ids' => [],
            'count' => 0,
        ]);
    }
}
