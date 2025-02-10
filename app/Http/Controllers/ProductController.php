<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Product;
use App\Models\product_details;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\orderDetail;


class ProductController extends Controller
{
    public function newProduct()
    {
        $products = Product::latest()->limit(6)->get();
        return view('ecommerce.index', ['new_products' => $products]);
    }

    // public function trendProduct()
    // {
    //     $t_products = Product::latest()->limit(6)->get();
    //     return view('ecommerce.index', ['products' => $t_products]);
    // }

    public function showProduct()
    {
        $p = Product::paginate(6);
        return view('ecommerce.product', ['products' => $p]);
    }

    // public function search()
    // {
    //     return view('ecommerce.search');
    // }

    public function searchProduct(Request $request){
        $request ->validate([
            'search'=> 'required',
        ]);
        $product = Product::where('category','like','%'. $request->search . '%')->paginate(6); 
        if($product){
            return view('ecommerce.search',['searchProduct'=>$product]);
        } 
        // return redirect('ecommerce.search')->withErrors(['errors' => 'Products not found']);s
    }

    

    public function detailProduct($id){
        $product = Product::where('id',$id)->get();
        // $product = Trend::where('id',$id)->get();
        $color = product_details::where('product_id',$id)->get();

        return view('ecommerce.detail',['product'=>$product,'color'=>$color]);
    }

    public function cartList()
    {
        $user= session()->get('user');
        if($user){
            $user_id = $user->id;
            $cartList = DB::table('carts')
            ->join('products','carts.product_id','=','products.id',)
            ->where ('carts.user_id',$user_id)
            ->select('products.*','carts.color','carts.qty','carts.id as cart_id')
            ->get();
            return view('ecommerce.cartList',['list'=> $cartList]);
        }
        return back();

    }

    public function AddToCart(Request $request,$id){
        if(session()->get('user')){
            $request->validate([
                'color'=> 'required',
                'quantity'=>'required'
            ]);
            $data['user_id']=session()->get('user')->id;
            $data['product_id']=$id;
            $data['color']=$request->color;
            $data['qty']=$request->quantity;
            $cart = Cart::create($data);
            if($cart){
                return back()->with(['messages'=>'Adding Successful']);  
            }else{
                return back()->withErrors(['errors'=>"Your process was failed"]);
            }
        }else{
            return redirect('/ecommerce/login');
        }
    }

    public function increaseCart($id,$qty){
        Cart::where('id',$id)->update(["qty"=>($qty+1)]);
        return redirect()->back();
    }

    public function decreaseCart($id,$qty){
       if($qty > 1){
        Cart::where('id',$id)->update(["qty"=>($qty-1)]);
        return redirect()->back();
       }
       return back();
        // // Find the cart item by its ID
        // $cartItem = Cart::find($id);

        // // Check if the cart item exists
        // if ($cartItem > 1) {
        //     // Increment the quantity
        //     $cartItem->qty -= 1;
        //     // Save the updated cart item
        //     $cartItem->save();
        // }

        // // Redirect back to the cart page (or wherever appropriate)
        // return redirect()->back()->with('success', 'Item quantity increased successfully!');
    }

    public function RemoveCart($id){
        Cart::destroy($id);
        return redirect()->back();
    }

    public function checkOut($total){
        return view('ecommerce.checkout',['total'=>$total]);
        
        }
        
        public function currentOrder(Request $request){ //order table htal order htae dar
            $request->validate([
                'address'=> 'required',
                'phone'=> 'required',
                'payment'=> 'required',
            ]);
        
            $id =DB::table('orders')->count('order_id');
            $DATA = new Order( $request->all());
            $oid=   "o" . ($id+1);
            $DATA -> user_id =  session()->get("user")->id;
            $DATA -> order_id= $oid;
            $DATA -> phone_number= $request->phone;
            $DATA -> address= $request->address;
            $DATA -> order_status= 'pending';
            $DATA -> payment = $request->payment;
            $DATA -> save() ;
        
        
            $records = Cart::where('user_id',session()->get('user')->id)->get(); //order nae cart htal ka data tway ko order_detail htal mr tane dae har
            foreach($records as $record){
                $detail = new OrderDetail();
                $detail -> order_id= $oid;
                $detail -> product_id=$record->product_id;
                $detail -> color=$record->color;
                $detail -> qty=$record->qty;
                $detail -> save();
            }
        
            Cart::where('user_id',session()->get('user')->id)->delete(); // cart htal mr user_id yae id tway ko phat dar har
        
            // order ko akone pya chin loh table way join mr
            $orders = OrderDetail::join('products','order_details.product_id','=','products.id')
                        -> join('orders','order_details.order_id','=','orders.order_id')
                        ->where('orders.order_status','=', 'pending') //pending phit nay dae order tway bal pya mr
                        ->where('orders.user_id','=',session()->get('user')->id)  // pending loat htar dae user id tway bal yu mr
                        ->get();
        
            return view('ecommerce.currentOrder',['orders'=>$orders]);
        }
        

    static function countItem(){
        if(session()->get('user')){
            $user_id = session()->get('user')->id;
            return Cart::where('user_id',$user_id)->count();
    }
}

public function getOrder(){
    if(session()->has('user')){
        $getOrder =   OrderDetail::join('products','order_details.product_id','=','products.id')
        -> join('orders','order_details.order_id','=','orders.order_id')
        ->where('orders.order_status','=', 'pending')
        ->where('orders.user_id','=',session()->get('user')->id)  // pending loat htar dae user id tway bal yu mr
        ->get();
        return view('ecommerce.currentOrder',['orders'=>$getOrder]);
    }
    else
    return back();
}

public function orderHistory(){
    if(session()->has('user')){
        $getOrder =   OrderDetail::join('products','order_details.product_id','=','products.id')
        -> join('orders','order_details.order_id','=','orders.order_id')
        ->where('orders.order_status','=', 'delivery')
        ->where('orders.user_id','=',session()->get('user')->id)  // pending loat htar dae user id tway bal yu mr
        ->get();
        return view('ecommerce.order',['orders_h'=>$getOrder]);
    }
    else
    return back();
}


}
