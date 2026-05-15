<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;

class ApiTokenAuthServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        //
    }
    
    public function boot(): void
    {
        // This provider is deprecated - using Laravel Sanctum instead
        // Kept for reference only
        
        Auth::viaRequest('api-token', function (Request $request) {
            $token = $request->bearerToken();
            
            Log::info('🔐 ApiTokenAuthServiceProvider - Checking token', [
                'token' => $token ? substr($token, 0, 20) . '...' : 'MISSING',
                'full_token' => $token,
                'authorization_header' => $request->header('Authorization')
            ]);
            
            if (!$token) {
                Log::warning('     No bearer token found in request');
                return null;
            }
            
            $user = User::where('api_token', $token)->first();
            
            if ($user) {
                Log::info('   User found with token', ['user_id' => $user->id, 'email' => $user->email]);
            } else {
                Log::warning('     No user found with token', ['token' => substr($token, 0, 20) . '...']);
            }
            
            return $user;
        });
    }
}

