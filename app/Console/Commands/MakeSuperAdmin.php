<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('tesabar:make-super-admin {email} {--revoke : Remove super-admin flag instead}')]
#[Description('Grant or revoke super-admin privileges for a user by email.')]
class MakeSuperAdmin extends Command
{
    public function handle(): int
    {
        $email = (string) $this->argument('email');
        $user = User::where('email', $email)->first();

        if (! $user) {
            $this->error("No user found with email [{$email}].");
            return self::FAILURE;
        }

        $revoke = (bool) $this->option('revoke');
        $user->is_super_admin = ! $revoke;
        $user->save();

        $this->info($revoke
            ? "Revoked super-admin from {$user->email}."
            : "Granted super-admin to {$user->email}.");

        return self::SUCCESS;
    }
}
