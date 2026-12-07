<?php

use App\Http\Controllers\CmsGatewayController;
use App\Http\Middleware\AuthenticateCmsDelegation;
use Illuminate\Support\Facades\Route;
Route::post('internal/participant-portal/media/read',[\App\Http\Controllers\PortalMediaDelegationController::class,'read'])->middleware('throttle:30,1,portal-media-delegation');

Route::post('internal/cms/{site}/{resource}', [CmsGatewayController::class, 'handle'])
    ->middleware([AuthenticateCmsDelegation::class, 'throttle:900,1,cms-delegation']);

Route::prefix('internal/intake')->middleware([\App\Http\Middleware\AuthenticateIntake::class,'throttle:60,1,intake-service'])->group(function(){
    $c=\App\Http\Controllers\IntakeDeliveryController::class;
    Route::post('monitor',[$c,'monitor']);Route::post('replay',[$c,'replay']);Route::post('manifest',[$c,'manifest']);
});

// Dedicated bounded gate traffic; retain the authenticated intake nonce boundary.
Route::post('internal/intake/visitor-proof',[\App\Http\Controllers\VisitorTicketController::class,'proof'])
    ->middleware([\App\Http\Middleware\AuthenticateIntake::class,'throttle:600,1,visitor-proof-service']);
