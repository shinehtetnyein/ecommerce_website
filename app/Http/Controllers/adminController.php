<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Message;
use App\Models\Order;
use App\Models\orderDetail;
use App\Models\Product;
use App\Models\product_details;
use App\Models\User;
use Illuminate\Support\Facades\Session;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class adminController extends Controller
{
    //
    public function index(){
        return view("admin/index");
    }

    public function indexPost(Request $request)
    {
        $request->validate([
            'email'=>'required',
            'password'=>'required',
        ]);
        $admin = Admin::where(['email' => $request->email])->count();
        if($admin){
            $result = $request->only('email','password');
            if(auth('admin')->attempt($result)){
                // session()->put('admin', $admin);
                return redirect('admin/dashboard');
            }
            return back()->withErrors(['errors'=>'email and password are not match']);
        }
        return back()->withErrors(['errors' => 'Please enter your email']);
    }

    public function dashboard(){
        // Sale By Days
        $saleByDays= Order::select(
            DB::raw('DAY(created_at) as day'),
            DB::raw('COUNT(*) as total')
        )
        ->whereYear('created_at', now()->year)
        ->where('order_status','deliver')
        ->groupBy('day')
        ->get();
        $s_days = $saleByDays->pluck('day');
        $s_totals = $saleByDays->pluck('total');
        $user = User::count();
        $order = Order::where('order_status',"=",'pending')->count();
        $message =Message::count();
        $sales = orderDetail::join('products','order_details.product_id','=','products.id')
                // ->whereMonth('order_details.created_at',now()->month)
                ->selectRaw('sum(products.price * order_details.qty) as saleAmount')
                ->value('saleAmount');

        // Order By Days
        $orderByDays= Order::select(
            DB::raw('DAY(updated_at) as day'),
            DB::raw('COUNT(*) as total')
        )
        ->whereYear('created_at', now()->year)
        ->where('order_status','deliver')
        ->groupBy('day')
        ->get();
        $o_days = $orderByDays->pluck('day');
        $o_totals = $orderByDays->pluck('total');

        // dd($days,$totals);
        return view('admin.dashboard',[
            'sale_days'=>$s_days,
            'sale_totals'=>$s_totals,
            'order_days'=>$o_days,
            'order_totals'=>$o_totals,
            'users'=>$user,
            'orders'=>$order,
            'messages'=>$message,
            'sales'=>$sales
        ]);
    }

    public function order(){
        $orders = Order::join('users','orders.user_id','=','users.id')
            ->join('order_details','orders.order_id','=','order_details.order_id')
            ->join('products','order_details.product_id','=','products.id')
            ->where('order_status','pending')
            ->select('users.name','orders.*','products.*','order_details.*')
            ->get();

        return view('admin.order',['orders'=>$orders]);
    }

    // public function changeStatus($order_id){
    //     Order::where('order_id',$order_id)->update(['order_status'=>'deliver']);
    //     return redirect('admin/order');
    // }

    public function changeStatus($order_id){
        Order::where('order_id',$order_id)->update(['order_status'=>'Deliver']);
        $orders =    Order::join('users','orders.user_id','=','users.id')
                    ->join('order_details','orders.order_id','=','order_details.order_id')
                    ->join('products','order_details.product_id','=','products.id')
                    ->where('order_status','pending')
                    ->select('users.name','orders.*','products.*','order_details.*')
                    ->paginate(6);


        return redirect("admin/order")->withInput(['orders'=>$orders]);
    }

    public function modifyProduct(){
        $products = Product::join('product_details','products.id','=','product_details.product_id')
                    ->paginate(4);

        return view('admin.product',['modifyProducts'=>$products]);
    }

    public function newProduct(){
        return view('admin.newProduct');
    }

    public function newDetail(){
    return view('admin.addDetail');
}
public function saveDetail(Request $request){
      $pid =  Product::max('id');
        $detail = new product_details();
        $detail -> product_id = $pid;
        $detail -> color = $request->color;
        $detail -> stock_qty = $request->stock_qty;
        $detail -> save();

        return back()->withErrors(['error'=>'New color and qty inserted']);
}

    public function addNew(Request $request){
        $data = new Product();
        $data->category=$request->category;
        $data->brand=$request->brand;
        $data->price=$request->price;
        $data->stockqty=0;

        if ($request->hasFile('img_name')) {
            $file = $request->file('img_name');
            $fileName = $file->getClientOriginalName();
            $request-> img_name->move(public_path('image'), $fileName );
            $data->img_name = $fileName ;
        }

    $data->save();
    $id = Product::max('id');
    $detail = new product_details();
    $detail -> product_id=$id;
    $detail -> color = $request->color;
    $detail -> stock_qty = $request->stock_qty;
    $detail -> save();

    return back()->withErrors(['error'=>'New Product inserted']);
    }

    public function customer(){
        $users = User::paginate(4);
        return view('admin.customer',['users'=>$users]);
    }

    public function saleList(){
        $orders =    Order::join('users','orders.user_id','=','users.id')
                        ->join('order_details','orders.order_id','=','order_details.order_id')
                        ->join('products','order_details.product_id','=','products.id')
                        ->where('order_status','deliver')
                        ->select('users.name','orders.*','products.*','order_details.*')
                        ->paginate(6);

        return view('admin.saleList',['orders'=>$orders]);
    }

    public function message(){
        $message = Message::join('users','messages.user','=','users.id')
                            ->select('users.name','users.email','messages.*')
                            ->get();
                            return view('admin.message',['messages'=>$message]);
    }

    public function messageDel($message_id){
        Message::where('id',$message_id)->delete();
        return back();
    }

    public function logout(){
        Auth::forgetUser();
        Session::getHandler()->gc(0);
        return redirect('/admin');
    }

    public function searchProduct(Request $request){
       $products = Product::join('product_details','products.id','=','product_details.product_id')
                ->where('products.category','LIKE','%'.$request->search)
                ->orWhere ('products.brand','LIKE','%',$request->search)
                ->select('products.*','product_details.color','product_details.stock_qty')
                ->get();
        return view('admin.search',['admin_products'=>$products]);
    }

    public function delete($pid,$color){
       product_details::where('product_id',$pid)
                        ->where('color',$color)
                        ->delete();
                        return back();

    }


    public function edit($pid,$pd_id){
        $product = Product::join('product_details', 'products.id','=','product_details.product_id')
        ->where('products.id',$pid)
        ->where('product_details.id',$pd_id)
        -> select('products.*', 'product_details.id as pd_id', 'product_details.stock_qty','product_details.color' )
        ->get();
        return view('admin.edit',['products'=>$product]);
    }



    public function account(){
        return view('admin.adminAccount');
    }

    public function createAccount(Request $request){
        $admin=new Admin();
        $admin->name=$request->name;
        $admin->email=$request->email;
        $admin->password=$request->password;
        $admin->save();
        return back()->withErrors(['errors'=>'Create Account successfully']);
       }

    public function profile(){

        $admin = Admin::where('id',auth('admin')->user()->id)->get();
        return view('admin.profile',['admins'=>$admin]);
    }

    public function updatePf(Request $request){
         Admin::where('id',auth('admin')->user()->id)->update(['name'=> $request->name,'email'=>$request->email,'password'=> Hash::make($request->password)]);
        return redirect('/admin')->withErrors(['error'=>'Update Successful']);
    }

}
