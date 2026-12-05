<?php

namespace Tests\Feature;

use App\Models\PortalUser;
use App\Services\{PortalEvidence, PortalEvidenceScanner};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{Crypt, DB, Http, Queue, Storage};
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ReadinessEvidenceTest extends TestCase
{
    use RefreshDatabase;

    private const Pdf = "%PDF-1.4\nSYNTHETIC private readiness document\n%%EOF";
    private array $scope = [];

    private function signIn(string $scan = 'clean'): void
    {
        Queue::fake();
        Storage::fake('participant_portal');
        $this->withCredentials();
        config(['participant_portal.enabled' => true, 'participant_portal.key' => str_repeat('p', 40),
            'participant_portal.peer_url' => 'http://127.0.0.1:9999', 'participant_portal.media_keys.primary' => str_repeat('m', 40),
            'participant_scanning.readiness_documents_enabled' => true]);
        $scanner = $this->mock(PortalEvidenceScanner::class);
        $scanner->shouldReceive('assertConfigured', 'assertAvailable')->andReturnNull();
        $scanner->shouldReceive('scan')->andReturn(['status' => $scan, 'reference' => $scan === 'clean' ? 'SYNTHETIC scan double' : null]);
        Http::fake(['http://127.0.0.1:9999/api/internal/participant-portal/identity-status' => fn () => Http::response(['active' => true])]);
        $user = new PortalUser(['name' => 'SYNTHETIC document owner', 'email' => 'document@example.test', 'password' => 'SyntheticDocument!2026']);
        $user->id = (string) Str::uuid();
        $user->email_verified_at = now();
        $user->active = true;
        $user->save();
        $response = $this->postJson('/api/portal/login', ['email' => $user->email, 'password' => 'SyntheticDocument!2026'])->assertOk();
        $this->withUnencryptedCookie('green_life_participant_session', $response->getCookie('green_life_participant_session', false)->getValue());
        $this->scope = ['identity_id' => $user->id, 'membership_id' => (string) Str::uuid(), 'participant_id' => 1,
            'exhibition_id' => 1, 'deal_id' => 1, 'client_id' => 1, 'booth_id' => 1,
            'requirement_id' => 1, 'requirement_version' => 1, 'result_version' => 0];
        Http::fake(function ($request) {
            $input = $request->data();
            if (str_ends_with($request->url(), 'identity-status')) {
                return Http::response(['active' => true]);
            }
            if (($input['operation'] ?? '') === 'readiness.upload') {
                return Http::response(['scope' => $this->scope]);
            }
            if (($input['operation'] ?? '') === 'readiness.submit') {
                return Http::response(['id' => 1, 'version' => 1, 'status' => 'submitted']);
            }
            return Http::response(['participant' => ['id' => ($input['membership_id'] ?? '') === $this->scope['membership_id'] ? 1 : 2],
                'capabilities' => ['view', 'profile.submit', 'evidence.read']]);
        });
    }

    private function upload(?string $raw = null, array $extra = []): \Illuminate\Testing\TestResponse
    {
        return $this->post('/api/portal/media', $extra + ['membership_id' => $this->scope['membership_id'], 'exhibition_id' => 1,
            'requirement_id' => 1, 'requirement_version' => 1, 'result_version' => 0, 'kind' => 'evidence',
            'file' => UploadedFile::fake()->createWithContent('private-proof.pdf', $raw ?? self::Pdf)], ['Accept' => 'application/json']);
    }

    private function delegate(array $data, ?string $nonce = null): \Illuminate\Testing\TestResponse
    {
        $target = '/api/internal/participant-portal/media/read';
        $body = json_encode($data, JSON_THROW_ON_ERROR);
        $claims = ['version' => 1, 'key_id' => 'primary', 'purpose' => 'SPACE-PARTICIPANT-MEDIA-V1',
            'issuer' => 'space-participant-api', 'audience' => 'green-life-portal-files', 'method' => 'POST', 'target' => $target,
            'issued_at' => time(), 'expires_at' => time() + 30, 'nonce' => $nonce ?? (string) Str::uuid(), 'body_sha256' => hash('sha256', $body)];
        $encoded = rtrim(strtr(base64_encode(json_encode($claims)), '+/', '-_'), '=');
        return $this->call('POST', $target, [], [], [], ['CONTENT_TYPE' => 'application/json', 'CONTENT_LENGTH' => strlen($body),
            'HTTP_ACCEPT' => 'application/json', 'HTTP_X_SPACE_PORTAL_MEDIA' => $encoded,
            'HTTP_X_SPACE_PORTAL_MEDIA_SIGNATURE' => hash_hmac('sha256', $encoded, str_repeat('m', 40))], $body);
    }

    public function test_authorized_upload_quarantine_real_service_scan_proof_download_and_tamper_detection(): void
    {
        $this->signIn();
        $upload = $this->upload()->assertCreated()->assertJsonPath('status', 'quarantined_pending_scan');
        $id = $upload->json('id');
        $file = DB::table('portal_media')->find($id);
        $this->assertSame($this->scope, json_decode(Crypt::decryptString($file->readiness_context), true));
        $this->assertSame($this->scope['identity_id'], $file->identity_id);
        $this->assertStringStartsWith('quarantine/', $file->path);
        $this->assertStringNotContainsString('private-proof', $file->path);
        Storage::disk('participant_portal')->assertExists($file->path);
        $query = '?membership_id='.$this->scope['membership_id'].'&exhibition_id=1';
        $this->getJson('/api/portal/media/'.$id.'/status'.$query)->assertOk()->assertJsonPath('ready_for_submission', false);
        $this->getJson('/api/portal/media/'.$id.$query)->assertStatus(423);
        $data = ['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope];
        $this->delegate($data)->assertStatus(423);
        $this->assertSame('clean', app(PortalEvidence::class)->scan($id)['status']);
        $this->getJson('/api/portal/media/'.$id.'/status'.$query)->assertOk()->assertJsonPath('ready_for_submission', true);
        $nonce = (string) Str::uuid();
        $proof = $this->delegate($data, $nonce)->assertOk()->assertJsonMissingPath('path')
            ->assertJsonPath('sha256', hash('sha256', self::Pdf))->assertJsonPath('scope', $this->scope)->json();
        $this->assertTrue(Str::isUuid($proof['scan_reference']));
        $this->delegate($data, $nonce)->assertConflict();
        $this->delegate([...$data, 'exhibition_id' => 2])->assertNotFound();
        $this->delegate([...$data, 'membership_id' => (string) Str::uuid()])->assertNotFound();
        $this->delegate([...$data, 'requirement_id' => 2])->assertNotFound();
        $download = [...$data, 'purpose' => 'readiness.download', 'employee_id' => 1,
            'expected_sha256' => $proof['sha256'], 'scan_reference' => $proof['scan_reference']];
        $this->delegate($download)->assertOk()->assertContent(self::Pdf)->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->delegate([...$download, 'expected_sha256' => str_repeat('0', 64)])->assertConflict();
        $this->getJson('/api/portal/media/'.$id.'/status?membership_id='.Str::uuid().'&exhibition_id=1')->assertNotFound();
        $this->get('/storage/'.$file->path)->assertNotFound();
        Storage::disk('participant_portal')->put($file->path, self::Pdf.' tampered');
        $this->delegate($data)->assertServiceUnavailable();
        $this->getJson('/api/portal/media/'.$id.'/status'.$query)->assertOk()->assertJsonPath('ready_for_submission', false);
    }

    public static function failedScanStates(): array
    {
        return [['infected'], ['unavailable']];
    }

    #[DataProvider('failedScanStates')]
    public function test_infected_and_unavailable_evidence_never_produces_a_submission_proof(string $state): void
    {
        $this->signIn($state);
        $id = $this->upload()->assertCreated()->json('id');
        $this->assertSame($state, app(PortalEvidence::class)->scan($id)['status']);
        $this->delegate(['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope])->assertStatus(423);
        $this->getJson('/api/portal/media/'.$id.'/status?membership_id='.$this->scope['membership_id'].'&exhibition_id=1')
            ->assertOk()->assertJsonPath('ready_for_submission', false);
    }

    public function test_unavailable_feature_corrupt_pdf_oversize_and_forged_scan_fields_cannot_store_evidence(): void
    {
        $this->signIn();
        config(['participant_scanning.readiness_documents_enabled' => false]);
        $this->upload()->assertServiceUnavailable();
        config(['participant_scanning.readiness_documents_enabled' => true]);
        $this->upload('%PDF-1.4 incomplete document')->assertUnprocessable();
        $this->upload('Not a PDF %%EOF')->assertUnprocessable();
        $this->upload('%PDF-1.4'.str_repeat('x', 2097152).'%%EOF')->assertUnprocessable();
        $this->upload(null, ['scan_status' => 'clean'])->assertUnprocessable();
        $this->upload(null, ['client_id' => 99])->assertUnprocessable();
        $this->assertDatabaseCount('portal_media', 0);
        $this->assertSame([], Storage::disk('participant_portal')->allFiles());
    }

    public function test_changed_quarantined_bytes_cannot_replace_the_upload_hash_or_become_clean(): void
    {
        $this->signIn();
        $id = $this->upload()->assertCreated()->json('id');
        $file = DB::table('portal_media')->find($id);
        Storage::disk('participant_portal')->put($file->path, str_replace('SYNTHETIC', 'SYNTHETIX', self::Pdf));
        $this->assertSame('infected', app(PortalEvidence::class)->scan($id)['status']);
        $this->assertSame($file->sha256, DB::table('portal_media')->find($id)->sha256);
        $this->assertSame('evidence_integrity', DB::table('portal_media')->find($id)->scan_failure_code);
        $this->assertNull(DB::table('portal_media')->find($id)->scanned_at);
        $this->delegate(['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope])->assertStatus(423);
        $this->assertSame('infected', app(PortalEvidence::class)->scan($id)['status']);
        $this->assertDatabaseCount('portal_scan_events', 2);
    }

    /** Explicit local opt-in; CI never controls an external service. */
    public function test_real_engine_job_recovers_after_private_scanner_restart_without_duplicate_release(): void
    {
        $file = storage_path('p13-real-scanner.json');
        if (!is_file($file)) {
            $this->markTestSkipped('Real-engine acceptance requires the private isolated test configuration.');
        }
        $scanner = json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame('127.0.0.1', $scanner['host']);
        $this->signIn();
        config(['participant_scanning.enabled' => true, 'participant_scanning.scanner_verified' => true,
            'participant_scanning.sandbox' => true, 'participant_scanning.host' => $scanner['host'],
            'participant_scanning.port' => $scanner['port'], 'participant_scanning.tls' => true,
            'participant_scanning.cafile' => $scanner['ca'],
            'participant_scanning.client_certificate' => $scanner['certificate'],
            'participant_scanning.client_key' => $scanner['key']]);
        $this->app->instance(PortalEvidenceScanner::class, new PortalEvidenceScanner(new \App\Services\PortalOnboardingGate));
        $this->app->forgetInstance(PortalEvidence::class);
        $id = $this->upload()->assertCreated()->json('id');
        $this->assertSame('pending', DB::table('portal_media')->find($id)->scan_status);
        $control = function (string $action): void {
            $nonce = Str::random(32);
            file_put_contents(storage_path('stage3-scanner-control-request.json'), json_encode(compact('action', 'nonce')));
            $deadline = microtime(true) + 45;
            do {
                $reply = storage_path('stage3-scanner-control-reply.json');
                $result = is_file($reply) ? json_decode(file_get_contents($reply), true) : null;
                if (($result['nonce'] ?? null) === $nonce) {
                    $this->assertTrue($result['ok'], 'The owned private scanner service action must succeed.');
                    return;
                }
                usleep(100000);
            } while (microtime(true) < $deadline);
            $this->fail('Private scanner controller did not acknowledge the isolated test request.');
        };
        $stopped = false;
        try {
            $control('stop');
            $stopped = true;
            (new \App\Jobs\ScanPortalEvidence($id))->handle(app(PortalEvidence::class));
            $this->assertSame('unavailable', DB::table('portal_media')->find($id)->scan_status);
            $this->assertNull(DB::table('portal_media')->find($id)->scanned_at);
            $this->delegate(['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope])->assertServiceUnavailable();
            $control('start');
            $stopped = false;
            $deadline = microtime(true) + 30;
            do {
                try {
                    app(PortalEvidenceScanner::class)->assertAvailable();
                    $healthy = true;
                } catch (\Throwable) {
                    $healthy = false;
                    usleep(250000);
                }
            } while (!$healthy && microtime(true) < $deadline);
            $this->assertTrue($healthy, 'Wait for signature loading and mTLS health, not merely a running process.');
            DB::table('portal_media')->where('id', $id)->update(['scan_due_at' => now()->subSecond()]);
            (new \App\Jobs\ScanPortalEvidence($id))->handle(app(PortalEvidence::class));
            $this->assertSame('clean', DB::table('portal_media')->find($id)->scan_status);
            $this->assertSame(2, DB::table('portal_media')->find($id)->scan_attempts);
            $this->delegate(['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope])->assertOk();
            (new \App\Jobs\ScanPortalEvidence($id))->handle(app(PortalEvidence::class));
            $this->assertDatabaseCount('portal_scan_events', 4);
            $this->assertSame(2, DB::table('portal_media')->find($id)->scan_attempts);
        } finally {
            if ($stopped) {
                $control('start');
            }
        }
    }

    public function test_document_outbox_acknowledgment_retry_archive_and_migration_preserve_evidence(): void
    {
        $this->signIn();
        $id = $this->upload()->assertCreated()->json('id');
        app(PortalEvidence::class)->scan($id);
        $command = ['id' => (string) Str::uuid(), 'membership_id' => $this->scope['membership_id'], 'exhibition_id' => 1,
            'operation' => 'readiness.submit', 'payload' => ['requirement_id' => 1, 'requirement_version' => 1, 'version' => 0, 'media_id' => $id]];
        $this->postJson('/api/portal/commands', $command)->assertOk()->assertJsonPath('state', 'confirmed');
        $this->postJson('/api/portal/commands', $command)->assertOk()->assertJsonPath('result.status', 'submitted');
        $altered = $command;
        $altered['payload']['media_id'] = (string) Str::uuid();
        $this->postJson('/api/portal/commands', $altered)->assertConflict();
        $this->assertDatabaseCount('portal_outbox', 1);
        $this->postJson('/api/portal/media/'.$id.'/archive', ['membership_id' => $this->scope['membership_id'], 'exhibition_id' => 1])->assertOk();
        $this->delegate(['purpose' => 'readiness.verify', 'file_id' => $id, ...$this->scope])->assertNotFound();
        $file = DB::table('portal_media')->find($id);
        Storage::disk('participant_portal')->assertExists($file->path);
        $migration = require database_path('migrations/2026_12_02_000001_add_readiness_media_context.php');
        try {
            $migration->down();
            $this->fail('Populated document context must be preserved.');
        } catch (\RuntimeException) {
            $this->assertSame($this->scope, json_decode(Crypt::decryptString(DB::table('portal_media')->value('readiness_context')), true));
        }
    }
}
