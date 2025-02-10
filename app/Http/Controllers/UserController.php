<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use App\Models\Product;
use Illuminate\Support\Facades\Auth;
class UserController extends Controller
{
    //
    public function index()
    {
        return view('ecommerce.index');
    }

    public function orderlist()
    {
        return view('ecommerce.order');
    }

    public function current_order()
    {
        return view('ecommerce.currentOrder');
    }

    public function contact()
    {
        return view('ecommerce.contactUs');
    }

    public function login()
    {
        return view('ecommerce.login');
    }

    public function loginPost(Request $request){
        $request->validate([
            'email'=> 'required',
            'password'=> 'required',
        ]);
        $user = User::where('email', $request->email)->first();
        if($user){
            // $user->email = $request->email;
            // $user->password = bcrypt($request->password);
            $result = $request->only('email','password');
            if(Auth::attempt($result)){
                session()->put('user', $user);
                $products = Product::latest()->get();
                // return view('ecommerce.login');
                return view('/ecommerce/index',['new_products'=>$products]);
            }
            return back()->withErrors(['errors'=>'email and password are not match']);
        }
        return back()->withErrors(['errors' => 'Please enter your email']);
    }

    public function logOut(Request $request){
        session()->forget('user');
        return view('/ecommerce.login');
    }

    public function search()
    {
        return view('ecommerce.search');
    }

    public function register()
    {
        return view('ecommerce.register');
    }

    public function registerPost(Request $request)
    {
        $request->validate([
            'name' => 'required',
            'email' => 'required|email|unique:users',
            'password' => 'required|confirmed'
        ]);
        $data['name'] = $request->name;
        $data['email'] = $request->email;
        $data['password'] = $request->password;
        $user = User::create($data);
        if ($user) {
            return view('ecommerce.login');

        } else {
            return back()->withErrors(['errors' => 'Registration was failed']);
        }
    }

    public function contactMsg(){
        if (session()->has('user')) {
            return view('ecommerce.contactUs');
        }
        else
        return redirect('/ecommerce/login');
    }

    public function saveMessage(Request $request){
        $data = new Message();
        $data->user=session()->get('user')->id;
        $data->msg=$request->msg;
        $data->save();
        return back()->withErrors(['errors'=>"Message sent successfully"]);
    }
}
