<?php
// Run against the built website on loopback, or pass --live for a read-only production crawl.
if (PHP_SAPI !== 'cli') exit(1);
$origin = 'https://greenlife-expo.com';
$base = ($argv[1] ?? '') === '--live' ? $origin : 'http://127.0.0.1:35711';
$map = simplexml_load_string(file_get_contents($base.'/sitemap.xml'));
$pages = $links = $errors = [];
if (!$map || !count($map->url)) throw new RuntimeException('Empty sitemap');
foreach ($map->url as $entry) {
    $path = parse_url((string)$entry->loc, PHP_URL_PATH);
    if ($origin.$path !== (string)$entry->loc || isset($pages[$path])) throw new RuntimeException('Invalid sitemap entry');
    $body = file_get_contents($base.$path, false, stream_context_create(['http'=>['follow_location'=>0]]));
    if (!$body || !str_contains($http_response_header[0], ' 200 ') || stripos(implode(' ', $http_response_header), 'noindex') !== false) {
        throw new RuntimeException("Unusable page $path");
    }
    $doc = new DOMDocument();
    @$doc->loadHTML('<?xml encoding="utf-8" ?>'.$body, LIBXML_NONET);
    $xp = new DOMXPath($doc);
    if ($xp->evaluate('string(//link[@rel="canonical"]/@href)') !== $origin.$path) $errors[] = "Canonical $path";
    $pages[$path] = [];
    foreach ($xp->query('//*[@id]') as $node) $pages[$path][] = $node->getAttribute('id');
    $links[$path] = [];
    foreach ($xp->query('//a[@href]') as $anchor) {
        $url = $anchor->getAttribute('href');
        if (str_starts_with($url, $origin.'/')) $url = substr($url, strlen($origin));
        if (str_starts_with($url, '#')) $url = $path.$url;
        if (str_starts_with($url, '/')) $links[$path][] = $url;
    }
}
$edges = [];
foreach ($links as $from=>$urls) {
    foreach ($urls as $url) {
        $to = parse_url($url, PHP_URL_PATH);
        $id = parse_url($url, PHP_URL_FRAGMENT);
        if (preg_match('~^/(ar/)?(floor-plan|register/(visitor|buyer))$~',$to)) continue;
        if (!isset($pages[$to]) || ($id && !in_array($id,$pages[$to],true))) $errors[] = "$from -> $url";
        if (str_starts_with($from,'/ar/') !== str_starts_with($to,'/ar/')) $errors[] = "Locale mismatch $from -> $to";
        if ($from !== $to) $edges[$from][$to] = true;
    }
}
$depth = ['/'=>0, '/ar/'=>0];
$queue = array_keys($depth);
while ($queue) {
    $from = array_shift($queue);
    foreach ($edges[$from] ?? [] as $to=>$_) {
        if (!isset($depth[$to])) {
            $depth[$to] = $depth[$from]+1;
            $queue[] = $to;
        }
    }
}
foreach ($pages as $path=>$_) {
    if (!isset($depth[$path])) $errors[] = "Unreachable $path";
}
echo json_encode(['pages'=>count($pages),'distinct_edges'=>array_sum(array_map('count',$edges)),
    'max_depth'=>max($depth),'errors'=>$errors],JSON_UNESCAPED_SLASHES),PHP_EOL;
exit($errors ? 1 : 0);
