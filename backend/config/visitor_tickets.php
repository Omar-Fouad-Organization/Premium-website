<?php
return [
    'enabled'=>(bool)env('VISITOR_TICKETS_ENABLED',false),
    'delivery_enabled'=>(bool)env('VISITOR_TICKET_DELIVERY_ENABLED',false),
    'mail_verified'=>(bool)env('VISITOR_TICKET_MAIL_VERIFIED',false),
    'templates_approved'=>(bool)env('VISITOR_TICKET_TEMPLATES_APPROVED',false),
];
