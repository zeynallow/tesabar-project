<?php

namespace App\Exceptions;

use RuntimeException;

class ParticipationLimitException extends RuntimeException
{
    public const SCOPE_BLOCKED = 'blocked';
    public const SCOPE_PER_USER = 'per_user';
    public const SCOPE_GLOBAL = 'global';
    public const SCOPE_PLAN_QUOTA = 'plan_quota';

    public function __construct(
        public readonly string $scope,
        public readonly ?int $limit = null,
        public readonly ?int $used = null,
        ?string $message = null,
    ) {
        parent::__construct($message ?? "Participation limit reached: {$scope}");
    }
}
