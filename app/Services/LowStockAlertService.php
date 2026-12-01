<?php

namespace App\Services;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\User;
use App\Notifications\AdminActivityNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class LowStockAlertService
{
    private const AVAILABLE_STATUSES = ['In Stock', 'in stock', 'available', 'Available'];

    public function synchronize(int $categoryId): void
    {
        DB::transaction(function () use ($categoryId) {
            $category = Category::query()->lockForUpdate()->find($categoryId);
            if (! $category) {
                return;
            }

            $stock = ClothingItem::query()
                ->where('category_id', $categoryId)
                ->where(function ($query) {
                    $query->whereIn('status', self::AVAILABLE_STATUSES)
                        ->orWhereNull('status');
                })
                ->count();

            if ($stock > $category->low_stock_threshold) {
                if ($category->low_stock_notified_at !== null) {
                    $category->update(['low_stock_notified_at' => null]);
                }

                return;
            }

            if ($category->low_stock_notified_at !== null) {
                return;
            }

            $recipients = User::query()->whereIn('role', ['admin', 'staff'])->get();
            if ($recipients->isEmpty()) {
                return;
            }

            Notification::send(
                $recipients,
                new AdminActivityNotification(
                    'Low stock alert',
                    "{$category->category_name} has {$stock} " . str('item')->plural($stock)
                        . " available, at or below its limit of {$category->low_stock_threshold}.",
                    "/inventory?category_id={$categoryId}&status=in_stock",
                ),
            );

            $category->update(['low_stock_notified_at' => now()]);
        });
    }
}
