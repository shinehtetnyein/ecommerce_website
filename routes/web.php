<?php

use App\Http\Controllers\adminController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\UserController;
use App\Http\Middleware\Admin;

// use App\Http\Middleware\Admin;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Route::get('/ecommerce', [ProductController::class, 'trendProduct'])->name('home');
Route::get('/ecommerce', [ProductController::class, 'newProduct'])->name('home');
Route::get('/ecommerce/product', [ProductController::class, 'showProduct'])->name('showProduct');
Route::get('/ecommerce/cartList', [ProductController::class, 'cartList'])->name('cartList');
Route::get('/ecommerce/search', [ProductController::class, 'searchProduct'])->name('search');
Route::post('/ecommerce/search', [ProductController::class, 'searchProduct'])->name('search');
Route::get('/ecommerce/detail/{id}', [ProductController::class, 'detailProduct'])->name('detailProduct');
Route::post('/ecommerce/cartList{id}', [ProductController::class, 'addToCart'])->name('addToCart');
Route::get('/ecommerce/cartLis/{id}/{qty}', [ProductController::class, 'increaseCart'])->name('increaseCart');
Route::get('/ecommerce/cartLi/{id}/{qty}', [ProductController::class, 'decreaseCart'])->name('decreaseCart');
Route::get('/ecommerce/cartList/{id}', [ProductController::class, 'RemoveCart'])->name('remove');
Route::post('/ecommerce/checkout/{total}', [ProductController::class,'checkOut'])->name('checkOut');
Route::post('/ecommerce/currentOrder', [ProductController::class,'currentOrder'])->name('currentOrder');
Route::get('/ecommerce/currentOrder', [ProductController::class,'getOrder'])->name('CurrentOrder');
Route::get('/ecommerce/order', [ProductController::class, 'orderHistory'])->name('orderList');







// User
// Route::get('/ecommerce/order', [UserController::class, 'orderlist'])->name('orderList');
// Route::get('/ecommerce/currentOrder', [UserController::class, 'current_order'])->name('currentOrder');
Route::get('/ecommerce/contactUs', [UserController::class, 'contactMsg'])->name('contactUs');
Route::post('/ecommerce/contactUs', [UserController::class, 'saveMessage'])->name('saveMessage');
Route::get('/ecommerce/login', [UserController::class, 'login'])->name('login');
Route::get('/ecommerce/logout', [UserController::class, 'logOut'])->name('logOut');
Route::post('/ecommerce', [UserController::class, 'loginPost'])->name('loginPost');
Route::get('/ecommerce/register', [UserController::class, 'register'])->name('registers');
Route::post('/ecommerce/register', [UserController::class, 'registerPost'])->name('registerPost');



//Admin Login
Route::get('/admin', [adminController::class, 'index'])->name('index');
Route::post('/admin/dashboard', [adminController::class, 'indexPost'])->name('indexPost');

// Admin Panel
Route::middleware([Admin::class])->group(function () {

    Route::get('/admin/dashboard', [adminController::class, 'dashboard'])->name('dashboard');
    Route::get('/admin/order', [adminController::class, 'order'])->name('order');
    Route::get('/admin/product', [adminController::class, 'modifyProduct'])->name('product');
    Route::get('/admin/newProduct', [adminController::class, 'newProduct'])->name('newProduct');
    Route::get('/admin/customer', [adminController::class, 'customer'])->name('customer');
    Route::get('/admin/saleList', [adminController::class, 'saleList'])->name('saleList');
    Route::get('/admin/message', [adminController::class, 'message'])->name('message');
    Route::get('/admin/message/{message_id}', [adminController::class, 'messageDel'])->name('messageDel');
    Route::get('/admin/adminAccount', [adminController::class, 'account'])->name('account');
    Route::post('/admin/adminAccount', [adminController::class, 'createAccount'])->name('createAccount');
    Route::get('/admin/profile', [adminController::class, 'profile'])->name('profile');
    Route::post('/admin/profile', [adminController::class, 'updatePf'])->name('profile');
    Route::get('/admin/logout', [adminController::class, 'logout'])->name('logout');
    Route::get('/admin/search', [adminController::class, 'searchProduct'])->name('searchProduct');
    Route::get('/admin/delete/{pid}/{color}', [adminController::class, 'delete'])->name('delete');
    Route::get('/admin/order/{order_id}', [adminController::class, 'changeStatus'])->name('status');
    Route::get('/admin/customer/{user_id}', [adminController::class, 'userDelete'])->name('u_delete');

    Route::get('/admin/edit/{pid}/{pd_id}', [AdminController::class, 'edit'])->name('adminEdit');
    Route::post('/admin/edit/{pid}/{pd_id}', [AdminController::class, 'adminUpdate'])->name('adminUpdate');

    Route::post('/admin/added', [AdminController::class, 'addNew'])->name('addNew');
Route::get('/admin/addDetail', [AdminController::class, 'newDetail'])->name('newDetail');
Route::post('/admin/color.added', [AdminController::class, 'saveDetail'])->name('saveDetail');


});