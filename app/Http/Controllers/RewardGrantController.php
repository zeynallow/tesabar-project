<?php

namespace App\Http\Controllers;

use App\Exceptions\RewardUnavailableException;
use App\Models\RewardGrant;
use App\Services\RewardGrantService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RewardGrantController extends Controller
{
    public function __construct(protected RewardGrantService $service) {}

    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $search = trim((string) $request->query('q', ''));

        $query = RewardGrant::query()
            ->with(['reward:id,name,type', 'campaign:id,name', 'participant:id,store_id,country'])
            ->orderByDesc('id');

        if (in_array($status, [
            RewardGrant::STATUS_ISSUED,
            RewardGrant::STATUS_USED,
            RewardGrant::STATUS_EXPIRED,
            RewardGrant::STATUS_REVOKED,
        ], true)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where('code', 'like', '%'.$search.'%');
        }

        $paginator = $query->paginate(25)->withQueryString();

        $grants = $paginator->through(fn (RewardGrant $g) => [
            'id' => $g->id,
            'code' => $g->code,
            'status' => $g->status,
            'issued_at' => $g->issued_at?->toIso8601String(),
            'used_at' => $g->used_at?->toIso8601String(),
            'expires_at' => $g->expires_at?->toIso8601String(),
            'is_expired' => $g->expires_at !== null && $g->expires_at->isPast() && $g->status !== RewardGrant::STATUS_USED,
            'reward' => $g->reward ? ['id' => $g->reward->id, 'name' => $g->reward->name, 'type' => $g->reward->type] : null,
            'campaign' => $g->campaign ? ['id' => $g->campaign->id, 'name' => $g->campaign->name] : null,
            'participant' => $g->participant ? ['id' => $g->participant->id, 'country' => $g->participant->country] : null,
        ]);

        return Inertia::render('Rewards/Grants', [
            'grants' => $grants,
            'filters' => [
                'status' => $status,
                'q' => $search,
            ],
            'statuses' => [
                ['value' => RewardGrant::STATUS_ISSUED, 'label' => 'Issued'],
                ['value' => RewardGrant::STATUS_USED, 'label' => 'Used'],
                ['value' => RewardGrant::STATUS_EXPIRED, 'label' => 'Expired'],
                ['value' => RewardGrant::STATUS_REVOKED, 'label' => 'Revoked'],
            ],
        ]);
    }

    public function markUsed(RewardGrant $grant): RedirectResponse
    {
        try {
            $this->service->markUsed($grant, source: 'admin');
        } catch (RewardUnavailableException $e) {
            return back()->with('error', 'Grant cannot be marked used: '.$e->getMessage());
        }

        return back()->with('success', 'Grant marked as used.');
    }

    public function revoke(RewardGrant $grant): RedirectResponse
    {
        try {
            $this->service->revoke($grant, reason: 'admin_revoke');
        } catch (RewardUnavailableException $e) {
            return back()->with('error', 'Grant cannot be revoked: '.$e->getMessage());
        }

        return back()->with('success', 'Grant revoked.');
    }
}
