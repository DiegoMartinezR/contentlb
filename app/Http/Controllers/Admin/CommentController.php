<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BasicController;
use App\Models\Comment;
use App\Models\Item;
use Illuminate\Http\Request;
use SoDe\Extend\Response;

class CommentController extends BasicController
{
    public $model = Comment::class;
    public $reactView = 'Admin/Comments';
    public $softDeletion = false; // Manejamos archivar y eliminar explícitamente
    public $skipStatusFilter = true; // Permite ver comentarios pendientes (status = false) en el admin

    public function setReactViewProperties(Request $request)
    {
        $products = Item::select('id', 'name', 'image', 'sku')
            ->where('status', true)
            ->orderBy('name', 'asc')
            ->get();

        return [
            'products' => $products,
        ];
    }

    public function setPaginationInstance(Request $request, string $model)
    {
        $instance = $model::with([
            'item:id,name,image,sku,slug',
            'user:id,name,email',
        ]);

        // Filtro por producto
        if ($request->filled('item_id') && $request->item_id !== 'all') {
            $instance->where('item_id', $request->item_id);
        }

        // Filtro por archivados o activos
        if ($request->has('archived')) {
            $isArchived = filter_var($request->input('archived'), FILTER_VALIDATE_BOOLEAN);
            $instance->where('archived', $isArchived);
        } else {
            $instance->where('archived', false);
        }

        // Filtro por estado aprobado / denegado si se envía
        if ($request->filled('status_filter') && $request->status_filter !== 'all') {
            $instance->where('status', $request->status_filter === 'approved' ? 1 : 0);
        }

        return $instance;
    }

    /**
     * Alternar estado Aprobado / Denegado (si se publica o no en el producto)
     */
    public function toggleStatus(Request $request)
    {
        $response = new Response();
        try {
            $id = $request->id;
            $comment = Comment::findOrFail($id);
            $newStatus = $request->has('status') ? filter_var($request->status, FILTER_VALIDATE_BOOLEAN) : !$comment->status;
            
            $comment->status = $newStatus;
            $comment->save();

            $response->status = 200;
            $response->message = $comment->status ? 'Comentario aprobado y publicado con éxito.' : 'Comentario denegado y ocultado del detalle de producto.';
            $response->data = $comment;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Archivar comentario
     */
    public function archive(Request $request)
    {
        $response = new Response();
        try {
            $id = $request->id;
            $comment = Comment::findOrFail($id);
            $comment->archived = true;
            $comment->save();

            $response->status = 200;
            $response->message = 'Comentario archivado correctamente.';
            $response->data = $comment;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }

    /**
     * Restaurar comentario archivado
     */
    public function restoreComment(Request $request)
    {
        $response = new Response();
        try {
            $id = $request->id;
            $comment = Comment::findOrFail($id);
            $comment->archived = false;
            $comment->save();

            $response->status = 200;
            $response->message = 'Comentario restaurado a la lista activa.';
            $response->data = $comment;
        } catch (\Throwable $th) {
            $response->status = 400;
            $response->message = $th->getMessage();
        }

        return response($response->toArray(), $response->status);
    }
}
