<?php

namespace App\Support;

use App\Models\Store;

class ParticipantToken
{
    public static function issue(Store $store, int $participantId): string
    {
        $payload = $participantId.'.'.time();
        $sig = self::sign($store, $payload);

        return $payload.'.'.$sig;
    }

    public static function verify(Store $store, ?string $token): ?int
    {
        if (! is_string($token) || $token === '') {
            return null;
        }

        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }

        [$pid, $issued, $sig] = $parts;
        $expected = self::sign($store, $pid.'.'.$issued);

        if (! hash_equals($expected, $sig)) {
            return null;
        }

        return ctype_digit($pid) ? (int) $pid : null;
    }

    protected static function sign(Store $store, string $payload): string
    {
        $secret = (string) ($store->snippet_secret ?? '');
        if ($secret === '') {
            $secret = (string) config('app.key');
        }

        return hash_hmac('sha256', $payload, $secret);
    }
}
