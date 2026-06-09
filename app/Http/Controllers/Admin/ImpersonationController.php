<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ImpersonationController extends Controller
{
    public const SESSION_KEY = 'impersonator_id';

    public function start(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();
        abort_unless($admin && $admin->isSuperAdmin(), 403);

        if ($user->id === $admin->id) {
            return back()->with('error', 'You are already this user.');
        }
        if ($user->isSuperAdmin()) {
            return back()->with('error', 'Cannot impersonate another super-admin.');
        }
        if ($user->tenant_id === null) {
            return back()->with('error', 'User has no tenant.');
        }

        $request->session()->put(self::SESSION_KEY, $admin->id);

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put(self::SESSION_KEY, $admin->id);

        return redirect()->route('dashboard')->with('success', "Now viewing as {$user->name}.");
    }

    public function stop(Request $request): RedirectResponse
    {
        $impersonatorId = $request->session()->pull(self::SESSION_KEY);
        abort_unless($impersonatorId, 404, 'Not impersonating.');

        $admin = User::query()->find($impersonatorId);
        abort_unless($admin && $admin->isSuperAdmin(), 403);

        Auth::login($admin);
        $request->session()->regenerate();

        return redirect()->route('admin.tenants.index')->with('success', 'Returned to admin session.');
    }
}
