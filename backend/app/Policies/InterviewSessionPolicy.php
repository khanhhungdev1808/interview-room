<?php

namespace App\Policies;

use App\Models\InterviewSession;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class InterviewSessionPolicy
{
    /** Trả 404 thay vì 403 để không lộ buổi của người khác có tồn tại. */
    public function access(User $user, InterviewSession $session): Response
    {
        return $session->user_id === $user->id ? Response::allow() : Response::denyAsNotFound();
    }
}
