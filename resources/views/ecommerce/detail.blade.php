@extends('ecommerce/layout')
@section('content')
    @if ($errors->any())
        <div class="alert alert-warning text-danger">
            <ul>
                @foreach ($errors->all() as $err)
                    <li>{{ $err }}</li>
                @endforeach
            </ul>
        </div>
    @endif
    {{-- @if ($messages->any())
        <div class="alert alert-warning text-danger">
            <ul>
                @foreach ($messages->all() as $err)
                    <li>{{ $err }}</li>
                @endforeach
            </ul>
        </div>
    @endif --}}
    @foreach ($product as $p)
        <form action="{{ route('addToCart', $p->id) }}" method="post">
            @csrf
            <div class="container detail_headers">
                <div class="row ">
                    <div class="col-md-6">
                        <!-- {{-- <div id="carouselExampleIndicators" class="carousel slide">
                            <div class="carousel-inner detail_img">
                                <div class="carousel-item active">
                                    <img src="/images/img/dell/Alienware/Alienware.png" class="d-block w-100" alt="...">
                                </div>
                                <div class="carousel-item">
                                    <img src="/images/img/dell/Alienware/Alienware_1.png" class="d-block w-100" alt="...">
                                </div>
                                <div class="carousel-item">
                                    <img src="/images/img/dell/Alienware/Alienware_2.png" class="d-block w-100" alt="...">
                                </div>
                                <div class="carousel-item">
                                    <img src="/images/img/dell/Alienware/Alienware_3.png" class="d-block w-100" alt="...">
                                </div>
                                <div class="carousel-item">
                                    <img src="/images/img/dell/Alienware/Alienware_4.png" class="d-block w-100" alt="...">
                                </div>
                                <div class="carousel-item">
                                    <img src="/images/img/dell/Alienware/Alienware_5.png" class="d-block w-100" alt="...">
                                </div>
                            </div>
                            <div class="mt-3 detail_sliders">
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="0"
                                    aria-current="true" aria-label="Slide 1">
                                    <img src="/images/img/dell/Alienware/Alienware.png" class="" alt="">
                                </button>
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="1"
                                    aria-label="Slide 2">
                                    <img src="/images/img/dell/Alienware/Alienware_1.png" class="" alt="...">
                                </button>
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="2"
                                    aria-label="Slide 3">
                                    <img src="/images/img/dell/Alienware/Alienware_2.png" class="" alt="...">
                                </button>
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="3"
                                    aria-label="Slide 4">
                                    <img src="/images/img/dell/Alienware/Alienware_3.png" class="" alt="...">
                                </button>
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="4"
                                    aria-label="Slide 5">
                                    <img src="/images/img/dell/Alienware/Alienware_4.png" class="" alt="...">
                                </button>
                                <button type="button" data-bs-target="#carouselExampleIndicators" data-bs-slide-to="5"
                                    aria-label="Slide 6">
                                    <img src="/images/img/dell/Alienware/Alienware_5.png" class="" alt="...">
                                </button>
                            </div>
                            <button class="carousel-control-prev" type="button" data-bs-target="#carouselExampleIndicators"
                                data-bs-slide="prev">
                                <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                                <span class="visually-hidden">Previous</span>
                            </button>
                            <button class="carousel-control-next" type="button" data-bs-target="#carouselExampleIndicators"
                                data-bs-slide="next">
                                <span class="carousel-control-next-icon" aria-hidden="true"></span>
                                <span class="visually-hidden">Next</span>
                            </button>
                        </div> --}} -->
                        <img src="/images/img/dell/{{ $p['img_name'] }}" alt="" class="w-100">
                    </div>
                    <div class="col-md-6 m-auto">
                        <p>Category:{{ $p['category'] }}</p>
                        <p>Brand:{{ $p['brand'] }}</p>
                        <p>Price:{{ $p['price'] }}</p>
                        <div class="d-flex align-items-center">
                            <p class="m-0">Color</p>
                            <select name="color" id="" class="ms-2">
                                <option value=""> ... select color ... </option>
                                @foreach ($color as $detail)
                                    <option value="{{ $detail['color'] }}">{{ $detail['color'] }}</option>
                                @endforeach
                            </select>
                        </div><br>
                        <div>
                            <label for="number">Quantity:</label>
                            <input type="number" name="quantity" id="number">
                        </div><br>
                        <div>
                            <input type="submit" name="addToCart" id="" value="Add to cart">
                        </div>
                    </div>
    @endforeach
    </div>
    </div>
    </form>
@endsection
