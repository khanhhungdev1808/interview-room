<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;

class AccountController extends Controller
{
    public function show(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function update(Request $request): UserResource
    {
        $request->user()->update($request->validate(['name' => ['required', 'string', 'max:100']]));

        return new UserResource($request->user());
    }

    public function password(Request $request): Response
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'current_password:web'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);
        $request->user()->update(['password' => $data['password']]);

        return response()->noContent();
    }

    /** Xoá tài khoản kéo theo mọi buổi phỏng vấn nhờ khoá ngoại cascade. */
    public function destroy(Request $request): Response
    {
        $request->validate(['current_password' => ['required', 'string', 'current_password:web']]);
        $user = $request->user();

        Auth::guard('web')->logout();
        $user->delete();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
