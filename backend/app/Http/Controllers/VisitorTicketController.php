<?php
namespace App\Http\Controllers;
use App\Services\{IntakePayload,IntakeTransport,VisitorTicketDelivery};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Crypt,DB,RateLimiter};
use Illuminate\Support\Str;

class VisitorTicketController extends Controller
{
    public function valid(object $row): bool
    {return config('visitor_tickets.enabled')&&$row->type==='visitor'&&!$row->historical&&!$row->withdrawn_at&&!$row->redacted_at
        &&(int)$row->visitor_registration_version===1&&$row->registration_status==='registered';}
    private function ticket(object $row)
    {
        abort_unless($this->valid($row),404,'Ticket unavailable.');
        $ticket=app(IntakeTransport::class)->send('ticket',['source_id'=>$row->id]);
        abort_unless(($ticket['exhibition_id']??null)===(int)$row->exhibition_id,503);
        unset($ticket['credential']); // Only the QR image is returned to its receipt holder.
        return response()->json(['data'=>$ticket])->header('Cache-Control','private, no-store')->header('Referrer-Policy','no-referrer')->header('X-Content-Type-Options','nosniff');
    }
    public function receipt(Request $r) {return $this->ticket(app(PublicRegistrationController::class)->receipt($r));}
    public function access(Request $r)
    {
        $v=$r->validate(['ticket_key'=>['required','regex:/^[a-f0-9]{64}$/D']]);
        $link=DB::table('visitor_ticket_deliveries')->where('token_hash',hash('sha256',$v['ticket_key']))->first();
        abort_unless($link&&in_array($link->state,['smtp_accepted','sandbox_accepted'],true)&&now()->lt($link->expires_at),404,'Ticket access expired or unavailable.');
        return $this->ticket(DB::table('public_submissions')->where('id',$link->submission_id)->where('site',config('intake.site'))->where('exhibition_id',config('intake.exhibition_id'))->firstOrFail());
    }
    public function resend(Request $r)
    {
        $row=app(PublicRegistrationController::class)->receipt($r);abort_unless($this->valid($row),404);
        $v=$r->validate(['request_id'=>'required|uuid']);$out=app(VisitorTicketDelivery::class)->enqueue($row,$v['request_id']);
        return response()->json(['data'=>['delivery_status'=>$out,'message'=>'Delivery request recorded; recipient delivery is not yet confirmed.']],202)->header('Cache-Control','no-store');
    }
    public function recover(Request $r)
    {
        $v=$r->validate(['email'=>'required|email|max:254']);$email=mb_strtolower(trim($v['email']));
        $key='visitor-ticket-recovery:'.hash_hmac('sha256',$email,config('app.key'));
        if(!RateLimiter::tooManyAttempts($key,3)){
            RateLimiter::hit($key,3600);
            if(config('visitor_tickets.enabled')&&config('visitor_tickets.delivery_enabled')){
                $rows=DB::table('public_submissions')->where('site',config('intake.site'))->where('exhibition_id',config('intake.exhibition_id'))->where('type','visitor')
                    ->where('visitor_recovery_hash',hash_hmac('sha256',$email,config('app.key')))
                    ->whereNull('withdrawn_at')->whereNull('redacted_at')->where('historical',false)->where('registration_status','registered')->orderByDesc('created_at')->limit(5)->get();
                foreach($rows as$row){$p=json_decode(Crypt::decryptString($row->payload),true,32,JSON_THROW_ON_ERROR);if(mb_strtolower(trim($p['email']??''))===$email){app(VisitorTicketDelivery::class)->enqueue($row,(string)Str::uuid());break;}}
            }
        }
        return response()->json(['data'=>['message'=>'If an eligible registration exists and approved email delivery is available, a private ticket-access link will be requested.']],202)->header('Cache-Control','no-store');
    }
    public function proof(Request $r): array
    {
        abort_unless(config('visitor_tickets.enabled'),503);
        $v=$r->validate(['source_id'=>'required|uuid']);$row=DB::table('public_submissions')->where('id',$v['source_id'])->where('site',config('intake.site'))->where('exhibition_id',config('intake.exhibition_id'))->firstOrFail();
        $p=json_decode(Crypt::decryptString($row->payload),true,32,JSON_THROW_ON_ERROR);
        return ['source_id'=>$row->id,'site'=>$row->site,'exhibition_id'=>(int)$row->exhibition_id,'source_hash'=>IntakePayload::hash($p),
            'eligible'=>$this->valid($row),'visit_date'=>$p['visit_date']??null];
    }
}
