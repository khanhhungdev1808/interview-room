<?php

namespace App\Enums;

enum FollowUpStatus: string
{
    case Grading = 'grading';
    case Done = 'done';
    case Failed = 'failed';
}
