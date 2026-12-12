<?php

namespace Tests\Feature;

use Illuminate\Support\Str;
use Tests\TestCase;

final class ExhibitorConsentTest extends TestCase
{
    public function test_exhibitor_request_cannot_opt_in_to_promotions(): void
    {
        config(['intake.enabled' => true]);
        $this->postJson('/api/registrations/submit', [
            'type' => 'exhibitor',
            'started_at' => time() - 10,
            'idempotency_key' => (string) Str::uuid(),
            'payload' => ['marketing_consent' => true],
        ])->assertStatus(422)->assertJsonPath('message', 'Marketing consent is not supported for exhibitor enquiries.');
    }
}
