<?php

namespace App\Exceptions;

use RuntimeException;

class RewardUnavailableException extends RuntimeException
{
    public function __construct(
        public readonly string $reason,
        ?string $message = null,
    ) {
        parent::__construct($message ?? $reason);
    }
}
