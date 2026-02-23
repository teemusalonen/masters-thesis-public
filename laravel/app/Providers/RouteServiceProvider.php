<?php

namespace App\Providers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // You don't need the $namespace anymore, just define the route group directly.
        Route::prefix('')  // No prefix, you don't need '/api' or any other prefix.
            ->middleware('api')  // Keep the 'api' middleware group
            ->group(base_path('routes/api.php'));  // Load the routes from api.php
    }

    protected function mapApiRoutes()
    {
        Route::prefix('/')
            ->middleware('api')
            ->namespace($this->namespace)
            ->group(base_path('routes/api.php'));
    }
}