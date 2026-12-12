<?php

namespace App\Http\Controllers;

use App\Services\CmsHtml;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

final class PublicDocumentController
{
    private const ORIGIN = 'https://greenlife-expo.com';
    private const PAGES = [
        '/' => 'home', '/about' => 'about', '/exhibitors' => 'exhibitors',
        '/visitors' => 'visitors', '/sponsors' => 'sponsors', '/contact' => 'contact',
        '/content' => 'content', '/blog' => 'blog', '/sectors' => 'sectors',
        '/sectors/natural-organic-food-beverages' => 'food',
        '/sectors/natural-beauty-personal-care' => 'beauty',
    ];

    // Editorial recommendations use CMS keys. Article titles and eligibility are resolved at request time.
    private const NEXT = [
        'home' => ['blog','content','exhibition-follow-up-plan'],
        'about' => ['visitors','content'],
        'exhibitors' => ['blog','about'],
        'sponsors' => ['about','content'],
        'visitors' => ['food','beauty'],
        'contact' => ['exhibitors','sponsors','visitors'],
        'content' => ['visitors','blog','sectors'],
        'sectors' => ['buyer-checklist-product-suppliers','prepare-your-brand-for-an-exhibition'],
        'food' => ['prepare-your-brand-for-an-exhibition','sponsors'],
        'beauty' => ['prepare-your-brand-for-an-exhibition','sponsors'],
        'blog' => ['exhibitors','visitors','sectors'],
        'prepare-your-brand-for-an-exhibition' => ['food','beauty'],
        'buyer-checklist-product-suppliers' => ['food','beauty'],
        'exhibition-follow-up-plan' => ['buyer-checklist-product-suppliers','sponsors'],
    ];

    private function nextLinks(string $key, string $suffix, string &$html): array
    {
        $targets = self::NEXT[$key] ?? [];
        $paths = array_flip(self::PAGES);
        $labels = DB::table('page_content')->whereIn('page_name',array_intersect($targets,self::PAGES))
            ->where('section_name','editorial')->whereIn('content_key',['heading','body'])
            ->whereRaw("TRIM(content_value{$suffix}) <> ''")
            ->selectRaw("page_name, MAX(CASE WHEN content_key='heading' THEN content_value{$suffix} END) AS label")
            ->groupBy('page_name')->havingRaw('COUNT(DISTINCT content_key) = 2')->pluck('label','page_name')->all();

        // Check inline guide references in one batch too, so a withdrawn translation leaves readable text.
        $pattern = '~<a\\b[^>]*\\shref="/(?:ar/)?blog/([a-z0-9-]+)(?:[?#][^"]*)?"[^>]*>(.*?)</a>~s';
        preg_match_all($pattern,$html,$matches);
        $slugs = array_unique(array_merge(array_diff($targets,self::PAGES),$matches[1]));
        $posts = $slugs ? $this->published()->whereIn('slug',$slugs)
            ->whereRaw("TRIM(content{$suffix}) <> '' AND TRIM(title{$suffix}) <> ''")
            ->pluck('title'.$suffix,'slug')->all() : [];
        $html = preg_replace_callback($pattern,fn ($m) => isset($posts[$m[1]]) ? $m[0] : $m[2],$html);

        $links = [];
        foreach ($targets as $target) {
            $path = $paths[$target] ?? '/blog/'.$target;
            $label = $labels[$target] ?? $posts[$target] ?? null;
            if ($label && !preg_match('~href="/(?:ar/)?'.preg_quote(ltrim($path,'/'),'~').'["?#]~',$html)) {
                $links[$path] = $label;
            }
        }
        return $links;
    }

    private function published(): \Illuminate\Database\Query\Builder
    {
        return DB::table('blogs')->where('is_published', true)
            ->whereNotNull('published_date')->where('published_date', '<=', now()->utc()->format('Y-m-d H:i:s'))
            ->orderByDesc('published_date')->orderBy('slug');
    }

    public function sitemap(): Response
    {
        $urls = [];
        $fields = DB::table('page_content')->where('section_name','editorial')
            ->whereIn('content_key',['heading','body'])->get()->groupBy('page_name');
        foreach ([''=>'', '/ar'=>'_ar'] as $prefix => $suffix) {
            foreach (self::PAGES as $path => $key) {
                $values = $fields->get($key,collect())->pluck('content_value'.$suffix,'content_key');
                if (trim($values->get('heading') ?? '') && trim($values->get('body') ?? '')) {
                    $urls[] = $prefix.$path;
                }
            }
        }
        foreach ($this->published()->get(['slug','title','title_ar','content','content_ar']) as $row) {
            if (!preg_match('/^[a-z0-9-]+$/D', $row->slug)) {
                continue;
            }
            foreach ([''=>'', '/ar'=>'_ar'] as $prefix => $suffix) {
                if (trim($row->{'title'.$suffix} ?? '') && trim($row->{'content'.$suffix} ?? '')) {
                    $urls[] = $prefix.'/blog/'.$row->slug;
                }
            }
        }
        $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        foreach ($urls as $url) {
            $xml .= '<url><loc>'.e(self::ORIGIN.$url).'</loc></url>';
        }
        return response($xml.'</urlset>', 200, ['Content-Type'=>'application/xml; charset=utf-8','Cache-Control'=>'no-store']);
    }

    public function show(Request $request): Response
    {
        $ar = $request->segment(1) === 'ar';
        $prefix = $ar ? '/ar' : '';
        $path = substr('/'.trim($request->path(), '/'), strlen($prefix)) ?: '/';
        $suffix = $ar ? '_ar' : '';
        $lang = $ar ? 'ar' : 'en';
        $article = str_starts_with($path, '/blog/');
        $slug = substr($path, 6);
        $key = $article ? $slug : (self::PAGES[$path] ?? null);
        $post = $article ? $this->published()->where('slug', $slug)->first() : null;
        if (!$key || ($article && (!$post || $slug !== $post->slug || !trim($post->{'content'.$suffix} ?? '') || !trim($post->{'title'.$suffix} ?? '')))) {
            return response($ar ? 'الصفحة غير موجودة' : 'Page not found', 404, ['X-Robots-Tag'=>'noindex, nofollow, noarchive','Cache-Control'=>'no-store']);
        }
        if ($key === 'home' && !is_file(base_path('../dist/index.html')) && !is_file(resource_path('views/document-shell.html'))) {
            return response('{"service":"Green Life Expo Laravel API"}',200,['Content-Type'=>'application/json']);
        }
        $fields = DB::table('page_content')->where('page_name', $key)->where('section_name','editorial')
            ->pluck('content_value'.$suffix,'content_key');
        $settings = DB::table('site_settings')->whereIn('setting_key',['logo_url','meta_title','meta_title_ar','meta_description','meta_description_ar'])->pluck('setting_value','setting_key');
        $heading = $post?->{'title'.$suffix} ?? $fields->get('heading');
        $title = $fields->get('title') ?: $heading.($ar ? ' | جرين لايف إكسبو' : ' | Green Life Expo');
        $description = $post?->{'excerpt'.$suffix} ?? $fields->get('description');
        if ($path === '/') {
            $title = $settings->get('meta_title'.$suffix) ?: $title;
            $description = $settings->get('meta_description'.$suffix) ?: $description;
        }
        $body = $post?->{'content'.$suffix} ?? $fields->get('body');
        if (!$heading || !$body) {
            return response('Content unavailable',503,['Cache-Control'=>'no-store','X-Robots-Tag'=>'noindex']);
        }
        $logo = $settings->get('logo_url') ?: '/faviscon';
        $image = str_starts_with($logo, self::ORIGIN.'/') ? $logo : self::ORIGIN.(str_starts_with($logo,'/storage/premium_logos/') ? $logo : '/faviscon');
        $url = self::ORIGIN.$prefix.$path;
        $alternate = $post
            ? trim($post->title_ar ?? '') && trim($post->content_ar ?? '') && trim($post->title ?? '') && trim($post->content ?? '')
            : DB::table('page_content')->where('page_name',$key)->where('section_name','editorial')
                ->whereIn('content_key',['heading','body'])->whereRaw("TRIM(content_value) <> '' AND TRIM(content_value_ar) <> ''")->count() === 2;
        $publisher = self::ORIGIN.'/#organizer';
        $site = self::ORIGIN.'/#website';
        $graph = [
            ['@type'=>'Organization','@id'=>$publisher,'name'=>'Space for Organizing'],
            ['@type'=>'WebSite','@id'=>$site,'url'=>self::ORIGIN.'/','name'=>'Green Life Expo','publisher'=>['@id'=>$publisher],'inLanguage'=>['en','ar']],
            ['@type'=>match ($path) {'/about'=>'AboutPage','/blog','/sectors'=>'CollectionPage',default=>'WebPage'},
             '@id'=>$url.'#page','url'=>$url,'name'=>$title,'description'=>$description,'image'=>$image,'inLanguage'=>$lang,'isPartOf'=>['@id'=>$site]],
        ];
        $crumbs = [];
        if ($path !== '/') {
            $crumbs = [['@type'=>'ListItem','position'=>1,'name'=>$ar?'جرين لايف إكسبو':'Green Life Expo','item'=>self::ORIGIN.$prefix.'/']];
            if ($article || str_starts_with($path,'/sectors/')) {
                $crumbs[] = ['@type'=>'ListItem','position'=>2,'name'=>$article?($ar?'الأدلة والمقالات':'Guides'):($ar?'القطاعات':'Sectors'),'item'=>self::ORIGIN.$prefix.($article?'/blog':'/sectors')];
            }
            $crumbs[] = ['@type'=>'ListItem','position'=>count($crumbs)+1,'name'=>$heading,'item'=>$url];
            $graph[] = ['@type'=>'BreadcrumbList','itemListElement'=>$crumbs];
        }
        if ($post) {
            $posting = ['@type'=>'BlogPosting','headline'=>$heading,'description'=>$description,'inLanguage'=>$lang,
                'mainEntityOfPage'=>['@id'=>$url.'#page'],'publisher'=>['@id'=>$publisher],'url'=>$url];
            if ($post->{'author'.$suffix}) {
                $posting['author'] = ['@type'=>'Organization','name'=>$post->{'author'.$suffix}];
            }
            foreach (['published_date'=>'datePublished','updated_at'=>'dateModified'] as $column=>$property) {
                if ($post->$column && strtotime($post->$column) !== false) {
                    $posting[$property] = gmdate('c',strtotime($post->$column));
                }
            }
            $graph[] = $posting;
        }
        $schema = json_encode(['@context'=>'https://schema.org','@graph'=>$graph], JSON_THROW_ON_ERROR|JSON_HEX_TAG|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
        $head = '<title>'.e($title).'</title><meta name="description" content="'.e($description).'"><link rel="canonical" href="'.e($url).'">';
        if ($alternate) {
            foreach (['en'=>'','ar'=>'/ar'] as $locale=>$part) {
                $head .= '<link rel="alternate" hreflang="'.$locale.'" href="'.e(self::ORIGIN.$part.$path).'">';
            }
        }
        foreach (['title'=>$title,'description'=>$description,'url'=>$url,'image'=>$image,'type'=>$post?'article':'website','locale'=>$lang.'_EG','site_name'=>'Green Life Expo'] as $field=>$value) {
            $head .= '<meta property="og:'.$field.'" content="'.e($value).'">';
        }
        foreach (['title'=>$title,'description'=>$description,'image'=>$image,'card'=>'summary'] as $field=>$value) {
            $head .= '<meta name="twitter:'.$field.'" content="'.e($value).'">';
        }
        $head .= '<script type="application/ld+json" id="public-schema">'.$schema.'</script>';
        $html = CmsHtml::sanitize($body);
        if ($ar) {
            $html = preg_replace('~href="/(?!(?:ar|api|ERP|storage|portal|admin)(?:/|"))~','href="/ar/',$html);
        }
        $next = $this->nextLinks($key, $suffix, $html);
        $anchors = match ($key) {
            'sectors'=>['natural-food','herbs-spices','natural-beauty','botanical-oils','everyday-products','home-interiors'],
            'visitors'=>['explore','trade-buyers','prepare','schedule'],
            'exhibitors'=>['fit','goals','packages','enquire','prepare','floor-plan','questions'],
            default=>[],
        };
        $contents = [];
        $html = preg_replace_callback('~<h2>(.*?)</h2>~s', function(array $match) use (&$contents,$anchors): string {
            $index = count($contents);
            $id = $anchors[$index] ?? 'section-'.($index+1);
            $contents[$id] = strip_tags($match[1]);
            return '<h2 id="'.$id.'">'.$match[1].'</h2>';
        }, $html);
        $html = preg_replace('~<p><strong>([^<]+[?؟])</strong></p>\s*<p>(.*?)</p>~s','<details><summary>$1</summary><p>$2</p></details>', $html);
        $html = preg_replace('~<p><a ([^>]+)>([^<]+)</a></p>~','<a class="guide-action" $1>$2</a>', $html);
        $parts = preg_split('~(?=<h2 id=)~', $html, 2);
        $intro = $parts[0];
        $html = $parts[1] ?? '';
        if ($path === '/') {
            // Keep the long-form sections in the response, with their original anchor targets.
            $html = preg_replace_callback('~<h2 id="(section-[23])">(.*?)</h2>(.*?)(?=<h2 id=|$)~s',
                fn ($m) => !in_array(substr_count($m[3], '<h3>'), [4, 6], true) ? $m[0] : '<details id="'.$m[1].'"><summary>'.$m[2].'</summary>'.$m[3].'</details>', $html);
        }
        $cards = $path === '/blog' ? $this->published()->get(['slug','title','title_ar','excerpt','excerpt_ar','category','category_ar','published_date','author','author_ar','content','content_ar']) : [];
        $main = view('editorial',compact('crumbs','next','ar','key','post','heading','intro','html','contents','prefix','suffix','cards','path'))->render();
        $template = base_path('../dist/index.html');
        if (!is_file($template)) {
            $template = resource_path('views/document-shell.html');
        }
        if (!is_file($template)) {
            return response('Build required',503,['X-Robots-Tag'=>'noindex']);
        }
        $shell = file_get_contents($template);
        $shell = preg_replace('~<html\b[^>]*>~','<html lang="'.$lang.'" dir="'.($ar?'rtl':'ltr').'">',$shell,1);
        $shell = preg_replace('~<title>.*?</title>|<meta (?:name="description"|property="og:[^"]+")[^>]*>~s','',$shell);
        $shell = str_replace(['SPACE Organizing','</head>','<div id="root"></div>'],['Space for Organizing',$head.'</head>','<div id="root"></div>'.$main],$shell);
        return response($shell,200,['Cache-Control'=>'no-store, max-age=0']);
    }
}
