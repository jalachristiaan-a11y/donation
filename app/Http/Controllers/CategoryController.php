<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\ClothingItem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use App\Services\LowStockAlertService;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        // Query categories joined with item counts
        $categories = Category::withCount([
            'clothingItems as available_count' => function ($query) {
                $query->where(function ($stockQuery) {
                    $stockQuery->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                        ->orWhereNull('status');
                });
            },
        ])->get()->map(function ($cat) {
            $name = $cat->category_name;
            $nameLower = strtolower($name);

            // Contextual details based on category name
            $bg = 'bg-blue-50 text-blue-600';
            $tag = 'Everyday Basic';
            $tagType = 'basic';
            $subcategories = ['Tops', 'Casual Wear', 'Layering'];
            $sizeRange = 'Waist 28–44" & Youth';
            $buttonColor = 'bg-emerald-900 hover:bg-emerald-950';

            if (str_contains($nameLower, 'pant') || str_contains($nameLower, 'jean')) {
                $bg = 'bg-blue-50 text-blue-600';
                $tag = 'Everyday Basic';
                $tagType = 'basic';
                $subcategories = ['Jeans', 'Sweatpants', 'Trousers', 'Thermal Layers'];
                $sizeRange = 'Waist 28–44" & Youth';
                $buttonColor = 'bg-emerald-700/80 hover:bg-emerald-800';
            } elseif (str_contains($nameLower, 'child') || str_contains($nameLower, 'infant') || str_contains($nameLower, 'kid')) {
                $bg = 'bg-amber-100 text-amber-800';
                $tag = 'Washed & Ready';
                $tagType = 'ready';
                $subcategories = ['Onesies', 'Toddler Sets', 'School Uniforms', 'Snowsuits'];
                $sizeRange = '0–12M through Youth';
                $buttonColor = 'bg-emerald-900 hover:bg-emerald-950';
            } elseif (str_contains($nameLower, 'shoe') || str_contains($nameLower, 'footwear')) {
                $bg = 'bg-teal-600 text-white';
                $tag = 'All Sizes';
                $tagType = 'basic';
                $subcategories = ['Winter Boots', 'Sneakers', 'Toddler Shoes'];
                $sizeRange = 'Toddler to Adult 13';
                $buttonColor = 'bg-emerald-900 hover:bg-emerald-950';
            } elseif (str_contains($nameLower, 'jacket') || str_contains($nameLower, 'coat')) {
                $bg = 'bg-indigo-50 text-indigo-700';
                $tag = 'Winter Warmth';
                $tagType = 'ready';
                $subcategories = ['Parkas', 'Fleece Zip Hoodies', 'Rain Jackets', 'Windbreakers'];
                $sizeRange = 'Adult S–XXL & Youth';
                $buttonColor = 'bg-emerald-900 hover:bg-emerald-950';
            } elseif (str_contains($nameLower, 'dress') || str_contains($nameLower, 'skirt')) {
                $bg = 'bg-rose-50 text-rose-600';
                $tag = 'Cleaned & Sorted';
                $tagType = 'ready';
                $subcategories = ['Casual Dresses', 'Maxi Skirts', 'Formal Wear'];
                $sizeRange = 'XS to XL';
                $buttonColor = 'bg-emerald-900 hover:bg-emerald-950';
            }

            return [
                'category_id' => $cat->category_id,
                'category_name' => $cat->category_name,
                'available_count' => (int) $cat->available_count,
                'low_stock_threshold' => (int) $cat->low_stock_threshold,
                'shared_this_week' => 0,
                'tag' => $tag,
                'tag_type' => $tagType,
                'subcategories' => $subcategories,
                'sizes_range' => $sizeRange,
                'bg_color' => $bg,
                'button_color' => $buttonColor,
            ];
        });

        return Inertia::render('Categories/Index', [
            'categories' => $categories->values()->all(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_name' => 'required|string|max:50|unique:category,category_name',
            'description' => 'nullable|string',
        ]);

        Category::create([
            'category_name' => $validated['category_name'],
        ]);

        return redirect()->back()->with('success', 'Category created successfully!');
    }

    public function updateStockThreshold(Request $request, Category $category, LowStockAlertService $stockAlerts)
    {
        $validated = $request->validate([
            'low_stock_threshold' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);

        $category->update($validated);
        $stockAlerts->synchronize($category->category_id);

        return redirect()->back()->with('success', 'Low-stock alert limit updated.');
    }
}
