<?php

namespace App\Enums;

enum SessionSource: string
{
    case Bank = 'bank';
    case JobDescription = 'job_description';
    case Weak = 'weak';
    case Review = 'review';
}
