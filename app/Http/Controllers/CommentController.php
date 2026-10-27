<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Item;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use SoDe\Extend\Response;

class CommentController extends Controller
{
    /**
     * Obtener comentarios aprobados y métricas para un producto
     */
    public function byItem(Request $request, $itemId)
    {
        $response = new Response();
        try {
            $product = Item::find($itemId);
            if (!$product) {
                // Si viene slug en lugar de ID
                $product = Item::where('slug', $itemId)->first();
            }

            if (!$product) {
                $response->status = 200;
                $response->message = 'Producto sin reseñas aún.';
                $response->data = [
                    'totalReviews' => 0,
                    'averageScore' => "5.0",
                    'ratingsBreakdown' => [
                        ['stars' => 5, 'label' => '5 estrellas', 'count' => 0],
                        ['stars' => 4, 'label' => '4 estrellas', 'count' => 0],
                        ['stars' => 3, 'label' => '3 estrellas', 'count' => 0],
                        ['stars' => 2, 'label' => '2 estrellas', 'count' => 0],
                        ['stars' => 1, 'label' => '1 estrella', 'count' => 0],
                    ],
                    'recommendedStats' => [
                        'positive' => 0,
                        'total' => 0,
                        'percentage' => 100,
                    ],
                    'reviews' => [],
                ];
                return response($response->toArray(), 200);
            }

            $comments = Comment::where('item_id', $product->id)
                ->where('status', true)
                ->where('archived', false)
                ->orderBy('created_at', 'desc')
                ->get();

            $totalReviews = $comments->count();
            $averageScore = $totalReviews > 0 ? round($comments->avg('rating'), 1) : 0;

            // Desglose de estrellas (5 a 1)
            $ratingsBreakdown = [
                ['stars' => 5, 'label' => '5 estrellas', 'count' => $comments->where('rating', 5)->count()],
                ['stars' => 4, 'label' => '4 estrellas', 'count' => $comments->where('rating', 4)->count()],
                ['stars' => 3, 'label' => '3 estrellas', 'count' => $comments->where('rating', 3)->count()],
                ['stars' => 2, 'label' => '2 estrellas', 'count' => $comments->where('rating', 2)->count()],
                ['stars' => 1, 'label' => '1 estrella', 'count' => $comments->where('rating', 1)->count()],
            ];

            // Estadísticas de recomendación
            $positiveRecommends = $comments->where('recommends', true)->count();
            $recommendedPercentage = $totalReviews > 0 ? round(($positiveRecommends / $totalReviews) * 100) : 100;

            $formattedReviews = $comments->map(function ($c) {
                Carbon::setLocale('es');
                return [
                    'id' => $c->id,
                    'author' => $c->name ?: 'Usuario Verificado',
                    'email' => $c->email,
                    'rating' => (int) $c->rating,
                    'date' => $c->created_at ? $c->created_at->diffForHumans() : 'Reciente',
                    'created_at' => $c->created_at ? $c->created_at->format('d/m/Y') : '',
                    'verified' => !empty($c->user_id),
                    'recommends' => (bool) $c->recommends,
                    'title' => $c->title ?: 'Excelente producto',
                    'comment' => $c->comment,
                    'helpfulCount' => (int) $c->helpful_count,
                ];
            });

            $response->status = 200;
            $response->message = 'Comentarios obtenidos correctamente.';
            $response->data = [
                'totalReviews' => $totalReviews,
                'averageScore' => number_format($averageScore, 1),
                'ratingsBreakdown' => $ratingsBreakdown,
                'recommendedStats' => [
                    'positive' => $positiveRecommends,
                    'total' => $totalReviews,
                    'percentage' => $recommendedPercentage,
                ],
                'reviews' => $formattedReviews,
            ];
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Guardar una nueva reseña de producto
     */
    public function store(Request $request)
    {
        $response = new Response();
        try {
            $user = Auth::user();

            $request->validate([
                'item_id' => 'required|exists:items,id',
                'rating' => 'required|integer|min:1|max:5',
                'comment' => 'required|string|min:3',
                'email' => $user ? 'nullable|email' : 'required|email',
            ], [
                'rating.required' => 'Debes seleccionar una calificación en estrellas.',
                'comment.required' => 'Por favor escribe tu opinión sobre el producto.',
                'email.required' => 'El correo electrónico es requerido para verificar la reseña.',
                'email.email' => 'Por favor ingresa un correo electrónico válido.',
            ]);

            $email = $user ? $user->email : $request->email;
            $name = $request->name ?: ($user ? $user->name : 'Cliente');

            $comment = new Comment();
            $comment->item_id = $request->item_id;
            $comment->user_id = $user ? $user->id : null;
            $comment->name = $name;
            $comment->email = $email;
            $comment->rating = $request->rating;
            $comment->title = $request->title ?: 'Opinión sobre el producto';
            $comment->comment = $request->comment;
            $comment->recommends = $request->has('recommends') ? filter_var($request->recommends, FILTER_VALIDATE_BOOLEAN) : true;
            $comment->status = false; // Por defecto pendiente de aprobación en el admin
            $comment->archived = false;
            $comment->helpful_count = 0;
            $comment->save();

            $response->status = 200;
            $response->message = '¡Gracias por tu reseña! Tu comentario ha sido recibido y será publicado una vez sea verificado.';
            $response->data = $comment;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Votar como útil
     */
    public function helpful(Request $request, $id)
    {
        $response = new Response();
        try {
            $comment = Comment::findOrFail($id);
            $comment->increment('helpful_count');

            $response->status = 200;
            $response->message = 'Voto registrado correctamente.';
            $response->data = ['helpfulCount' => $comment->helpful_count];
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }
}
