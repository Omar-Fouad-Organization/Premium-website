<?php

namespace App\Http\Controllers;

use App\Services\PublicImageRenditions;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicImageController extends Controller
{
    public function show(Request $request, string $name, int $width, PublicImageRenditions $images): BinaryFileResponse
    {
        $version = $request->query('v', '');
        abort_unless(is_string($version) && preg_match('/^[a-f0-9]{64}$/D', $version), 404);
        $path = $images->render($name, $width, $version);
        $response = response()->file($path, ['Content-Type' => 'image/webp', 'Cache-Control' => 'public, max-age=31536000, immutable', 'X-Content-Type-Options' => 'nosniff']);
        $response->setEtag($version.'-'.$width);
        $response->isNotModified($request);
        return $response;
    }
}
