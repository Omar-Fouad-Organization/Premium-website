<?php

namespace Tests\Feature;

use App\Services\PublicImageRenditions;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PublicImageRenditionsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function photo(string $name = 'synthetic.png', int $width = 1200, int $height = 600): string
    {
        $image = imagecreatetruecolor($width, $height);
        for ($y = 0; $y < $height; $y++) {
            for ($x = 0; $x < $width; $x++) {
                imagesetpixel($image, $x, $y, (($x * 123457 + $y * 76543) ^ ($x * $y * 71)) & 0xffffff);
            }
        }
        ob_start();
        imagepng($image);
        $bytes = ob_get_clean();
        imagedestroy($image);
        Storage::disk('public')->put('premium_photos/'.$name, $bytes);
        return $bytes;
    }

    public function test_real_webp_rendition_reduces_bytes_and_preserves_original_without_cookies(): void
    {
        $bytes = $this->photo();
        $sources = app(PublicImageRenditions::class)->describe('/storage/premium_photos/synthetic.png');
        $this->assertSame([480, 768, 1200], array_column($sources, 'width'));
        $response = $this->get($sources[0]['url'])->assertOk()->assertHeader('Content-Type', 'image/webp')
            ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public');
        $file = $response->baseResponse->getFile()->getPathname();
        $this->assertSame([480, 240], array_slice(getimagesize($file), 0, 2));
        $this->assertLessThan(strlen($bytes), filesize($file));
        $this->assertSame([], $response->headers->getCookies());
        $this->assertSame(hash('sha256', $bytes), hash('sha256', Storage::disk('public')->get('premium_photos/synthetic.png')));
        $this->get($sources[0]['url'], ['If-None-Match' => $response->headers->get('ETag')])->assertStatus(304);
        $this->get(str_replace('/480.webp', '/999.webp', $sources[0]['url']))->assertNotFound();
    }

    public function test_changed_original_cannot_reuse_an_old_version_and_small_sources_never_upscale(): void
    {
        $this->photo('small.png', 120, 60);
        $images = app(PublicImageRenditions::class);
        $sources = $images->describe('/storage/premium_photos/small.png');
        $this->assertSame([120], array_column($sources, 'width'));
        $response = $this->get($sources[0]['url'])->assertOk();
        $this->assertSame(120, getimagesize($response->baseResponse->getFile()->getPathname())[0]);
        $this->photo('small.png', 121, 60);
        $this->get($sources[0]['url'])->assertNotFound();
    }

    public function test_private_external_traversal_and_unsupported_sources_are_not_transformed(): void
    {
        $images = app(PublicImageRenditions::class);
        foreach (['https://example.test/file.png', '/storage/participant-private/secret.png', '/storage/premium_photos/../private.png', '/storage/premium_photos/missing.png', '/storage/premium_photos/fake.gif'] as $url) {
            $this->assertSame([], $images->describe($url));
        }
        Storage::disk('public')->put('premium_photos/fake.png', 'synthetic malformed image');
        $this->assertSame([], $images->describe('/storage/premium_photos/fake.png'));
        $this->get('/api/public-images/fake.png/480.webp?v='.str_repeat('a', 64))->assertNotFound();
        $this->get('/api/public-images/fake.png/480.webp')->assertNotFound();
        $this->get('/api/public-images/fake.png/999999999999999999999.webp?v='.str_repeat('a', 64))->assertNotFound();
    }

    public function test_cms_photo_read_adds_derived_sources_without_saving_or_changing_the_record(): void
    {
        $this->photo();
        \Illuminate\Support\Facades\DB::beginTransaction();
        try {
            $row = \App\Models\CmsRecord::forResource('photos');
            $row->fill(['photo_name' => 'Synthetic only', 'photo_url' => '/storage/premium_photos/synthetic.png', 'photo_alt' => 'Synthetic', 'page_location' => 'home', 'section_name' => 'hero', 'is_active' => true]);
            $row->save();
            $before = $row->fresh()->getAttributes();
            $filters = json_encode([['column' => 'id', 'operator' => 'eq', 'value' => $row->id]]);
            $this->getJson('/api/resources/photos?filters='.urlencode($filters))->assertOk()
                ->assertJsonPath('data.0.photo_url', '/storage/premium_photos/synthetic.png')
                ->assertJsonPath('data.0.responsive_sources.0.width', 480);
            $this->assertSame($before, $row->fresh()->getAttributes());
            $blog = \App\Models\CmsRecord::forResource('blogs');
            $blog->fill(['title' => 'Synthetic cover', 'slug' => 'synthetic-'.\Illuminate\Support\Str::uuid(), 'content' => '<p>Synthetic only</p>', 'is_published' => true, 'cover_image_url' => '/storage/premium_photos/synthetic.png']);
            $blog->save();
            $beforeBlog = $blog->fresh()->getAttributes();
            $filters = json_encode([['column' => 'id', 'operator' => 'eq', 'value' => $blog->id]]);
            $this->getJson('/api/resources/blogs?filters='.urlencode($filters))->assertOk()->assertJsonPath('data.0.responsive_cover_sources.0.width', 480);
            $this->assertSame($beforeBlog, $blog->fresh()->getAttributes());
            $admin = \App\Models\User::factory()->create(['is_admin' => true]);
            $this->actingAs($admin)->getJson('/api/admin/resources/blogs?filters='.urlencode($filters))->assertOk()->assertJsonMissingPath('data.0.responsive_cover_sources');
            $filters = json_encode([['column' => 'id', 'operator' => 'eq', 'value' => $row->id]]);
            $this->actingAs($admin)->getJson('/api/admin/resources/photos?filters='.urlencode($filters))->assertOk()->assertJsonMissingPath('data.0.responsive_sources');
        } finally {
            \Illuminate\Support\Facades\DB::rollBack();
        }
    }

    public function test_transparent_png_remains_transparent_and_missing_original_never_serves_stale_cache(): void
    {
        $image = imagecreatetruecolor(600, 300);
        imagealphablending($image, false);
        imagesavealpha($image, true);
        imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
        ob_start(); imagepng($image); $bytes = ob_get_clean(); imagedestroy($image);
        Storage::disk('public')->put('premium_photos/transparent.png', $bytes);
        $sources = app(PublicImageRenditions::class)->describe('/storage/premium_photos/transparent.png');
        $response = $this->get($sources[0]['url'])->assertOk();
        $result = imagecreatefromwebp($response->baseResponse->getFile()->getPathname());
        $this->assertSame(127, (imagecolorat($result, 0, 0) >> 24) & 127); imagedestroy($result);
        Storage::disk('public')->delete('premium_photos/transparent.png');
        $this->get($sources[0]['url'])->assertNotFound();
    }

    public function test_public_logo_is_lossless_transparent_bounded_and_revalidates_changed_bytes(): void
    {
        $image = imagecreatetruecolor(600, 300);
        imagealphablending($image, false);
        imagesavealpha($image, true);
        imagefill($image, 0, 0, imagecolorallocatealpha($image, 15, 155, 75, 127));
        imagesetpixel($image, 300, 150, imagecolorallocatealpha($image, 0, 100, 0, 0));
        ob_start(); imagepng($image); $bytes = ob_get_clean(); imagedestroy($image);
        Storage::disk('public')->put('premium_logos/synthetic.png', $bytes);
        $url = '/api/public-logos/synthetic.png/480.webp';
        $response = $this->get($url)->assertOk()->assertHeader('Cache-Control', 'max-age=300, public');
        $file = $response->baseResponse->getFile()->getPathname();
        $this->assertSame([480, 240], array_slice(getimagesize($file), 0, 2));
        $result = imagecreatefromwebp($file);
        $this->assertSame(127, (imagecolorat($result, 0, 0) >> 24) & 127); imagedestroy($result);
        $this->assertSame([], $response->headers->getCookies());
        $this->assertSame($bytes, Storage::disk('public')->get('premium_logos/synthetic.png'));
        $this->get($url, ['If-None-Match' => $response->headers->get('ETag')])->assertStatus(304);
        $this->get('/api/public-logos/synthetic.png/999.webp')->assertNotFound();
        $this->get('/api/public-images/synthetic.png/480.webp')->assertNotFound();
        Storage::disk('public')->put('premium_logos/synthetic.png', 'Malformed synthetic file');
        $this->get($url, ['If-None-Match' => $response->headers->get('ETag')])->assertNotFound();
    }

    public function test_large_public_logo_support_does_not_expand_photo_or_private_file_limits(): void
    {
        $image = imagecreatetruecolor(7153, 1854);
        imagefill($image, 0, 0, imagecolorallocate($image, 0, 100, 0));
        ob_start(); imagepng($image); $bytes = ob_get_clean(); imagedestroy($image);
        Storage::disk('public')->put('premium_logos/large.png', $bytes);
        Storage::disk('public')->put('premium_photos/large.png', $bytes);
        $this->get('/api/public-logos/large.png/480.webp')->assertOk();
        $this->assertSame([], app(PublicImageRenditions::class)->describe('/storage/premium_photos/large.png'));
        Storage::disk('public')->put('participant-private/secret.png', $bytes);
        $this->get('/api/public-logos/secret.png/480.webp')->assertNotFound();
        Storage::disk('public')->delete('premium_logos/large.png');
        $this->get('/api/public-logos/large.png/480.webp')->assertNotFound();
    }
}
