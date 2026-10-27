<?php

namespace App\Http\Controllers\Admin;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use App\Http\Controllers\Controller;
use SoDe\Extend\Crypto;

class ImageUploadController extends Controller
{
    public function store(Request $request)
    {


        $file = $request->file('file') ?? $request->file('upload');

        if ($file) {
            $uuid = Crypto::randomUUID();
            $ext = $file->getClientOriginalExtension();
            $path = "images/posts_content/{$uuid}.{$ext}";
            Storage::put($path, file_get_contents($file));

            $url_de_la_imagen = url(Storage::url($path));

            // Si CKEditor pasa CKEditorFuncNum por GET (subida clásica por iframe en diálogo)
            $funcNum = $request->input('CKEditorFuncNum');
            if ($funcNum) {
                $response = "<script type='text/javascript'>window.parent.CKEDITOR.tools.callFunction($funcNum, '{$url_de_la_imagen}', 'Imagen subida correctamente');</script>";
                return response($response)->header('Content-Type', 'text/html; charset=utf-8');
            }

            // Respuesta estándar para CKEditor 4.5+ y TinyMCE
            return response()->json([
                'uploaded' => 1,
                'fileName' => "{$uuid}.{$ext}",
                'url' => $url_de_la_imagen,
                'location' => $url_de_la_imagen,
            ]);
        }

        $funcNum = $request->input('CKEditorFuncNum');
        if ($funcNum) {
            $response = "<script type='text/javascript'>window.parent.CKEDITOR.tools.callFunction($funcNum, '', 'No se pudo subir la imagen.');</script>";
            return response($response)->header('Content-Type', 'text/html; charset=utf-8');
        }

        return response()->json([
            'uploaded' => 0,
            'error' => [
                'message' => 'No file uploaded'
            ],
            'location' => null
        ], 400);
    }
}
