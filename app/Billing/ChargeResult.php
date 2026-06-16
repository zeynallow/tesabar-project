<?php

namespace App\Billing;

class ChargeResult
{
    public function __construct(
        public readonly string $status,
        public readonly int $amountCents,
        public readonly string $currency,
        public readonly string $providerPaymentId,
        public readonly string $providerSubscriptionId,
        public readonly ?string $redirectUrl = null,
    ) {}

    public function requiresRedirect(): bool
    {
        return $this->redirectUrl !== null && $this->redirectUrl !== '';
    }
}
