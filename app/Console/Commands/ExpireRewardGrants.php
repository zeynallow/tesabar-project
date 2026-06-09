<?php

namespace App\Console\Commands;

use App\Models\RewardGrant;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

#[Signature('tesabar:expire-grants')]
#[Description('Mark issued reward grants whose expiry has passed as expired.')]
class ExpireRewardGrants extends Command
{
    public function handle(): int
    {
        $count = RewardGrant::query()
            ->where('status', RewardGrant::STATUS_ISSUED)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', Carbon::now())
            ->update(['status' => RewardGrant::STATUS_EXPIRED]);

        $this->info("Expired {$count} grant(s).");

        return self::SUCCESS;
    }
}
