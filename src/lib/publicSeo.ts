export const origin = 'https://greenlife-expo.com';
// Public logo at release time. Prefer newer branding from the CMS after initialization.
export const shareLogo = origin + '/storage/premium_logos/4460ee74-68cf-4d25-b97f-fe855d27ddba.png';
export const pages: Record<string, [string,string,string,string]> = {
  '/': [
    "Green Life Expo - Egypt's Leading Go Green & Healthy Living Expo",
    "Join Egypt's premier green living exhibition. Discover organic products, sustainable solutions, and healthy lifestyles at Green Life Expo.",
    'جرين لايف إكسبو مصر | الحياة الصحية والمستدامة',
    'اكتشف المنتجات العضوية والحلول المستدامة في معرض جرين لايف إكسبو بمصر. تعرّف على قطاعات المعرض وخطّط لزيارتك أو استفسر عن المشاركة كعارض.'
  ],
  '/about': [
    'About Green Life Expo | Sustainable Living in Egypt',
    'Learn how Green Life Expo brings businesses, buyers and visitors together around sustainable products, organic food and healthier lifestyles in Egypt.',
    'عن جرين لايف إكسبو | الحياة المستدامة في مصر',
    'تعرّف على أهداف معرض جرين لايف إكسبو وكيف يجمع الشركات والمشترين والزوار المهتمين بالمنتجات المستدامة والأغذية العضوية والحياة الصحية.'
  ],
  '/exhibitors': [
    'Exhibit at Green Life Expo Egypt | Booth Enquiries',
    'Explore exhibiting options for your brand at Green Life Expo. Find out how to present your products, meet buyers and enquire about booth space.',
    'شارك كعارض في جرين لايف إكسبو مصر | استفسارات الأجنحة',
    'استكشف خيارات عرض منتجاتك في جرين لايف إكسبو وتعرّف على فرص لقاء المشترين وكيفية الاستفسار عن مساحة جناح لشركتك.'
  ],
  '/sponsors': [
    'Sponsorship Opportunities | Green Life Expo Egypt',
    'Explore sponsorship options at Green Life Expo in Egypt and contact the organizers to discuss partnership opportunities and visibility for your brand.',
    'فرص الرعاية والشراكة | جرين لايف إكسبو مصر',
    'تعرّف على خيارات رعاية معرض جرين لايف إكسبو في مصر وتواصل مع المنظمين لمناقشة فرص الشراكة وإبراز علامتك التجارية.'
  ],
  '/sectors': [
    'Exhibition Sectors & Product Categories | Green Life Expo',
    'Explore the Green Life Expo sectors, from organic food and beverages to sustainable living. Find product categories relevant to your business or visit.',
    'قطاعات المعرض وفئات المنتجات | جرين لايف إكسبو',
    'استكشف قطاعات جرين لايف إكسبو من الأغذية والمشروبات العضوية إلى منتجات الحياة المستدامة وحدد الفئات التي تهمك قبل الزيارة.'
  ],
  '/content': [
    'Talks & Educational Program | Green Life Expo Egypt',
    'Explore Green Life Expo talks and learning topics on healthy living and sustainability. Check the program for published sessions and updates.',
    'الندوات والبرنامج التعليمي | جرين لايف إكسبو مصر',
    'اطّلع على موضوعات الندوات والبرنامج التعليمي حول الصحة والاستدامة في جرين لايف إكسبو وتابع ما يُعلن من جلسات وتحديثات.'
  ],
  '/visitors': [
    'Plan Your Visit | Green Life Expo Egypt',
    'Find visitor information for Green Life Expo in Egypt. Check registration availability, explore exhibition highlights and prepare for your visit.',
    'خطط لزيارتك | جرين لايف إكسبو مصر',
    'اطّلع على معلومات زيارة جرين لايف إكسبو في مصر وتحقق من إتاحة التسجيل واستكشف أبرز الأنشطة استعدادًا لزيارتك.'
  ],
  '/contact': [
    'Contact the Organizers | Green Life Expo Egypt',
    'Reach the Green Life Expo team for questions about exhibiting, sponsorship, business participation or visiting the exhibition in Egypt.',
    'تواصل مع منظمي المعرض | جرين لايف إكسبو مصر',
    'تواصل مع فريق جرين لايف إكسبو للاستفسار عن حجز الأجنحة والرعاية والمشاركة التجارية أو زيارة المعرض في مصر.'
  ],
  '/blog': [
    'Green Living Blog & Exhibition News | Green Life Expo',
    'Follow Green Life Expo updates and read articles about sustainable living, organic products and healthy lifestyle choices in Egypt.',
    'مدونة الحياة الخضراء وأخبار المعرض | جرين لايف إكسبو',
    'تابع أخبار جرين لايف إكسبو واقرأ مقالات حول الحياة المستدامة والمنتجات العضوية والخيارات الصحية في مصر.'
  ]
};

export function publicSeo(path: string, ar = false, image = shareLogo) {
  if (!Object.prototype.hasOwnProperty.call(pages, path)) return null;
  const entry = pages[path];
  const name = entry[ar ? 2 : 0];
  const description = entry[ar ? 3 : 1];
  const url = origin + path;
  const site = origin + '/#website';
  const organizer = origin + '/#organizer';
  const lang = ar ? 'ar' : 'en';
  const crumbs = [{ '@type':'ListItem', position:1, name: 'Green Life Expo', item:origin + '/' }];
  if (path !== '/') crumbs.push({'@type':'ListItem', position:2, name:name.split(' | ')[0], item:url});
  const graph = {
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'Organization','@id':organizer,name:'SPACE Organizing'},
      {'@type':'WebSite','@id':site,url:origin+'/',name:'Green Life Expo',publisher:{'@id':organizer},inLanguage:['en','ar']},
      {'@type':path==='/about'?'AboutPage':path==='/contact'?'ContactPage':path==='/blog'?'CollectionPage':'WebPage',
        '@id':url+'#page',url,name,description,image,inLanguage:lang,isPartOf:{'@id':site},
        ...(path==='/'?{}:{breadcrumb:{'@type':'BreadcrumbList',itemListElement:crumbs}})}
    ]
  };
  return {name, description, url, image, graph, locale:ar?'ar_EG':'en_EG'};
}
