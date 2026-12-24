<?php

namespace App\Enums;

enum SummaryStatus: string
{
    case Pending = 'pending';
    case Done = 'done';
    case Failed = 'failed';
}
