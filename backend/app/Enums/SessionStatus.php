<?php

namespace App\Enums;

enum SessionStatus: string
{
    case Preparing = 'preparing';
    case InProgress = 'in_progress';
    case Completed = 'completed';
    case Failed = 'failed';
}
