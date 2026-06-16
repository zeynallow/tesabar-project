<?php

namespace App\Services;

use App\Models\Subscription;

class SubscribeResult
{
    public function __construct(
        public readonly ?Subscription $subscription,
        public readonly ?string $redirectUrl,
    ) {}

    public function requiresRedirect(): bool
    {
        return $this->redirectUrl !== null && $this->redirectUrl !== '';
    }
}
