<?php

namespace App\Http\Controllers;

use App\Models\TenantInvitation;
use App\Models\User;
use App\Notifications\TeamInvitationNotification;
use App\Services\UsageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    protected const ROLES = [User::ROLE_OWNER, User::ROLE_ADMIN, User::ROLE_MEMBER];

    public function __construct(protected UsageService $usage) {}

    public function index(Request $request): Response
    {
        $tenantId = $request->user()->tenant_id;

        $members = User::query()
            ->where('tenant_id', $tenantId)
            ->orderBy('id')
            ->get(['id', 'name', 'email', 'role', 'created_at'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role,
                'is_self' => $u->id === $request->user()->id,
                'joined_at' => $u->created_at?->toIso8601String(),
            ]);

        $invitations = TenantInvitation::query()
            ->whereNull('accepted_at')
            ->where('expires_at', '>', now())
            ->with('inviter:id,name')
            ->orderByDesc('id')
            ->get(['id', 'email', 'role', 'invited_by', 'expires_at', 'created_at'])
            ->map(fn (TenantInvitation $i) => [
                'id' => $i->id,
                'email' => $i->email,
                'role' => $i->role,
                'invited_by' => $i->inviter?->name,
                'expires_at' => $i->expires_at?->toIso8601String(),
                'created_at' => $i->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Settings/Team', [
            'members' => $members,
            'invitations' => $invitations,
            'roles' => [
                ['value' => User::ROLE_ADMIN, 'label' => 'Admin', 'description' => 'Full access except billing & team removal.'],
                ['value' => User::ROLE_MEMBER, 'label' => 'Member', 'description' => 'Manage campaigns, games and rewards.'],
            ],
            'can' => [
                'manage' => $request->user()->canManageTeam(),
                'transfer_ownership' => $request->user()->isOwner(),
            ],
        ]);
    }

    public function invite(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);

        $tenant = $request->user()->tenant;
        if ($tenant && ! $this->usage->canCreate($tenant, 'max_team_members')) {
            return back()->with('error', $this->usage->limitMessage($tenant, 'max_team_members'));
        }

        $data = $request->validate([
            'email' => ['required', 'email:rfc', 'max:255'],
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_MEMBER])],
        ]);

        $tenantId = $request->user()->tenant_id;

        $existing = User::query()
            ->where('tenant_id', $tenantId)
            ->whereRaw('LOWER(email) = ?', [Str::lower($data['email'])])
            ->exists();
        if ($existing) {
            return back()->withErrors(['email' => 'This person is already on your team.']);
        }

        if (User::query()->whereRaw('LOWER(email) = ?', [Str::lower($data['email'])])->exists()) {
            return back()->withErrors(['email' => 'A user with this email already has an account.']);
        }

        $invitation = TenantInvitation::create([
            'tenant_id' => $tenantId,
            'invited_by' => $request->user()->id,
            'email' => $data['email'],
            'role' => $data['role'],
            'token' => Str::random(48),
            'expires_at' => Carbon::now()->addDays(7),
        ]);

        Notification::route('mail', $invitation->email)
            ->notify(new TeamInvitationNotification($invitation));

        return back()->with('success', "Invitation sent to {$invitation->email}.");
    }

    public function resendInvite(Request $request, TenantInvitation $invitation): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($invitation->tenant_id === $request->user()->tenant_id, 403);

        if ($invitation->accepted_at !== null) {
            return back()->withErrors(['invitation' => 'Invitation already accepted.']);
        }

        $invitation->update([
            'token' => Str::random(48),
            'expires_at' => Carbon::now()->addDays(7),
        ]);

        Notification::route('mail', $invitation->email)
            ->notify(new TeamInvitationNotification($invitation));

        return back()->with('success', 'Invitation resent.');
    }

    public function cancelInvite(Request $request, TenantInvitation $invitation): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($invitation->tenant_id === $request->user()->tenant_id, 403);

        $invitation->delete();

        return back()->with('success', 'Invitation cancelled.');
    }

    public function updateRole(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($user->tenant_id === $request->user()->tenant_id, 403);

        $data = $request->validate([
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_MEMBER])],
        ]);

        if ($user->id === $request->user()->id) {
            return back()->withErrors(['role' => 'You cannot change your own role.']);
        }

        if ($user->isOwner()) {
            return back()->withErrors(['role' => 'Owners cannot be demoted from this screen.']);
        }

        $user->update(['role' => $data['role']]);

        return back()->with('success', "{$user->name} is now {$data['role']}.");
    }

    public function removeMember(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($user->tenant_id === $request->user()->tenant_id, 403);

        if ($user->id === $request->user()->id) {
            return back()->withErrors(['member' => 'You cannot remove yourself.']);
        }

        if ($user->isOwner()) {
            return back()->withErrors(['member' => 'Owner cannot be removed.']);
        }

        $user->delete();

        return back()->with('success', 'Member removed.');
    }
}
