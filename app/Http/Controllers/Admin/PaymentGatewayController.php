<?php

namespace App\Http\Controllers\Admin;

use App\Billing\GatewayManager;
use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PaymentGatewayController extends Controller
{
    public function __construct(protected GatewayManager $manager) {}

    public function index(): Response
    {
        $registered = $this->manager->registered();
        $records = PaymentGateway::all()->keyBy('slug');

        $rows = collect($registered)
            ->map(function (string $class, string $slug) use ($records) {
                $record = $records->get($slug);
                $schema = $class::configSchema();
                $configured = $this->isConfigured($schema, $record);

                return [
                    'slug' => $slug,
                    'name' => $class::displayName(),
                    'is_enabled' => (bool) ($record?->is_enabled),
                    'mode' => $record?->mode ?? 'test',
                    'sort_order' => $record?->sort_order ?? 0,
                    'is_configured' => $configured,
                    'requires_config' => count($schema) > 0,
                ];
            })
            ->values();

        return Inertia::render('Admin/PaymentGateways/Index', [
            'gateways' => $rows,
            'webhook_urls' => [
                'stripe' => url('/api/webhooks/stripe'),
            ],
        ]);
    }

    public function edit(string $slug): Response
    {
        $registered = $this->manager->registered();
        abort_unless(isset($registered[$slug]), 404);

        $class = $registered[$slug];
        $record = PaymentGateway::firstOrNew(['slug' => $slug], [
            'name' => $class::displayName(),
            'is_enabled' => false,
            'mode' => 'test',
            'config' => [],
            'sort_order' => 0,
        ]);

        return Inertia::render('Admin/PaymentGateways/Edit', [
            'gateway' => [
                'slug' => $slug,
                'name' => $class::displayName(),
                'is_enabled' => (bool) $record->is_enabled,
                'mode' => $record->mode ?? 'test',
                'sort_order' => $record->sort_order ?? 0,
                'config' => $record->config ?? [],
                'schema' => $class::configSchema(),
            ],
            'webhook_url' => $slug === 'stripe' ? url('/api/webhooks/stripe') : null,
        ]);
    }

    public function update(Request $request, string $slug): RedirectResponse
    {
        $registered = $this->manager->registered();
        abort_unless(isset($registered[$slug]), 404);

        $class = $registered[$slug];
        $schema = $class::configSchema();

        $record = PaymentGateway::firstOrNew(['slug' => $slug]);
        $existingConfig = $record->config ?? [];

        $rules = [
            'is_enabled' => ['required', 'boolean'],
            'mode' => ['required', Rule::in(['test', 'live'])],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'config' => ['array'],
        ];
        foreach ($schema as $key => $field) {
            $required = $field['required'] ?? false;
            $isPassword = ($field['type'] ?? 'text') === 'password';
            $hasExisting = ! empty($existingConfig[$key]);
            // Allow blank submission for password fields when value already exists.
            $needed = $required && ! ($isPassword && $hasExisting);
            $rules["config.{$key}"] = [$needed ? 'required' : 'nullable', 'string'];
        }

        $data = $request->validate($rules);
        $incomingConfig = $data['config'] ?? [];

        foreach ($schema as $key => $field) {
            if (($field['type'] ?? 'text') === 'password' && empty($incomingConfig[$key]) && ! empty($existingConfig[$key])) {
                $incomingConfig[$key] = $existingConfig[$key];
            }
        }

        $record->fill([
            'name' => $class::displayName(),
            'is_enabled' => (bool) $data['is_enabled'],
            'mode' => $data['mode'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'config' => $incomingConfig,
        ])->save();

        return redirect()->route('admin.payment-gateways.index')->with('success', $class::displayName().' updated.');
    }

    public function toggle(Request $request, string $slug): RedirectResponse
    {
        $registered = $this->manager->registered();
        abort_unless(isset($registered[$slug]), 404);

        $class = $registered[$slug];
        $schema = $class::configSchema();

        $record = PaymentGateway::firstOrNew(['slug' => $slug], [
            'name' => $class::displayName(),
            'mode' => 'test',
            'config' => [],
        ]);

        if (! $record->is_enabled && ! $this->isConfigured($schema, $record)) {
            return back()->with('error', $class::displayName().' is not configured yet.');
        }

        $record->name = $class::displayName();
        $record->is_enabled = ! $record->is_enabled;
        $record->save();

        return back()->with('success', $class::displayName().($record->is_enabled ? ' enabled.' : ' disabled.'));
    }

    protected function isConfigured(array $schema, ?PaymentGateway $record): bool
    {
        if (empty($schema)) {
            return true;
        }
        $config = $record?->config ?? [];
        foreach ($schema as $key => $field) {
            if (($field['required'] ?? false) && empty($config[$key])) {
                return false;
            }
        }
        return true;
    }
}
