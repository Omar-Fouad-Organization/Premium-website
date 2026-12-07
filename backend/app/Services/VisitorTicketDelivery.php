<?php
namespace App\Services;
use App\Mail\VisitorTicketMail;
use Illuminate\Support\Facades\{Crypt,DB,Mail};
use Illuminate\Support\Str;

class VisitorTicketDelivery
{
    public function ready(): bool
    {
        if(!config('visitor_tickets.enabled')||!config('visitor_tickets.delivery_enabled')||!config('visitor_tickets.templates_approved'))return false;
        $sandbox=app(PortalOnboardingGate::class)->sandbox();$mailer=config('mail.mailers.'.config('participant_onboarding.mailer'),[]);
        if($sandbox)return ($mailer['transport']??'')==='array';
        $from=(string)config('participant_onboarding.from_address');
        return config('visitor_tickets.mail_verified')&&config('participant_onboarding.live_mail_authorized')&&config('participant_onboarding.sender_approved')
            &&config('participant_onboarding.tracking_disabled_approved')&&filter_var($from,FILTER_VALIDATE_EMAIL)&&str_ends_with(strtolower($from),'@greenlife-expo.com')
            &&($mailer['transport']??'')==='smtp'&&empty($mailer['url'])&&!empty($mailer['host'])&&!empty($mailer['username'])&&!empty($mailer['password'])
            &&(($mailer['scheme']??'')==='smtps'||(($mailer['scheme']??'')==='smtp'&&($mailer['require_tls']??false)===true&&($mailer['auto_tls']??true)===true))
            &&($mailer['verify_peer']??true)===true&&($mailer['verify_peer_name']??true)===true&&($mailer['allow_self_signed']??false)===false
            &&!config('app.debug')&&in_array(config('cache.default'),['database','redis','memcached'],true);
    }
    public function enqueue(object $row,string $requestId,bool $initial=false): string
    {
        if(!$this->ready())return 'unavailable';
        return DB::transaction(function()use($row,$requestId,$initial){
            $row=DB::table('public_submissions')->where('id',$row->id)->lockForUpdate()->firstOrFail();
            if(!app(\App\Http\Controllers\VisitorTicketController::class)->valid($row))return 'unavailable';
            $prior=DB::table('visitor_ticket_deliveries')->where('idempotency_key',$requestId)->first();
            if($prior){abort_unless($prior->submission_id===$row->id,409);return $prior->state;}
            if($initial&&DB::table('visitor_ticket_deliveries')->where('initial_submission_id',$row->id)->exists())return 'already_requested';
            if(DB::table('visitor_ticket_deliveries')->where('submission_id',$row->id)->where('created_at','>',now()->subMinutes(15))->exists())return 'already_requested';
            if(DB::table('visitor_ticket_deliveries')->where('submission_id',$row->id)->where('created_at','>',now()->subDay())->count()>=3)return 'rate_limited';
            $p=json_decode(Crypt::decryptString($row->payload),true,32,JSON_THROW_ON_ERROR);$key=bin2hex(random_bytes(32));
            DB::table('visitor_ticket_deliveries')->insert(['id'=>(string)Str::uuid(),'submission_id'=>$row->id,'initial_submission_id'=>$initial?$row->id:null,'idempotency_key'=>$requestId,
                'token_hash'=>hash('sha256',$key),'encrypted_key'=>Crypt::encryptString($key),'locale'=>($p['language']??'en')==='ar'?'ar':'en',
                'expires_at'=>now()->addHours(48),'next_attempt_at'=>now(),'created_at'=>now(),'updated_at'=>now()]);return 'pending';
        },3);
    }
    public function deliver(int $limit=20): array
    {
        $counts=['smtp_accepted'=>0,'sandbox_accepted'=>0,'pending'=>0,'uncertain'=>0,'cancelled'=>0];
        if(!$this->ready())return $counts+['available'=>false];
        for($i=0;$i<min(max($limit,1),50);$i++){
            $row=DB::transaction(function(){
                DB::table('visitor_ticket_deliveries')->where('state','preparing')->where('lease_until','<',now())->where('attempts','<',5)->update(['state'=>'pending','next_attempt_at'=>now(),'lease_until'=>null,'updated_at'=>now()]);
                DB::table('visitor_ticket_deliveries')->where('state','preparing')->where('lease_until','<',now())->where('attempts','>=',5)->update(['state'=>'cancelled','encrypted_key'=>null,'last_error'=>'preparation_retries_exhausted','updated_at'=>now()]);
                DB::table('visitor_ticket_deliveries')->where('state','sending')->where('lease_until','<',now())->update(['state'=>'uncertain','encrypted_key'=>null,'last_error'=>'lease_expired_no_automatic_resend','updated_at'=>now()]);
                $r=DB::table('visitor_ticket_deliveries')->where('state','pending')->where('next_attempt_at','<=',now())->orderBy('created_at')->lock('for update skip locked')->first();
                if(!$r)return null;
                DB::table('visitor_ticket_deliveries')->where('id',$r->id)->update(['state'=>'preparing','attempts'=>$r->attempts+1,'lease_until'=>now()->addMinutes(2),'updated_at'=>now()]);return $r;
            });if(!$row)break;
            try{
                $registration=DB::table('public_submissions')->find($row->submission_id);
                if(!$registration||!app(\App\Http\Controllers\VisitorTicketController::class)->valid($registration)||now()->gte($row->expires_at)){$this->finish($row->id,'cancelled');$counts['cancelled']++;continue;}
                $ticket=app(IntakeTransport::class)->send('ticket',['source_id'=>$row->submission_id]);
                if(($ticket['delivery_allowed']??false)!==true||($row->initial_submission_id&&($ticket['automatic_delivery_allowed']??false)!==true)){$this->finish($row->id,'cancelled');$counts['cancelled']++;continue;}
                $origin=rtrim((string)config('participant_onboarding.website_origin'),'/');$parts=parse_url($origin);
                abort_unless($parts&&empty($parts['user'])&&empty($parts['pass'])&&empty($parts['path'])&&empty($parts['query'])&&empty($parts['fragment'])
                    &&(($parts['scheme']??'')==='https'||(app(PortalOnboardingGate::class)->sandbox()&&($parts['scheme']??'')==='http'&&in_array($parts['host'],['127.0.0.1','localhost'],true))),503);
                $p=json_decode(Crypt::decryptString($registration->payload),true,32,JSON_THROW_ON_ERROR);
                $key=Crypt::decryptString($row->encrypted_key);abort_unless(hash_equals($row->token_hash,hash('sha256',$key)),503);
                $message=['locale'=>$row->locale,'event'=>$ticket['event_name'],'date'=>$ticket['visit_date'],'timezone'=>$ticket['timezone'],'url'=>$origin.'/#/visitor-ticket/'.$key];
                if(!$this->ready()||!app(\App\Http\Controllers\VisitorTicketController::class)->valid(DB::table('public_submissions')->find($row->submission_id))){$this->finish($row->id,'cancelled');$counts['cancelled']++;continue;}
                DB::table('visitor_ticket_deliveries')->where('id',$row->id)->update(['state'=>'sending','updated_at'=>now()]);
            }catch(\Throwable){
                $state=$row->attempts>=4?'cancelled':'pending';DB::table('visitor_ticket_deliveries')->where('id',$row->id)->update(['state'=>$state,'next_attempt_at'=>now()->addSeconds(min(1800,30*(2**$row->attempts))),'lease_until'=>null,'last_error'=>'preparation_unavailable','encrypted_key'=>$state==='cancelled'?null:$row->encrypted_key,'updated_at'=>now()]);$counts[$state]++;continue;
            }
            try{
                $sent=Mail::mailer(config('participant_onboarding.mailer'))->to($p['email'])->send(new VisitorTicketMail($message));
                $sandbox=app(PortalOnboardingGate::class)->sandbox();if(!$sandbox&&!$sent)throw new \RuntimeException('SMTP acceptance unknown');
                $state=$sandbox?'sandbox_accepted':'smtp_accepted';
                DB::table('visitor_ticket_deliveries')->where('id',$row->id)->where('state','sending')->update(['state'=>$state,'accepted_at'=>now(),'provider_reference'=>$sandbox?null:mb_substr($sent->getMessageId(),0,255),'encrypted_key'=>null,'lease_until'=>null,'last_error'=>null,'updated_at'=>now()]);$counts[$state]++;
            }catch(\Throwable){$this->finish($row->id,'uncertain');$counts['uncertain']++;}
        }return $counts+['available'=>true];
    }
    private function finish(string $id,string $state): void
    {DB::table('visitor_ticket_deliveries')->where('id',$id)->update(['state'=>$state,'encrypted_key'=>null,'lease_until'=>null,'updated_at'=>now()]);}
}
