<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        try {
            // Validate input
            $validator = Validator::make($request->all(), [
                'email' => 'required|email',
                'password' => 'required|min:6',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => $validator->errors()->first(),
                ], 422);
            }

            // Find user by email
            $user = User::where('email', $request->email)->first();

            // Debug logging
            Log::debug('Login attempt', [
                'email' => $request->input('email'),
                'user_found' => $user ? 'yes' : 'no',
                'user_id' => $user?->id,
                'user_role' => $user?->role,
            ]);

            if (!$user) {
                Log::warning('Login failed: user not found', ['email' => $request->input('email')]);
                return response()->json([
                    'error' => 'Hmm, those credentials don\'t match our records. Please double-check your email and password.',
                ], 401);
            }

            if (!Hash::check($request->input('password'), $user->password)) {
                Log::warning('Login failed: password mismatch', ['email' => $request->input('email'), 'user_id' => $user->id]);
                return response()->json([
                    'error' => 'Hmm, those credentials don\'t match our records. Please double-check your email and password.',
                ], 401);
            }

            // Generate Sanctum token
            $token = $user->createToken('auth_token')->plainTextToken;

            Log::info('Login successful', ['email' => $request->input('email'), 'user_id' => $user->id]);

            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'email' => $user->email,
                    'firstName' => $user->first_name,
                    'lastName' => $user->last_name,
                    'role' => $user->role,
                ],
                'token' => $token,
            ], 200);
        } catch (\Exception $e) {
            Log::error('Login exception', ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
            return response()->json([
                'error' => 'Login failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Register/Signup user
     */
    public function signup(Request $request)
    {
        try {
            // Validate input
            $validator = Validator::make($request->all(), [
                'firstName' => 'required|string|min:2',
                'lastName' => 'nullable|string',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|min:6',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => $validator->errors()->first(),
                ], 422);
            }

            // Create user
            $user = User::create([
                'first_name' => $request->input('firstName'),
                'last_name' => $request->input('lastName') ?? '',
                'email' => $request->input('email'),
                'password' => Hash::make($request->input('password')),
            ]);

            // Generate Sanctum token (same as login)
            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'email' => $user->email,
                    'firstName' => $user->first_name,
                    'lastName' => $user->last_name,
                    'role' => $user->role,
                ],
                'token' => $token,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Signup failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Logout user
     */
    public function logout(Request $request)
    {
        try {
            $user = $request->user();
            if ($user) {
                // Revoke all tokens
                $user->tokens()->delete();
            }

            return response()->json([
                'message' => 'Logged out successfully',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Logout failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Forgot password - send reset link
     */
    public function forgotPassword(Request $request)
    {
        try {
            // Validate input
            $validator = Validator::make($request->all(), [
                'email' => 'required|email',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => $validator->errors()->first(),
                ], 422);
            }

            // Find user
            $user = User::where('email', $request->input('email'))->first();

            if (!$user) {
                // Don't reveal if email exists for security
                return response()->json([
                    'message' => 'If an account exists with this email, a password reset link will be sent.',
                ], 200);
            }

            // Generate reset token
            $resetToken = Str::random(60);
            $user->update(['reset_token' => $resetToken, 'reset_token_expires_at' => now()->addHours(1)]);

            // TODO: Send email with reset link
            // Mail::send('emails.reset-password', ['token' => $resetToken, 'user' => $user], function($message) use ($user) {
            //     $message->to($user->email)->subject('Password Reset Link');
            // });

            return response()->json([
                'message' => 'Password reset link sent to your email',
                'resetToken' => $resetToken, // For development only - remove in production
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Forgot password failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Reset password
     */
    public function resetPassword(Request $request)
    {
        try {
            // Validate input
            $validator = Validator::make($request->all(), [
                'token' => 'required|string',
                'newPassword' => 'required|min:6',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => $validator->errors()->first(),
                ], 422);
            }

            // Find user with valid reset token
            $user = User::where('reset_token', $request->input('token'))
                ->where('reset_token_expires_at', '>', now())
                ->first();

            if (!$user) {
                return response()->json([
                    'error' => 'Invalid or expired reset token',
                ], 401);
            }

            // Update password
            $user->update([
                'password' => Hash::make($request->input('newPassword')),
                'reset_token' => null,
                'reset_token_expires_at' => null,
            ]);

            return response()->json([
                'message' => 'Password reset successfully',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Password reset failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get current user
     */
    public function getCurrentUser(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'error' => 'Unauthorized',
                ], 401);
            }

            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'email' => $user->email,
                    'firstName' => $user->first_name,
                    'lastName' => $user->last_name,
                    'role' => $user->role,
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to get user: ' . $e->getMessage(),
            ], 500);
        }
    }
}
