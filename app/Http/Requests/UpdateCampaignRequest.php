<?php

namespace App\Http\Requests;

use App\Models\Game;
use App\Models\Store;
use App\Support\CampaignDictionary;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->route('campaign')->tenant_id === $this->user()->tenant_id;
    }

    public function rules(): array
    {
        $tenantId = $this->user()->tenant_id;
        $campaignId = $this->route('campaign')->id;

        return [
            'name' => ['required', 'string', 'max:120'],
            'slug' => [
                'required', 'string', 'max:120', 'regex:/^[a-z0-9-]+$/',
                Rule::unique('campaigns', 'slug')
                    ->where('tenant_id', $tenantId)
                    ->ignore($campaignId),
            ],
            'store_id' => [
                'required',
                Rule::exists(Store::class, 'id')->where('tenant_id', $tenantId),
            ],
            'game_id' => [
                'required',
                Rule::exists(Game::class, 'id')->where('tenant_id', $tenantId),
            ],
            'status' => ['required', Rule::in(CampaignDictionary::STATUSES)],
            'priority' => ['required', 'integer', 'min:0', 'max:1000'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'participation_limit_per_user' => ['required', 'integer', 'min:1'],
            'global_participation_limit' => ['nullable', 'integer', 'min:1'],

            'rules' => ['array'],
            'rules.*.rule_type' => ['required', Rule::in(CampaignDictionary::RULE_TYPES)],
            'rules.*.operator' => ['required', Rule::in(CampaignDictionary::RULE_OPERATORS)],
            'rules.*.value' => ['required', 'array'],

            'triggers' => ['array', 'min:1'],
            'triggers.*.trigger_type' => ['required', Rule::in(CampaignDictionary::TRIGGER_TYPES)],
            'triggers.*.config' => ['nullable', 'array'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $slug = $this->input('slug');
        if (! $slug && $this->input('name')) {
            $this->merge(['slug' => Str::slug((string) $this->input('name'))]);
        }
        if (! is_array($this->input('rules'))) {
            $this->merge(['rules' => []]);
        }
        if (! is_array($this->input('triggers'))) {
            $this->merge(['triggers' => []]);
        }
    }
}
