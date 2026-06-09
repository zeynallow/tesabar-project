<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->route('store')->tenant_id === $this->user()->tenant_id;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'domain' => ['nullable', 'string', 'max:255', 'regex:/^[a-z0-9.\-]+(:[0-9]+)?$/i'],
            'allowed_origins' => ['nullable', 'array', 'max:25'],
            'allowed_origins.*' => ['string', 'max:255', 'regex:/^https?:\/\//i'],
            'logo_url' => ['nullable', 'url', 'max:2048'],
            'brand_primary' => ['required', 'string', 'regex:/^#[0-9a-f]{6}$/i'],
            'brand_secondary' => ['required', 'string', 'regex:/^#[0-9a-f]{6}$/i'],
            'currency' => ['required', 'string', Rule::in([
                'USD', 'EUR', 'GBP', 'AZN', 'TRY', 'RUB', 'UAH', 'AED', 'SAR',
            ])],
            'timezone' => ['required', 'string', Rule::in(timezone_identifiers_list())],
            'is_active' => ['required', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('allowed_origins'))) {
            $lines = preg_split('/\r?\n/', $this->input('allowed_origins')) ?: [];
            $this->merge([
                'allowed_origins' => array_values(array_filter(array_map('trim', $lines))),
            ]);
        }
    }
}
