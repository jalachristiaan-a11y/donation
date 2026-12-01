<?php

namespace App\Providers;

use Illuminate\Support\Facades\Vite;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::define('manage-admin', fn ($user) => $user->hasAdminAccess());
        Gate::define('view-admin-dashboard', fn ($user) => $user->isAdmin());
        Gate::define('view-donor-portal', fn ($user) => $user->isDonor());

        // Auto-clean stale Vite hot-reload file if dev server is not actively running
        if (file_exists(public_path('hot'))) {
            $url = trim((string) @file_get_contents(public_path('hot')));
            $parsed = parse_url($url);
            $host = $parsed['host'] ?? '127.0.0.1';
            $port = $parsed['port'] ?? 5173;
            $connection = @fsockopen($host, (int) $port, $errno, $errstr, 0.05);
            if (! is_resource($connection)) {
                @unlink(public_path('hot'));
            } else {
                fclose($connection);
            }
        }

        Vite::prefetch(concurrency: 3);
    }
}
