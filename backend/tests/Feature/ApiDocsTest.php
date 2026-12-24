<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ApiDocsTest extends TestCase
{
    /** Thêm, đổi hoặc bỏ route mà quên sửa docs/openapi.json thì test này báo. */
    public function test_openapi_file_matches_the_routes(): void
    {
        $documented = [];
        foreach (File::json(base_path('../docs/openapi.json'))['paths'] as $path => $methods) {
            foreach (array_keys($methods) as $method) {
                $documented[] = strtoupper($method)." api{$path}";
            }
        }

        $actual = [];
        foreach (Route::getRoutes() as $route) {
            if (str_starts_with($route->uri(), 'api/')) {
                $method = array_values(array_diff($route->methods(), ['HEAD', 'PATCH']))[0] ?? 'PATCH';
                $actual[] = "{$method} {$route->uri()}";
            }
        }

        $this->assertEqualsCanonicalizing($actual, $documented);
    }
}
