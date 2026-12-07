<?php
namespace Tests\Feature;
use App\Services\{VisitorTicketDelivery,IntakePayload};
use App\Mail\VisitorTicketMail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\{DB,Crypt,Http,Mail};
use Illuminate\Support\Str;
use Tests\TestCase;

class VisitorTicketTest extends TestCase
{
    use RefreshDatabase;
    private string $id;private string $receipt;private array $payload;
    protected function setUp(): void
    {
        parent::setUp();config(['intake.enabled'=>true,'intake.exhibition_id'=>42,'intake.site'=>'green-life-expo','intake.key'=>str_repeat('k',40),'intake.peer_url'=>'https://erp.example.test',
            'visitor_tickets.enabled'=>true,'visitor_tickets.delivery_enabled'=>true,'visitor_tickets.templates_approved'=>true,
            'participant_onboarding.sandbox'=>true,'participant_onboarding.mailer'=>'array','participant_onboarding.from_address'=>'notifications@greenlife-expo.com','participant_onboarding.website_origin'=>'https://greenlife.example.test']);
        $this->id=(string)Str::uuid();$this->receipt=bin2hex(random_bytes(32));$this->payload=['name'=>'Synthetic زائر','email'=>'synthetic@example.test','country'=>'Egypt','language'=>'ar','visit_date'=>'2027-01-02'];
        DB::table('public_submissions')->insert(['id'=>$this->id,'idempotency_key'=>(string)Str::uuid(),'payload_hash'=>str_repeat('0',64),'site'=>'green-life-expo','exhibition_id'=>42,'type'=>'visitor','source_form'=>'visitor',
            'payload'=>Crypt::encryptString(json_encode($this->payload)),'registration_status'=>'registered','visitor_registration_version'=>1,'submitted_at'=>now(),
            'receipt_hash'=>hash('sha256',$this->receipt),'receipt_expires_at'=>now()->addDays(90),'visitor_recovery_hash'=>hash_hmac('sha256','synthetic@example.test',config('app.key')),'created_at'=>now(),'updated_at'=>now()]);
        Http::preventStrayRequests();Http::fake(['https://erp.example.test/*'=>fn()=>Http::response(['ticket_id'=>(string)Str::uuid(),'exhibition_id'=>42,'credential'=>'GLV1.synthetic-secret','qr_svg'=>'<svg xmlns="http://www.w3.org/2000/svg"></svg>',
            'event_name'=>'Synthetic معرض','visit_date'=>'2027-01-02','timezone'=>'Africa/Cairo','expires_at'=>'2027-01-02T21:59:59Z','delivery_allowed'=>true,'attendance_created'=>false])]);
    }
    private function registrationPost(string $action,array $changes=[])
    {return $this->postJson('/api/registrations/'.$action,['id'=>$this->id,'token'=>$this->receipt,...$changes]);}
    public function test_receipt_authorizes_only_its_ticket_and_never_exposes_raw_qr_text(): void
    {
        $r=$this->registrationPost('ticket')->assertOk()->assertJsonPath('data.exhibition_id',42)->assertJsonMissingPath('data.credential');
        $this->assertStringNotContainsString('GLV1.synthetic-secret',$r->getContent());
        $this->registrationPost('ticket',['token'=>str_repeat('0',64)])->assertNotFound();
        $this->registrationPost('ticket',['id'=>(string)Str::uuid()])->assertNotFound();
        $this->assertDatabaseCount('visitor_ticket_deliveries',0);
    }
    public function test_email_intent_is_durable_idempotent_and_smtp_acceptance_is_not_recipient_delivery(): void
    {
        Mail::fake();$request=(string)Str::uuid();$this->registrationPost('ticket-resend',['request_id'=>$request])->assertStatus(202)->assertJsonPath('data.delivery_status','pending');
        $this->registrationPost('ticket-resend',['request_id'=>$request])->assertStatus(202)->assertJsonPath('data.delivery_status','pending');$this->assertDatabaseCount('visitor_ticket_deliveries',1);
        $row=DB::table('visitor_ticket_deliveries')->first();$key=Crypt::decryptString($row->encrypted_key);$this->assertSame(hash('sha256',$key),$row->token_hash);
        $result=app(VisitorTicketDelivery::class)->deliver();$this->assertSame(1,$result['sandbox_accepted']);$this->assertSame(0,$result['smtp_accepted']);
        Mail::assertSent(VisitorTicketMail::class,1);app(VisitorTicketDelivery::class)->deliver();Mail::assertSent(VisitorTicketMail::class,1);
        $this->assertNull(DB::table('visitor_ticket_deliveries')->first()->encrypted_key);
        $this->postJson('/api/registrations/ticket-access',['ticket_key'=>$key])->assertOk();
        $this->postJson('/api/registrations/ticket-access',['ticket_key'=>str_repeat('0',64)])->assertNotFound();
    }
    public function test_automatic_delivery_refuses_records_older_than_explicit_event_approval(): void
    {
        Mail::fake();$row=DB::table('public_submissions')->find($this->id);app(VisitorTicketDelivery::class)->enqueue($row,(string)Str::uuid(),true);
        $r=app(VisitorTicketDelivery::class)->deliver();$this->assertSame(1,$r['cancelled']);Mail::assertNothingSent();
    }

    public function test_recovery_does_not_reveal_which_email_is_registered(): void
    {
        $one=$this->postJson('/api/registrations/ticket-recovery',['email'=>'synthetic@example.test'])->assertStatus(202)->json();
        $two=$this->postJson('/api/registrations/ticket-recovery',['email'=>'not-registered@example.test'])->assertStatus(202)->json();$this->assertSame($one,$two);$this->assertDatabaseCount('visitor_ticket_deliveries',1);
    }
    public function test_cancellation_withdrawal_expired_access_and_redaction_block_ticket_access(): void
    {
        $row=DB::table('public_submissions')->find($this->id);app(VisitorTicketDelivery::class)->enqueue($row,(string)Str::uuid());
        $link=DB::table('visitor_ticket_deliveries')->first();$key=Crypt::decryptString($link->encrypted_key);
        DB::table('visitor_ticket_deliveries')->update(['state'=>'sandbox_accepted','expires_at'=>now()->subSecond()]);$this->postJson('/api/registrations/ticket-access',['ticket_key'=>$key])->assertNotFound();
        DB::table('public_submissions')->update(['withdrawn_at'=>now(),'registration_status'=>'withdrawn']);$this->registrationPost('ticket')->assertNotFound();
        $result=app(VisitorTicketDelivery::class)->deliver();$this->assertSame(0,$result['sandbox_accepted']);
    }
    public function test_unverified_mail_log_fallback_and_disabled_feature_never_send(): void
    {
        config(['participant_onboarding.sandbox'=>false,'participant_onboarding.mailer'=>'log']);Mail::fake();
        $this->registrationPost('ticket-resend',['request_id'=>(string)Str::uuid()])->assertStatus(202)->assertJsonPath('data.delivery_status','unavailable');
        $this->assertFalse(app(VisitorTicketDelivery::class)->ready());app(VisitorTicketDelivery::class)->deliver();Mail::assertNothingSent();
        config(['visitor_tickets.enabled'=>false]);$this->registrationPost('ticket')->assertNotFound();$this->assertDatabaseCount('visitor_ticket_deliveries',0);
    }
    public function test_template_is_bilingual_escaped_and_uses_private_fragment_links_without_tracking(): void
    {
        foreach(['ar','en']as$locale){$html=(new VisitorTicketMail(['locale'=>$locale,'event'=>'<script>bad</script>','date'=>'2027-01-02','timezone'=>'Africa/Cairo','url'=>'https://greenlife.example.test/#/visitor-ticket/'.str_repeat('a',64)]))->render();
            $this->assertStringContainsString('تذكرة زيارة',$html);$this->assertStringContainsString('Your private visitor ticket',$html);$this->assertStringNotContainsString('<script>',$html);$this->assertStringNotContainsString('<img',$html);$this->assertStringContainsString('/#/visitor-ticket/',$html);}
    }
    public function test_uncertain_send_is_never_automatically_retried_and_preparation_lease_recovers(): void
    {
        $row=DB::table('public_submissions')->find($this->id);app(VisitorTicketDelivery::class)->enqueue($row,(string)Str::uuid());
        DB::table('visitor_ticket_deliveries')->update(['state'=>'sending','lease_until'=>now()->subMinute()]);Mail::fake();app(VisitorTicketDelivery::class)->deliver();Mail::assertNothingSent();$this->assertDatabaseHas('visitor_ticket_deliveries',['state'=>'uncertain','encrypted_key'=>null]);
    }
}
