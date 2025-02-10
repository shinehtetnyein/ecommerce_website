@extends('ecommerce.layout')
@section('content')
    <div class="row row-cols-1 row-cols-md-3 g-4">
        @foreach ($products as $p)
            <div class="col">
                <div class="card p-3">
                    <img src="/images/img/dell/{{ $p['img_name'] }}" class="trend_img m-auto" alt="...">
                    <div class="card-body">
                        <h5 class="card-title">{{ $p['category'] }}</h5>
                        <p class="card-text m-0">${{ $p['price'] }}</p>
                        <i class="fa-solid fa-heart"></i>
                        <i class="fa-solid fa-eye"></i>
                        <i class="fa-solid fa-shopping-cart"></i>
                        <p class="card-text">This is a longer card with supporting text below as a natural lead-in to
                            additional
                            content. This content is a little bit longer.</p>
                        <a href="{{ route('detailProduct', $p->id) }}" class="btn btn-primary">View Details</a>
                    </div>
                </div>
            </div>
        @endforeach
    </div>
    <div>
        {{ $products->links('') }}
    </div>
@endsection
