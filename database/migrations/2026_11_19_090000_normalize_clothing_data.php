<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const CLOTHING_TYPES = [
        'Tops',
        'Pants and bottoms',
        'Coats and jackets',
        'Dresses and skirts',
        'Children’s clothing',
        'Shoes',
        'Accessories',
    ];

    public function up(): void
    {
        foreach (['clothing_items', 'categories'] as $legacyTable) {
            if (Schema::hasTable($legacyTable) && DB::table($legacyTable)->exists()) {
                throw new RuntimeException(
                    "Cannot remove the unused {$legacyTable} table because it contains data. Move or archive those records before migrating.",
                );
            }
        }

        Schema::create('clothing_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
        });

        foreach (self::CLOTHING_TYPES as $name) {
            DB::table('clothing_types')->insert(['name' => $name]);
        }

        Schema::create('hub_setting_clothing_types', function (Blueprint $table) {
            $table->unsignedTinyInteger('hub_setting_id');
            $table->foreign('hub_setting_id')->references('id')->on('hub_settings')->cascadeOnDelete();
            $table->foreignId('clothing_type_id')->constrained('clothing_types')->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->primary(['hub_setting_id', 'clothing_type_id']);
            $table->unique(['hub_setting_id', 'position']);
        });

        Schema::create('partner_hub_clothing_types', function (Blueprint $table) {
            $table->foreignId('partner_hub_id')->constrained('partner_hubs')->cascadeOnDelete();
            $table->foreignId('clothing_type_id')->constrained('clothing_types')->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->primary(['partner_hub_id', 'clothing_type_id']);
            $table->unique(['partner_hub_id', 'position']);
        });

        DB::table('hub_settings')
            ->whereNotNull('accepted_clothing_types')
            ->orderBy('id')
            ->chunkById(100, function ($settings): void {
                foreach ($settings as $setting) {
                    $types = json_decode($setting->accepted_clothing_types, true, 512, JSON_THROW_ON_ERROR);
                    if (! is_array($types)) {
                        throw new RuntimeException("Hub setting {$setting->id} has an invalid clothing type list.");
                    }

                    foreach (array_values(array_unique($types)) as $position => $name) {
                        $this->addClothingType($name);
                        DB::table('hub_setting_clothing_types')->insert([
                            'hub_setting_id' => $setting->id,
                            'clothing_type_id' => $this->clothingTypeId($name),
                            'position' => $position,
                        ]);
                    }
                }
            });

        DB::table('partner_hubs')
            ->whereNotNull('accepted_clothing_types')
            ->orderBy('id')
            ->chunkById(100, function ($hubs): void {
                foreach ($hubs as $hub) {
                    foreach ($this->splitList($hub->accepted_clothing_types) as $position => $name) {
                        $this->addClothingType($name);
                        DB::table('partner_hub_clothing_types')->insert([
                            'partner_hub_id' => $hub->id,
                            'clothing_type_id' => $this->clothingTypeId($name),
                            'position' => $position,
                        ]);
                    }
                }
            });

        Schema::create('emergency_appeal_needs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('emergency_appeal_id')
                ->constrained('emergency_appeals')
                ->cascadeOnDelete();
            $table->string('description', 2000);
            $table->unsignedSmallInteger('position');
            $table->unique(['emergency_appeal_id', 'position']);
        });

        DB::table('emergency_appeals')
            ->select(['id', 'clothing_needs'])
            ->orderBy('id')
            ->chunkById(100, function ($appeals): void {
                foreach ($appeals as $appeal) {
                    $descriptions = $this->splitNeedDescriptions($appeal->clothing_needs);
                    foreach ($descriptions as $position => $description) {
                        DB::table('emergency_appeal_needs')->insert([
                            'emergency_appeal_id' => $appeal->id,
                            'description' => $description,
                            'position' => $position,
                        ]);
                    }
                }
            });

        if (Schema::hasColumn('donation_inquiries', 'donor_name')) {
            DB::table('donation_inquiries')
                ->where('is_anonymous', false)
                ->whereNull('first_name')
                ->orderBy('id')
                ->chunkById(100, function ($inquiries): void {
                    foreach ($inquiries as $inquiry) {
                        $nameParts = preg_split('/\s+/', trim($inquiry->donor_name), 2) ?: [];
                        DB::table('donation_inquiries')
                            ->where('id', $inquiry->id)
                            ->update([
                                'first_name' => $nameParts[0] ?? null,
                                'last_name' => $nameParts[1] ?? null,
                            ]);
                    }
                });
        }

        Schema::table('hub_settings', function (Blueprint $table) {
            $table->dropColumn('accepted_clothing_types');
        });
        Schema::table('partner_hubs', function (Blueprint $table) {
            $table->dropColumn('accepted_clothing_types');
        });
        Schema::table('emergency_appeals', function (Blueprint $table) {
            $table->dropColumn('clothing_needs');
        });
        if (Schema::hasColumn('donation_inquiries', 'donor_name')) {
            Schema::table('donation_inquiries', function (Blueprint $table) {
                $table->dropColumn('donor_name');
            });
        }

        Schema::dropIfExists('clothing_items');
        Schema::dropIfExists('categories');
    }

    public function down(): void
    {
        Schema::table('hub_settings', function (Blueprint $table) {
            $table->json('accepted_clothing_types')->nullable();
        });
        Schema::table('partner_hubs', function (Blueprint $table) {
            $table->text('accepted_clothing_types')->nullable();
        });
        Schema::table('emergency_appeals', function (Blueprint $table) {
            $table->text('clothing_needs')->nullable();
        });
        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->string('donor_name', 100)->nullable();
        });

        DB::table('hub_settings')->orderBy('id')->chunkById(100, function ($settings): void {
            foreach ($settings as $setting) {
                $types = DB::table('hub_setting_clothing_types')
                    ->join('clothing_types', 'clothing_types.id', '=', 'hub_setting_clothing_types.clothing_type_id')
                    ->where('hub_setting_id', $setting->id)
                    ->orderBy('position')
                    ->pluck('name')
                    ->all();
                DB::table('hub_settings')
                    ->where('id', $setting->id)
                    ->update(['accepted_clothing_types' => json_encode($types, JSON_THROW_ON_ERROR)]);
            }
        });

        DB::table('partner_hubs')->orderBy('id')->chunkById(100, function ($hubs): void {
            foreach ($hubs as $hub) {
                $types = DB::table('partner_hub_clothing_types')
                    ->join('clothing_types', 'clothing_types.id', '=', 'partner_hub_clothing_types.clothing_type_id')
                    ->where('partner_hub_id', $hub->id)
                    ->orderBy('position')
                    ->pluck('name')
                    ->all();
                DB::table('partner_hubs')
                    ->where('id', $hub->id)
                    ->update(['accepted_clothing_types' => implode("\n", $types)]);
            }
        });

        DB::table('emergency_appeals')->orderBy('id')->chunkById(100, function ($appeals): void {
            foreach ($appeals as $appeal) {
                $needs = DB::table('emergency_appeal_needs')
                    ->where('emergency_appeal_id', $appeal->id)
                    ->orderBy('position')
                    ->pluck('description')
                    ->all();
                DB::table('emergency_appeals')
                    ->where('id', $appeal->id)
                    ->update(['clothing_needs' => implode("\n", $needs)]);
            }
        });

        DB::table('donation_inquiries')->orderBy('id')->chunkById(100, function ($inquiries): void {
            foreach ($inquiries as $inquiry) {
                $name = $inquiry->is_anonymous
                    ? 'Anonymous donor'
                    : trim(implode(' ', array_filter([$inquiry->first_name, $inquiry->last_name])));
                DB::table('donation_inquiries')
                    ->where('id', $inquiry->id)
                    ->update(['donor_name' => $name]);
            }
        });

        Schema::dropIfExists('partner_hub_clothing_types');
        Schema::dropIfExists('hub_setting_clothing_types');
        Schema::dropIfExists('emergency_appeal_needs');
        Schema::dropIfExists('clothing_types');

        Schema::create('categories', function (Blueprint $table) {
            $table->increments('id');
            $table->string('name', 100);
            $table->timestamps();
        });
        Schema::create('clothing_items', function (Blueprint $table) {
            $table->increments('id');
            $table->string('name', 150);
            $table->unsignedInteger('category_id')->nullable();
            $table->string('size', 20)->nullable();
            $table->string('condition', 30)->nullable();
            $table->string('target', 50)->nullable();
            $table->unsignedInteger('donor_id')->nullable();
            $table->string('status', 30)->default('available');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->foreign('category_id')->references('id')->on('categories')->onDelete('set null');
            $table->foreign('donor_id')->references('donor_id')->on('donor')->onDelete('set null');
        });
    }

    private function addClothingType(mixed $name): void
    {
        if (! is_string($name) || trim($name) === '') {
            throw new RuntimeException('A stored clothing type is empty or invalid; no data was removed.');
        }

        DB::table('clothing_types')->insertOrIgnore(['name' => trim($name)]);
    }

    private function clothingTypeId(string $name): int
    {
        $id = DB::table('clothing_types')->where('name', trim($name))->value('id');
        if ($id === null) {
            throw new RuntimeException("Clothing type '{$name}' could not be migrated.");
        }

        return (int) $id;
    }

    private function splitList(string $value): array
    {
        if (trim($value) === '') {
            return [];
        }

        $decoded = json_decode($value, true);
        $values = is_array($decoded) ? array_values($decoded) : (preg_split('/[\r\n,;]+/', $value) ?: []);

        return array_values(array_unique(array_map(
            static fn ($entry) => is_string($entry) ? trim($entry) : '',
            $values,
        )));
    }

    private function splitNeedDescriptions(string $value): array
    {
        $lines = preg_split('/\r\n|\r|\n/', trim($value)) ?: [];

        return array_values(array_filter(
            array_map('trim', $lines),
            static fn (string $description) => $description !== '',
        ));
    }
};
