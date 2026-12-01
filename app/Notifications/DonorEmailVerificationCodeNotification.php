<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DonorEmailVerificationCodeNotification extends Notification
{
    use Queueable;

    public function __construct(public readonly string $code)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your donor account verification code')
            ->view('emails.donor-verification-code', [
                'code' => $this->code,
                'name' => $notifiable->name,
            ])
            ->text('emails.donor-verification-code-text', [
                'code' => $this->code,
                'name' => $notifiable->name,
            ]);
    }
}
