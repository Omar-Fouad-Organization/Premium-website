<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB, Schema};

return new class extends Migration {
    public function up(): void
    {
        Schema::table('portal_media', function (Blueprint $table): void {
            $table->text('readiness_context')->nullable();
        });
    }

    public function down(): void
    {
        if (DB::table('portal_media')->whereNotNull('readiness_context')->exists()) {
            throw new RuntimeException('Preserve document context and private evidence; disable the feature instead.');
        }
        Schema::table('portal_media', function (Blueprint $table): void {
            $table->dropColumn('readiness_context');
        });
    }
};
