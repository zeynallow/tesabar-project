<?php

namespace App\Http\Controllers;

use App\Models\Reward;
use App\Models\RewardCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class RewardCodeController extends Controller
{
    public function store(Request $request, Reward $reward): RedirectResponse
    {
        abort_unless($reward->tenant_id === $request->user()->tenant_id, 403);

        $data = $request->validate([
            'codes' => ['required', 'string', 'max:200000'],
        ]);

        $raw = preg_split('/[\r\n,;\t ]+/', $data['codes']) ?: [];
        $codes = [];
        foreach ($raw as $line) {
            $clean = strtoupper(trim((string) $line));
            if ($clean === '' || strlen($clean) > 64) {
                continue;
            }
            $codes[$clean] = true;
        }

        if ($codes === []) {
            return back()->with('error', 'No valid codes detected.');
        }

        $existing = RewardCode::query()
            ->where('reward_id', $reward->id)
            ->whereIn('code', array_keys($codes))
            ->pluck('code')
            ->all();

        $now = Carbon::now();
        $rows = [];
        foreach (array_keys($codes) as $code) {
            if (in_array($code, $existing, true)) {
                continue;
            }
            $rows[] = [
                'tenant_id' => $reward->tenant_id,
                'reward_id' => $reward->id,
                'code' => $code,
                'status' => RewardCode::STATUS_AVAILABLE,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        if ($rows !== []) {
            DB::table('reward_codes')->insert($rows);
        }

        $imported = count($rows);
        $skipped = count($codes) - $imported;

        return back()->with(
            'success',
            "Imported {$imported} code(s)."
            .($skipped > 0 ? " Skipped {$skipped} duplicate(s)." : ''),
        );
    }

    public function destroy(Request $request, Reward $reward, RewardCode $code): RedirectResponse
    {
        abort_unless($reward->tenant_id === $request->user()->tenant_id, 403);
        abort_unless($code->reward_id === $reward->id, 404);

        if ($code->status !== RewardCode::STATUS_AVAILABLE) {
            return back()->with('error', 'Only unassigned codes can be deleted.');
        }

        $code->delete();

        return back()->with('success', 'Code removed.');
    }
}
