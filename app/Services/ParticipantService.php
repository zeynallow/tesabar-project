<?php

namespace App\Services;

use App\Models\Participant;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class ParticipantService
{
    public function resolve(Store $store, Request $request, string $fingerprint): Participant
    {
        $fingerprint = $this->normalizeFingerprint($fingerprint);
        $now = Carbon::now();

        $participant = Participant::query()
            ->where('store_id', $store->id)
            ->where('fingerprint', $fingerprint)
            ->first();

        if ($participant !== null) {
            $participant->forceFill([
                'last_seen_at' => $now,
                'ip_hash' => $this->hashIp($request),
                'country' => $request->input('country') ?: $participant->country,
                'device_type' => $request->input('device') ?: $participant->device_type,
                'user_agent' => $request->userAgent() ?? $participant->user_agent,
            ])->save();

            return $participant;
        }

        return Participant::create([
            'tenant_id' => $store->tenant_id,
            'store_id' => $store->id,
            'fingerprint' => $fingerprint,
            'visitor_token' => Str::random(40),
            'ip_hash' => $this->hashIp($request),
            'country' => $request->input('country'),
            'device_type' => $request->input('device'),
            'user_agent' => $request->userAgent(),
            'first_seen_at' => $now,
            'last_seen_at' => $now,
        ]);
    }

    public function isReturning(Participant $participant): bool
    {
        if ($participant->first_seen_at === null) {
            return false;
        }

        return $participant->first_seen_at->diffInMinutes(Carbon::now()) > 30;
    }

    protected function normalizeFingerprint(string $fingerprint): string
    {
        $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', $fingerprint) ?? '';

        return substr($clean, 0, 128);
    }

    protected function hashIp(Request $request): ?string
    {
        $ip = $request->ip();
        if ($ip === null || $ip === '') {
            return null;
        }

        return hash('sha256', $ip.'|'.config('app.key'));
    }
}
