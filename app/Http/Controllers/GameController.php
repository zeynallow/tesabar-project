<?php

namespace App\Http\Controllers;

use App\GameTypes\GameTypeRegistry;
use App\Http\Requests\StoreGameRequest;
use App\Http\Requests\UpdateGameRequest;
use App\Models\Game;
use App\Models\Reward;
use App\Services\UsageService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class GameController extends Controller
{
    public function __construct(
        protected GameTypeRegistry $registry,
        protected UsageService $usage,
    ) {}

    public function index(): Response
    {
        $games = Game::query()
            ->orderByDesc('id')
            ->get(['id', 'name', 'type', 'is_active', 'updated_at']);

        return Inertia::render('Games/Index', [
            'games' => $games,
            'types' => $this->registry->options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Games/Create', [
            'types' => $this->registry->options(),
            'defaults' => $this->typeDefaults(),
            'rewards' => $this->rewardOptions(),
        ]);
    }

    public function store(StoreGameRequest $request): RedirectResponse
    {
        $tenant = $request->user()->tenant;
        if ($tenant && ! $this->usage->canCreate($tenant, 'max_games')) {
            return back()->with('error', $this->usage->limitMessage($tenant, 'max_games'));
        }

        Game::create($request->validated());

        return redirect()
            ->route('games.index')
            ->with('success', 'Game created.');
    }

    public function edit(Game $game): Response
    {
        return Inertia::render('Games/Edit', [
            'game' => [
                'id' => $game->id,
                'name' => $game->name,
                'type' => $game->type,
                'config' => $game->config,
                'is_active' => $game->is_active,
            ],
            'types' => $this->registry->options(),
            'defaults' => $this->typeDefaults(),
            'rewards' => $this->rewardOptions(),
        ]);
    }

    public function update(UpdateGameRequest $request, Game $game): RedirectResponse
    {
        $game->update($request->validated());

        return redirect()
            ->route('games.index')
            ->with('success', 'Game updated.');
    }

    public function destroy(Game $game): RedirectResponse
    {
        $game->delete();

        return redirect()
            ->route('games.index')
            ->with('success', 'Game deleted.');
    }

    protected function typeDefaults(): array
    {
        $defaults = [];
        foreach ($this->registry->all() as $type) {
            $defaults[$type->key()] = $type->defaultConfig();
        }

        return $defaults;
    }

    protected function rewardOptions(): array
    {
        return Reward::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type'])
            ->map(fn (Reward $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'type' => $r->type,
            ])
            ->all();
    }
}
