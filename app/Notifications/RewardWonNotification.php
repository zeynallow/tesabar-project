<?php

namespace App\Notifications;

use App\Models\RewardGrant;
use App\Models\Store;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class RewardWonNotification extends Notification
{
    use Queueable;

    public function __construct(
        public readonly RewardGrant $grant,
        public readonly Store $store,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $reward = $this->grant->reward;
        $rewardName = $reward?->name ?? 'your reward';
        $storeName = $this->store->name;
        $code = $this->grant->code;
        $expires = $this->grant->expires_at?->format('M j, Y');

        $message = (new MailMessage)
            ->subject("🎉 You won {$rewardName} at {$storeName}")
            ->greeting('Congratulations!')
            ->line("You've just won **{$rewardName}** at {$storeName}.");

        if ($code !== null) {
            $message->line('Use this code at checkout:')
                ->line("**{$code}**");
        }

        if ($expires !== null) {
            $message->line("This reward expires on **{$expires}**.");
        }

        if ($this->store->domain) {
            $message->action("Shop at {$storeName}", 'https://'.$this->store->domain);
        }

        return $message->line('Enjoy your prize!');
    }
}
