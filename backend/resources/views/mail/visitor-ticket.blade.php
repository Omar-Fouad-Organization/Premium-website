<!doctype html>
<html lang="{{ $ticket['locale'] }}" dir="{{ $ticket['locale']==='ar'?'rtl':'ltr' }}"><head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;line-height:1.7">
<h1>Green Life Expo</h1>
<section lang="ar" dir="rtl"><h2>تذكرة زيارة خاصة</h2><p>تم اعتماد تسجيل الزيارة للمعرض والتاريخ المحددين أدناه. افتح الرابط الخاص لعرض رمز الدخول. لا تشاركه مع الآخرين.</p>
<p>المعرض: {{ $ticket['event'] }} — تاريخ الزيارة: {{ $ticket['date'] }} ({{ $ticket['timezone'] }})</p>
<p><a href="{{ $ticket['url'] }}" rel="noreferrer">عرض التذكرة الخاصة</a></p>
<p>الرابط صالح لمدة ٤٨ ساعة كحد أقصى. إصدار التذكرة لا يعني تسجيل الحضور الفعلي. يتم التحقق عند البوابة عبر الإنترنت؛ وقد يطلب الموظف إثبات الهوية طبقاً لسياسة المنظم.</p></section>
<section lang="en" dir="ltr"><h2>Your private visitor ticket</h2><p>Your visitor registration is accepted for the exhibition and visit date below. Open your private link to display the admission QR. Do not share it.</p>
<p>Exhibition: {{ $ticket['event'] }} — Visit date: {{ $ticket['date'] }} ({{ $ticket['timezone'] }})</p>
<p><a href="{{ $ticket['url'] }}" rel="noreferrer">View your private ticket</a></p>
<p>This link expires within 48 hours. Ticket issuance is not physical attendance. Online verification is required at the gate; staff may request identity evidence under the organizer's policy.</p></section>
</body></html>
