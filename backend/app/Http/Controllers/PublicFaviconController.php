<?php

namespace App\Http\Controllers;

use App\Models\CmsRecord;
use Illuminate\Support\Facades\Storage;

final class PublicFaviconController
{
    public function __invoke()
    {
        $url = CmsRecord::forResource('site_settings')->where('setting_key', 'favicon_url')->value('setting_value');
        $path = is_string($url) ? parse_url($url, PHP_URL_PATH) : null;
        // Only read a single locally uploaded file. Never fetch a CMS-supplied host.
        if (!is_string($path) || !preg_match('~\A/storage/(premium_logos/[a-zA-Z0-9_-]{1,160}\.(?:png|ico|webp|gif|jpe?g))\z~i', $path, $match)) {
            return response('', 404, ['Cache-Control'=>'no-store']);
        }
        $disk = Storage::disk('public');
        $file = $match[1];
        if (!$disk->exists($file)) return response('', 404, ['Cache-Control'=>'no-store']);
        $mime = $disk->mimeType($file);
        if (!in_array($mime, ['image/png','image/x-icon','image/vnd.microsoft.icon','image/webp','image/gif','image/jpeg'], true)) {
            return response('', 404, ['Cache-Control'=>'no-store']);
        }

        return $disk->response($file, null, [
            'Content-Type'=>$mime,
            'Cache-Control'=>'public, no-cache, must-revalidate',
            'X-Content-Type-Options'=>'nosniff',
        ]);
    }
}
