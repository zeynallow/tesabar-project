<?php

namespace App\Http\Controllers;

use App\Models\TenantInvitation;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class InvitationController extends Controller
{
    public function show(string $token): Response
    {
        $invitation = $this->findInvitation($token);

        return Inertia::render('Invitations/Show', [
            'invitation' => [
                'email' => $invitation->email,
                'role' => $invitation->role,
                'token' => $invitation->token,
                'tenant_name' => $invitation->tenant?->name,
                'inviter_name' => $invitation->inviter?->name,
                'expires_at' => $invitation->expires_at?->toIso8601String(),
            ],
            'already_authenticated' => Auth::check(),
        ]);
    }

    public function accept(Request $request, string $token): RedirectResponse
    {
        $invitation = $this->findInvitation($token);

        if (Auth::check()) {
            return redirect()->route('dashboard')->with('error', 'Please sign out before accepting an invitation.');
        }

        if (User::query()->whereRaw('LOWER(email) = ?', [strtolower($invitation->email)])->exists()) {
            return back()->withErrors(['email' => 'An account with this email already exists. Please sign in first.']);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = DB::transaction(function () use ($invitation, $data) {
            TenantContext::set($invitation->tenant_id);

            $user = User::create([
                'tenant_id' => $invitation->tenant_id,
                'name' => $data['name'],
                'email' => $invitation->email,
                'password' => Hash::make($data['password']),
                'role' => $invitation->role,
                'email_verified_at' => now(),
            ]);

            $invitation->update([
                'accepted_at' => now(),
                'accepted_by' => $user->id,
            ]);

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('dashboard')->with('success', "Welcome to {$invitation->tenant?->name}.");
    }

    protected function findInvitation(string $token): TenantInvitation
    {
        $invitation = TenantInvitation::withoutGlobalScopes()
            ->with(['tenant:id,name', 'inviter:id,name'])
            ->where('token', $token)
            ->first();

        abort_if($invitation === null, 404, 'Invitation not found.');
        abort_if($invitation->accepted_at !== null, 410, 'This invitation has already been accepted.');
        abort_if($invitation->isExpired(), 410, 'This invitation has expired.');

        return $invitation;
    }
}
