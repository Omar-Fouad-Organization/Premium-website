<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB,Schema};
return new class extends Migration {
    public function up(): void
    {
        Schema::table('public_submissions',function(Blueprint $t){$t->char('visitor_recovery_hash',64)->nullable()->index();});
        Schema::create('visitor_ticket_deliveries',function(Blueprint $t){
            $t->uuid('id')->primary();$t->uuid('submission_id');$t->foreign('submission_id')->references('id')->on('public_submissions')->restrictOnDelete();
            $t->uuid('initial_submission_id')->nullable()->unique();$t->uuid('idempotency_key')->unique();
            $t->char('token_hash',64)->unique();$t->text('encrypted_key')->nullable();$t->string('locale',2);$t->string('state',30)->default('pending');
            $t->unsignedTinyInteger('attempts')->default(0);$t->timestamp('next_attempt_at')->nullable();$t->timestamp('lease_until')->nullable();
            $t->timestamp('expires_at');$t->timestamp('accepted_at')->nullable();$t->string('provider_reference')->nullable();$t->string('last_error',80)->nullable();$t->timestamps();
        });
    }
    public function down(): void
    {
        if(DB::table('visitor_ticket_deliveries')->exists())throw new RuntimeException('Preserve ticket delivery/access history during rollback.');
        Schema::dropIfExists('visitor_ticket_deliveries');
        Schema::table('public_submissions',function(Blueprint $t){$t->dropIndex(['visitor_recovery_hash']);$t->dropColumn('visitor_recovery_hash');});
    }
};
