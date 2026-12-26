<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class PasswordResetController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email']]);

        // Gửi thư sau khi đã trả lời, và luôn trả lời giống nhau: cả nội dung lẫn
        // thời gian phản hồi đều không cho biết email có tồn tại hay không.
        defer(fn () => Password::sendResetLink($data));

        return response()->json(['message' => 'Nếu email này đã đăng ký, bạn sẽ nhận được link đặt lại mật khẩu.']);
    }

    public function reset(Request $request): Response
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            // Đăng xuất mọi thiết bị, phòng khi mật khẩu cũ đã bị lộ.
            DB::table('sessions')->where('user_id', $user->id)->delete();
        });

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => 'Link đã hết hạn hoặc không đúng. Hãy yêu cầu link mới.']);
        }

        return response()->noContent();
    }
}
