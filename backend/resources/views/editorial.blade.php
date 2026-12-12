<main id="public-document" data-page="{{ $key }}" class="guide">
@if ($post)<article>@endif
<section class="guide-hero" @if ($path==='/') data-expo-intro @endif>
<div class="container-premium">
<div>
@if ($path==='/')<strong>{{ $ar?'جرين لايف إكسبو 2028':'GREEN LIFE EXPO 2028' }}</strong>@endif
@if ($crumbs)
<nav class="guide-trail" aria-label="{{ $ar?'مسار الصفحة':'Breadcrumb' }}">
@foreach ($crumbs as $crumb)
@if (!$loop->first)<span aria-hidden="true">/</span>@endif
@if ($loop->last)<span aria-current="page">{{ $crumb['name'] }}</span>
@else<a href="{{ parse_url($crumb['item'], PHP_URL_PATH) }}">{{ $crumb['name'] }}</a>@endif
@endforeach
</nav>
@endif
<h1>{{ $heading }}</h1>
@if ($post)
<p>{{ $post->{'author'.$suffix} }} · <time datetime="{{ gmdate('c',strtotime($post->published_date)) }}">{{ substr($post->published_date,0,10) }}</time></p>
@endif
{!! $intro !!}
</div>
@if ($path==='/')
<img width="800" height="600" fetchpriority="high" src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&amp;auto=format&amp;fit=crop&amp;q=80" srcset="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=480&amp;auto=format&amp;fit=crop&amp;q=80 480w, https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=768&amp;auto=format&amp;fit=crop&amp;q=80 768w, https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200&amp;auto=format&amp;fit=crop&amp;q=80 1200w, https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1600&amp;auto=format&amp;fit=crop&amp;q=80 1600w" sizes="(min-width: 1024px) 50vw, 100vw" alt="{{ $ar?'يدان تحملان نبتة صغيرة':'Hands holding a young plant' }}">
@endif
</div>
</section>
@if ($path==='/')<div id="home-choices"></div>@endif
<div class="guide-body">
@if(count($contents)>=4)
<nav aria-label="{{ $ar?'في هذه الصفحة':'On this page' }}">
@foreach ($contents as $id=>$label)<a href="#{{ $id }}">{{ $label }}</a>@endforeach
</nav>
@endif
{!! $html !!}
@if ($path==='/blog')
<div id="guide-search"></div>
<div class="guide-cards">
@foreach($cards as $card)
@if(preg_match('/^[a-z0-9-]+$/D',$card->slug) && trim($card->{'title'.$suffix} ?? '') && trim($card->{'content'.$suffix} ?? ''))
<article class="card-premium" data-category="{{ $card->{'category'.$suffix} }}">
<span>{{ $card->{'category'.$suffix} }}</span>
<h2><a href="{{ $prefix }}/blog/{{ $card->slug }}">{{ $card->{'title'.$suffix} }}</a></h2>
<p>{{ $card->{'excerpt'.$suffix} }}</p>
<small>{{ $card->{'author'.$suffix} }} · {{ substr($card->published_date,0,10) }}</small>
</article>
@endif
@endforeach
</div>
<p id="guide-empty" hidden>{{ $ar?'لا توجد مقالات مطابقة':'No matching articles' }}</p>
@elseif ($path==='/contact')
<section id="contact-form" class="card-premium"><h2>{{ $ar?'أرسل استفسارك':'Send an enquiry' }}</h2><div id="enquiry"></div></section>
@elseif ($path==='/visitors')
<div id="visitor-state" class="card-premium"></div>
@elseif ($path==='/exhibitors')
<div id="public-packages"></div>
@elseif ($path==='/sponsors')
<div id="public-sponsorships"></div>
@endif
@if ($next)
<nav class="guide-next" aria-label="{{ $ar?'صفحات ذات صلة':'Related pages' }}">
<strong>{{ $ar?'استكشف المزيد':'Explore more' }}</strong>
@foreach ($next as $destination=>$label)
<a href="{{ $prefix.$destination }}">{{ $label }}</a>
@endforeach
</nav>
@endif
</div>
@if ($post)</article>@endif
</main>
<div id="document-footer"></div>
