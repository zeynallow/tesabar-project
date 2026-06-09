<?php

namespace App\Notifications;

use App\Models\TenantInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TeamInvitationNotification extends Notification
{
    use Queueable;

    public function __construct(public TenantInvitation $invitation)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $tenantName = $this->invitation->tenant?->name ?? 'a workspace';
        $inviterName = $this->invitation->inviter?->name ?? 'A teammate';
        $url = route('invitations.show', ['token' => $this->invitation->token]);

        return (new MailMessage)
            ->subject("You're invited to join {$tenantName} on Tesabar")
            ->greeting('Hi there,')
            ->line("{$inviterName} invited you to join {$tenantName} on Tesabar as {$this->invitation->role}.")
            ->action('Accept invitation', $url)
            ->line('This invitation expires on ' . $this->invitation->expires_at->toDayDateTimeString() . '.')
            ->line('If you did not expect this, you can safely ignore this email.');
    }

}
