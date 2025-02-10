@extends('ecommerce.layout')
@section('content')
    <table class="table">
        <h2 class="" style="text-align: center;">Current order</h2>
        @csrf
        <thead>
            <tr>
                <th scope="col">Brand</th>
                <th scope="col">Category</th>
                <th scope="col">Color</th>
                <th scope="col">Image</th>
                <th scope="col">Price</th>
                <th scope="col">Quantity</th>
                <th scope="col">Amount</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($orders as $l)
                <tr>
                    @csrf
                    <th scope="row">{{ $l->brand }}</th>
                    <td>{{ $l->category }}</td>
                    <td>{{ $l->color }}</td>
                    <td><img src="/images/img/dell/{{ $l['img_name'] }}" class="trend_img m-auto" alt="...">
                    </td>
                    <td>{{ $l->price }}</td>
                    <td> {{ $l->qty }}
                    <td>{{ $l->qty * $l->price }}</td>
                </tr>
                {{-- <input value="{{ $total += $l->qty * $l->price}}" type="hidden"></input> --}}
            @endforeach
        </tbody>
    </table>
@endsection
