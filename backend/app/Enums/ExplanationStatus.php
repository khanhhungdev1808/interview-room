<?php

namespace App\Enums;

enum ExplanationStatus: string
{
    case Pending = 'pending';
    case Done = 'done';
    case Failed = 'failed';
}
