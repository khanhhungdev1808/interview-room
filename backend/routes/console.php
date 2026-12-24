<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;

Artisan::command('app:make-admin {email}', function (string $email) {
    $user = User::firstWhere('email', $email);
    if (! $user) {
        $this->error("Không có tài khoản {$email}. Hãy đăng ký trên web trước.");

        return 1;
    }
    $user->forceFill(['is_admin' => true])->save();
    $this->info("{$email} đã là quản trị viên.");

    return 0;
})->purpose('Cấp quyền quản trị cho một tài khoản đã đăng ký');
