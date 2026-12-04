<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\{Crypt, DB, Storage};

class ReadinessEvidence
{
    private const ScopeFields = ['identity_id', 'membership_id', 'participant_id', 'exhibition_id',
        'deal_id', 'client_id', 'booth_id', 'requirement_id', 'requirement_version', 'result_version'];

    public function gate(): void
    {
        abort_unless(config('participant_scanning.readiness_documents_enabled'), 503, 'Secure readiness documents are unavailable.');
    }

    /** @return array<string, int|string> */
    public function uploadScope(Request $request, PortalTransport $transport, array $context): array
    {
        $this->gate();
        abort_if($request->hasAny(['identity_id', 'participant_id', 'deal_id', 'client_id', 'booth_id',
            'sha256', 'scan_status', 'scan_reference', 'path', 'url']), 422, 'Document ownership and scan results are server-derived.');
        $data = $request->validate(['requirement_id' => 'required|integer|min:1',
            'requirement_version' => 'required|integer|min:1', 'result_version' => 'required|integer|min:0']);
        $identity = $request->attributes->get('portal_identity')->id;
        $result = $transport->send('command', ['identity_id' => $identity,
            'membership_id' => $request->input('membership_id'), 'exhibition_id' => (int) $request->input('exhibition_id'),
            'operation' => 'readiness.upload', 'payload' => ['requirement_id' => (int) $data['requirement_id'],
                'requirement_version' => (int) $data['requirement_version'], 'version' => (int) $data['result_version']]]);
        $scope = $result['scope'] ?? null;
        abort_unless(is_array($scope) && array_keys($scope) === self::ScopeFields, 502, 'Readiness upload authority is invalid.');
        abort_unless($scope['identity_id'] === $identity && $scope['membership_id'] === $request->input('membership_id')
            && $scope['exhibition_id'] === (int) $request->input('exhibition_id')
            && $scope['participant_id'] === ($context['participant']['id'] ?? null)
            && $scope['requirement_id'] === (int) $data['requirement_id']
            && $scope['requirement_version'] === (int) $data['requirement_version']
            && $scope['result_version'] === (int) $data['result_version'], 502, 'Readiness upload context does not match.');
        foreach (array_diff(self::ScopeFields, ['identity_id', 'membership_id', 'result_version']) as $field) {
            abort_unless(is_int($scope[$field]) && $scope[$field] > 0, 502);
        }
        return $scope;
    }

    /** @return array<string, mixed> */
    public function status(object $file): array
    {
        $this->gate();
        abort_unless($file->readiness_context && !$file->archived_at, 404);
        $status = $file->scan_status;
        $ready = false;
        if ($status === 'clean') {
            try {
                app(PortalEvidence::class)->assertReleased($file);
                abort_unless(DB::table('portal_scan_events')->where('file_id', $file->id)
                    ->where('outcome', 'clean')->whereNotNull('claim_id')->exists(), 423);
                $ready = true;
            } catch (\Symfony\Component\HttpKernel\Exception\HttpException) {
                $status = 'unavailable';
            }
        }
        return ['id' => $file->id, 'status' => $status, 'ready_for_submission' => $ready];
    }

    /** Invoked only after the existing media HMAC, request target and nonce checks. */
    public function delegated(Request $request): JsonResponse|Response
    {
        $this->gate();
        $rules = ['purpose' => 'required|in:readiness.verify,readiness.download', 'file_id' => 'required|uuid',
            'identity_id' => 'required|uuid', 'membership_id' => 'required|uuid',
            'participant_id' => 'required|integer|min:1', 'exhibition_id' => 'required|integer|min:1',
            'deal_id' => 'required|integer|min:1', 'client_id' => 'required|integer|min:1', 'booth_id' => 'required|integer|min:1',
            'requirement_id' => 'required|integer|min:1', 'requirement_version' => 'required|integer|min:1',
            'result_version' => 'required|integer|min:0', 'employee_id' => 'required_if:purpose,readiness.download|integer|min:1',
            'expected_sha256' => 'required_if:purpose,readiness.download|regex:/^[a-f0-9]{64}$/D',
            'scan_reference' => 'required_if:purpose,readiness.download|uuid'];
        abort_if(array_diff(array_keys($request->all()), array_keys($rules)), 422);
        $data = $request->validate($rules);
        $scope = [];
        foreach (self::ScopeFields as $field) {
            $scope[$field] = $data[$field];
        }
        $file = DB::table('portal_media')->where('id', $data['file_id'])->where('identity_id', $scope['identity_id'])
            ->where('membership_id', $scope['membership_id'])->where('participant_id', $scope['participant_id'])
            ->where('exhibition_id', $scope['exhibition_id'])->where('kind', 'evidence')->whereNull('archived_at')->first();
        abort_unless($file && $file->readiness_context
            && json_decode(Crypt::decryptString($file->readiness_context), true) === $scope, 404);
        app(PortalEvidence::class)->assertReleased($file);
        $raw = Storage::disk('participant_portal')->get($file->path);
        abort_unless(is_string($raw) && $file->mime === 'application/pdf' && str_starts_with($raw, '%PDF-')
            && strlen($raw) === $file->bytes && $file->bytes > 0 && $file->bytes <= 2097152
            && hash_equals($file->sha256, hash('sha256', $raw)), 503, 'Private evidence integrity is unavailable.');
        $scan = DB::table('portal_scan_events')->where('file_id', $file->id)->where('outcome', 'clean')
            ->whereNotNull('claim_id')->orderByDesc('id')->value('claim_id');
        abort_unless(\Illuminate\Support\Str::isUuid($scan ?? ''), 423, 'A current verified scan is required.');
        $headers = ['Cache-Control' => 'no-store, private', 'X-Content-Type-Options' => 'nosniff'];
        if ($data['purpose'] === 'readiness.verify') {
            return response()->json(['file_id' => $file->id, 'scope' => $scope, 'mime' => 'application/pdf',
                'sha256' => $file->sha256, 'bytes' => $file->bytes, 'scan_reference' => $scan,
                'scanned_at' => \Illuminate\Support\Carbon::parse($file->scanned_at, config('app.timezone'))->toIso8601String()])->withHeaders($headers);
        }
        abort_unless(hash_equals($file->sha256, $data['expected_sha256']) && $scan === $data['scan_reference'], 409);
        return response($raw)->withHeaders($headers + ['Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="readiness-evidence.pdf"',
            'Content-Security-Policy' => "default-src 'none'; sandbox"]);
    }
}
