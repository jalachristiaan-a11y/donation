<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->ensureStaffAccount('Staff', 'staff@gmail.com');
        $this->ensureStaffAccount('Staff Example', 'staff2@gmail.com');
    }

    private function ensureStaffAccount(string $name, string $email): void
    {
        $staff = User::query()->firstOrNew(['email' => $email]);
        $isNew = ! $staff->exists;

        $staff->name = $name;
        $staff->role = 'staff';
        $staff->email_verified_at ??= now();
        $staff->is_active ??= true;

        if ($isNew) {
            $staff->password = 'password';
        }

        $staff->save();
    }
}
