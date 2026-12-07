<?php
namespace App\Mail;
use Illuminate\Mail\Mailable;
class VisitorTicketMail extends Mailable
{
    public function __construct(#[\SensitiveParameter] public array $ticketMessage) {}
    public function build(): self
    {
        return $this->from(config('participant_onboarding.from_address'),'Green Life Expo')
            ->subject($this->ticketMessage['locale']==='ar'?'رابط تذكرتك الخاصة — Green Life Expo':'Your private visitor ticket — Green Life Expo')
            ->view('mail.visitor-ticket',['ticket'=>$this->ticketMessage]);
    }
}
