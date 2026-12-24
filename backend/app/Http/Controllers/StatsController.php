<?php

namespace App\Http\Controllers;

use App\Services\StatsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StatsController extends Controller
{
    public function __invoke(Request $request, StatsService $stats): JsonResponse
    {
        return response()->json(['data' => $stats->for($request->user())]);
    }
}
