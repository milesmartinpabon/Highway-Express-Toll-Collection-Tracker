<?php

namespace App\Http\Requests\Concerns;

trait NormalizesHighwayInput
{
    protected function cleanInputString(mixed $value): mixed
    {
        return is_string($value) ? $this->trimInputString(strip_tags($value)) : $value;
    }

    protected function trimInputString(mixed $value): mixed
    {
        return is_string($value) ? trim($value) : $value;
    }

    protected function cleanIdentifier(mixed $value): mixed
    {
        $value = $this->cleanInputString($value);

        return is_string($value) ? mb_strtoupper($value) : $value;
    }
}
