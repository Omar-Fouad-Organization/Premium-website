<?php

namespace Tests\Unit;

use App\Services\ClamAvSignatureHealth;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class ClamAvSignatureHealthTest extends TestCase
{
    public static function versions(): array
    {
        $now = 1796472000;
        $reply = fn(int $age) => 'ClamAV 1.4.3/27802/'.gmdate('D M j H:i:s Y', $now - $age);
        return [
            'current' => [$reply(60), true],
            'age boundary' => [$reply(172800), true],
            'stale database' => [$reply(172801), false],
            'small clock tolerance' => [$reply(-300), true],
            'future database' => [$reply(-301), false],
            'no loaded database' => ['ClamAV 1.4.3', false],
            'zero database version' => ['ClamAV 1.4.3/0/'.gmdate('D M j H:i:s Y', $now), false],
            'invalid calendar' => ['ClamAV 1.4.3/123/Mon Feb 31 12:00:00 2026', false],
            'no signature timestamp' => ['PONG', false],
            'trailing data' => [$reply(0)."\nOK", false],
        ];
    }

    #[DataProvider('versions')]
    public function test_only_fresh_loaded_signature_databases_are_healthy(string $response, bool $expected): void
    {
        $this->assertSame($expected, ClamAvSignatureHealth::fresh($response, 1796472000));
    }
}
