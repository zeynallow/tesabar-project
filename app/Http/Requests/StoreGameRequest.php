<?php

namespace App\Http\Requests;

use App\GameTypes\GameTypeRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGameRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $registry = app(GameTypeRegistry::class);
        $type = (string) $this->input('type');
        $typeKeys = array_keys($registry->all());

        $typeRules = $registry->has($type) ? $registry->get($type)->configRules() : [];

        return array_merge([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in($typeKeys)],
            'config' => ['required', 'array'],
            'is_active' => ['required', 'boolean'],
        ], $typeRules);
    }

    protected function prepareForValidation(): void
    {
        if (! is_array($this->input('config'))) {
            $this->merge(['config' => []]);
        }
    }
}
