@extends('ecommerce.layout')
@section('content')
    <div class="banners">
        <div class="row ms-5 banners">
            <div class="col-md-6">
                <div class="text-center">
                    <h1 class=" bannerheaders">Sale 20% Off<span class="display-5 text-uppercase"> On </span><span
                            class="text-capitalize">Everything</span></h1>
                    <p class="lead bannerparagraphs">Lorem Ipsum is simply dummy text of the printing and typesetting
                        industry.</p>
                    <a href="#" class="btn btn-primary links">Get Started!</a>
                </div>
            </div>
            <div id="carouselExampleInterval" class=" col-md-6 carousel slide" data-bs-ride="carousel">
                <div class="carousel-inner banner_img">
                    <div class="carousel-item active" data-bs-interval="10000">
                        <img src="/images/img/dell/Alienware/Alienware_1.png" class="d-block" alt="banner9">
                    </div>
                    <div class="carousel-item" data-bs-interval="20000">
                        <img src="/images/img/dell/Latitude_3540/notebook-latitude15_2.png" class="d-block" alt="banner10">
                    </div>
                    <div class="carousel-item" data-bs-interval="30000">
                        <img src="/images/img/dell/Inspiron_16/Inspiron16_2.png" class="d-block" alt="banner11">
                    </div>
                </div>
            </div>
        </div>
    </div>


    <!-- Start Trend Products -->
    <div class="container">
        <h1 class="text-center m-4">Trend Products</h1>
        <div class="row row-cols-1 row-cols-md-3 g-4">
            @foreach ($new_products as $p)
                <div class="col">
                    <div class="card p-3">
                        <img src="/images/img/dell/trend/{{ $p['img_name'] }}" class="trend_img m-auto" alt="...">
                        <div class="card-body">
                            <h5 class="card-title">{{ $p['category'] }}</h5>
                            <p class="card-text m-0">${{ $p['price'] }}</p>
                            <i class="fa-solid fa-heart"></i>
                            <i class="fa-solid fa-eye"></i>
                            <a href="{{ route('detailProduct', $p->id) }}"><i class="fa-solid fa-shopping-cart"></i></a>
                            <p class="card-text">This is a longer card with supporting text below as a natural lead-in to
                                additional content. This content is a little bit longer.</p>
                            <a href="{{ route('detailProduct', $p->id) }}" class="btn btn-primary">View Details</a>
                        </div>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
    <!-- End Trends Products -->

    <!-- Start Trend Products -->
    <div class="container">
        <h1 class="text-center m-4">New Arrivals</h1>
        <div class="row row-cols-1 row-cols-md-3 g-4">
            @foreach ($new_products as $p)
                <div class="col">
                    <div class="card p-3">
                        <img src="/images/img/dell/{{ $p['img_name'] }}" class="trend_img m-auto" alt="...">
                        <div class="card-body">
                            <h5 class="card-title">{{ $p['category'] }}</h5>
                            <p class="card-text m-0">${{ $p['price'] }}</p>
                            <i class="fa-solid fa-heart"></i>
                            <i class="fa-solid fa-eye"></i>
                            <a href="{{ route('detailProduct', $p->id) }}"><i class="fa-solid fa-shopping-cart"></i></a>
                            <p class="card-text">This is a longer card with supporting text below as a natural lead-in to
                                additional content. This content is a little bit longer.</p>
                            <a href="{{ route('detailProduct', $p->id) }}" class="btn btn-primary">View Details</a>
                        </div>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
    </div>
    <!-- End Trends Products -->
@endsection
