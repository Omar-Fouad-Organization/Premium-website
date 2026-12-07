<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;

class PublicImageRenditions
{
    private const WIDTHS = [480, 768, 1200, 1600];
    private const RECIPE = 'webp82-v1';

    /** @return array{bytes:string,width:int,height:int,version:string}|null */
    private function source(string $name, string $bucket = 'premium_photos'): ?array
    {
        if (!in_array($bucket, ['premium_photos', 'premium_logos'], true)) {
            return null;
        }
        if (!function_exists('imagewebp') || str_contains($name, '..') || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,150}\.(jpe?g|png|webp)$/iD', $name)) {
            return null;
        }
        $root = realpath(Storage::disk('public')->path($bucket));
        $path = $root ? $root.DIRECTORY_SEPARATOR.$name : '';
        clearstatcache(true, $path);
        if (!$root || !is_file($path) || !is_readable($path) || is_link($path) || filesize($path) > 5 * 1024 * 1024) {
            return null;
        }
        $real = realpath($path);
        if (!$real || dirname($real) !== $root) {
            return null;
        }
        $bytes = file_get_contents($real, false, null, 0, 5 * 1024 * 1024 + 1);
        if (!is_string($bytes) || strlen($bytes) > 5 * 1024 * 1024) {
            return null;
        }
        $size = @getimagesizefromstring($bytes);
        if (!$size || !in_array($size['mime'], ['image/jpeg', 'image/png', 'image/webp'], true)
            || $size[0] > 10000 || $size[1] > 10000 || $size[0] * $size[1] > ($bucket === 'premium_logos' ? 16000000 : 8000000)
            || ($size['mime'] === 'image/png' && str_contains($bytes, 'acTL'))
            || ($size['mime'] === 'image/webp' && str_contains($bytes, 'ANIM'))) {
            return null;
        }
        $limit = trim(ini_get('memory_limit'));
        $units = ['k' => 1024, 'm' => 1048576, 'g' => 1073741824];
        $available = (int) $limit * ($units[strtolower(substr($limit, -1))] ?? 1);
        if ($available > 0 && memory_get_usage(true) + $size[0] * $size[1] * 12 + 16777216 > $available) {
            return null;
        }
        if ($size['mime'] === 'image/jpeg' && str_contains($bytes, "Exif\0\0")) {
            if (!function_exists('exif_read_data')) {
                return null;
            }
            $exif = @exif_read_data($real);
            if ((int) ($exif['Orientation'] ?? 1) !== 1) {
                return null;
            }
        }
        return ['bytes' => $bytes, 'width' => $size[0], 'height' => $size[1], 'version' => hash('sha256', self::RECIPE.($bucket === 'premium_logos' ? 'logos-lossless-v1' : '').$bytes)];
    }

    /** @return list<int> */
    private function widths(int $sourceWidth): array
    {
        return array_values(array_unique(array_map(fn (int $width): int => min($width, $sourceWidth), self::WIDTHS)));
    }

    /** @return list<array{url:string,width:int}> */
    public function describe(string $url): array
    {
        if (!str_starts_with($url, '/storage/premium_photos/')) {
            return [];
        }
        $name = substr($url, strlen('/storage/premium_photos/'));
        if (str_contains($name, '..') || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,150}\\.(jpe?g|png|webp)$/iD', $name)) {
            return [];
        }
        $path = Storage::disk('public')->path('premium_photos/'.$name);
        if (!is_file($path) || is_link($path)) {
            return [];
        }
        // Cache only the public description; serving always verifies current source bytes.
        $key = 'public-image-description:'.hash('sha256', self::RECIPE.$path.filemtime($path).':'.filesize($path));
        return Cache::remember($key, 300, function () use ($name): array {
            $source = $this->source($name);
            if (!$source) {
                return [];
            }
            return array_map(fn (int $width): array => ['url' => '/api/public-images/'.$name.'/'.$width.'.webp?v='.$source['version'], 'width' => $width], $this->widths($source['width']));
        });
    }

    public function render(string $name, int $width, ?string $version, string $bucket = 'premium_photos'): string
    {
        $source = $this->source($name, $bucket);
        if ($source && $bucket === 'premium_logos' && in_array($width, self::WIDTHS, true)) {
            $width = min($width, $source['width']);
        }
        abort_unless($source && (($bucket === 'premium_logos' && $version === null) || hash_equals($source['version'], $version ?? '')) && in_array($width, $this->widths($source['width']), true), 404);
        $directory = storage_path('framework/cache/public-images-v1');
        if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) {
            abort(503);
        }
        $target = $directory.'/'.$source['version'].'-'.$width.'.webp';
        $lock = @fopen($directory.'/'.$source['version'].'-'.$width.'.lock', 'c');
        abort_unless($lock && flock($lock, LOCK_EX), 503);
        try {
            if (is_file($target)) {
                return $target;
            }
            $image = @imagecreatefromstring($source['bytes']);
            abort_unless($image, 422);
            $height = max(1, (int) round($source['height'] * $width / $source['width']));
            $output = imagecreatetruecolor($width, $height);
            try {
                imagealphablending($output, false);
                imagesavealpha($output, true);
                imagefill($output, 0, 0, imagecolorallocatealpha($output, 0, 0, 0, 127));
                imagecopyresampled($output, $image, 0, 0, 0, 0, $width, $height, $source['width'], $source['height']);
                $temp = tempnam($directory, 'image-');
                try {
                    abort_unless($temp && imagewebp($output, $temp, $bucket === 'premium_logos' ? IMG_WEBP_LOSSLESS : 82) && rename($temp, $target), 503);
                } finally {
                    if ($temp && is_file($temp)) {
                        unlink($temp);
                    }
                }
            } finally {
                imagedestroy($output);
                imagedestroy($image);
            }
            return $target;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}
