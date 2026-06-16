<?php

namespace App\Billing;

use App\Billing\Contracts\GatewayDriver;
use App\Models\PaymentGateway;
use Illuminate\Support\Collection;
use RuntimeException;

class GatewayManager
{
    /** @var array<string, class-string<GatewayDriver>> */
    protected array $drivers = [];

    /** @param class-string<GatewayDriver> $class */
    public function register(string $class): void
    {
        $this->drivers[$class::slug()] = $class;
    }

    /** @return array<string, class-string<GatewayDriver>> */
    public function registered(): array
    {
        return $this->drivers;
    }

    /**
     * Metadata for all registered drivers (for admin UI).
     * @return array<int, array{slug:string,name:string,schema:array,record:?PaymentGateway}>
     */
    public function catalog(): array
    {
        $records = PaymentGateway::all()->keyBy('slug');

        return collect($this->drivers)
            ->map(fn (string $class, string $slug) => [
                'slug' => $slug,
                'name' => $class::displayName(),
                'schema' => $class::configSchema(),
                'record' => $records->get($slug),
            ])
            ->values()
            ->all();
    }

    /** Enabled & registered gateways (DB rows). */
    public function enabledRecords(): Collection
    {
        return PaymentGateway::query()
            ->where('is_enabled', true)
            ->whereIn('slug', array_keys($this->drivers))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    public function default(): GatewayDriver
    {
        $record = $this->enabledRecords()->first();

        if (! $record) {
            throw new RuntimeException('No enabled payment gateway. Configure one in Admin → Payment Gateways.');
        }

        return $this->makeFromRecord($record);
    }

    public function driver(?string $slug = null): GatewayDriver
    {
        if ($slug === null) {
            return $this->default();
        }

        $record = PaymentGateway::where('slug', $slug)->where('is_enabled', true)->first();

        if (! $record) {
            throw new RuntimeException("Payment gateway [{$slug}] is not enabled.");
        }

        return $this->makeFromRecord($record);
    }

    protected function makeFromRecord(PaymentGateway $record): GatewayDriver
    {
        $class = $this->drivers[$record->slug] ?? null;

        if (! $class) {
            throw new RuntimeException("Driver for [{$record->slug}] is not registered.");
        }

        return new $class($record->config ?? [], $record->mode);
    }
}
