<?php

namespace App\Http\Requests;

use App\Support\RewardTypes;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRewardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->route('reward')->tenant_id === $this->user()->tenant_id;
    }

    public function rules(): array
    {
        $type = (string) $this->input('type');

        return array_merge([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in(RewardTypes::ALL)],
            'config' => ['nullable', 'array'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'per_user_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['required', 'boolean'],
        ], RewardTypes::configRules($type));
    }

    protected function prepareForValidation(): void
    {
        if (! is_array($this->input('config'))) {
            $this->merge(['config' => []]);
        }
    }
}
