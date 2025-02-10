@php
    use App\Http\Controllers\ProductController;
    $count = ProductController::countItem();
@endphp
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="ie=edge">
    <title>Document</title>
</head>

<body>
    <nav class="navbar navbar-expand-lg bg-body-tertiary bg-dark">
        <div class="container-fluid">
            <a class="navbar-brand" href="#"><img src="/images/favicon.png" alt="favicon"
                    style="width:70px; height:70px;"></a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
                data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false"
                aria-label="Toggle navigation">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarSupportedContent">
                <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                    <li class="nav-item">
                        <a class="nav-link active text-light" aria-current="page" href="{{ route('home') }}">Home</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link text-light" href="{{ route('showProduct') }}">Product</a>
                    </li>
                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle text-light" href="#" role="button"
                            data-bs-toggle="dropdown" aria-expanded="false">
                            Order
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('orderList') }}">Order History</a></li>
                            <li><a class="dropdown-item" href="{{ route('currentOrder') }}">Current Order</a></li>
                        </ul>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link text-light" href="{{ route('contactUs') }}">Contact Us</a>
                    </li>
                    @if (@session()->get('user'))
                        <li class="nav-item dropdown">
                            <a class="nav-link dropdown-toggle text-light" href="#" role="button"
                                data-bs-toggle="dropdown" aria-expanded="false">
                                {{-- {{ Auth::user()->name }} --}}
                                {{ session()->get('user')->name }}
                            </a>
                            <ul class="dropdown-menu">
                                <li><a class="dropdown-item" href="">Profile</a></li>
                                <li><a class="dropdown-item" href="{{ route('logOut') }}">Sigh out</a></li>
                            </ul>
                        </li>
                    @else
                        <li class="nav-item">
                            <a class="nav-link text-light" href="{{ route('login') }}">Login</a>
                        </li>
                    @endif
                </ul>
                <form class="d-flex" role="search" action="{{ route('search') }}" method="post">
                    @csrf
                    <input class="form-control me-2" type="search" name="search" placeholder="Search Category"
                        aria-label="Search">
                    <button class="btn btn-outline-success me-2" type="submit">Search</button>
                </form>
                <a href="{{ route('cartList') }}" class="me-2 cartIcons"><i class="fa-solid fa-cart-shopping bg-orange"
                        style="font-size:30px;"></i><i class="countNums">{{ $count }}</i></a>
            </div>
        </div>
    </nav>

</body>

</html>
