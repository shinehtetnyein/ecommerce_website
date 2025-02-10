<?php

namespace App\Http\Middleware;

use Illuminate\Support\Facades\Auth;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class Admin
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if(!Auth::guard('admin')->user()){
            return redirect('/admin')->with('error','You do not have admin access.');
        }
        return $next($request);
        // if (Auth::check() && Auth::user()->is_admin) {
        //     return $next($request);
        // }

        // // If not an admin, redirect to home page or any other page
        // return redirect('/index')->with('error', 'You do not have admin access.');
    }
}
