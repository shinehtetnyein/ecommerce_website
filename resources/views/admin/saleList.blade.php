@extends('admin.layout')
@section('content')
    <table class="table">
        <h2 class="" style="text-align: center;">Current order</h2>

        <thead>
            <tr>
                <th scope="col">Customer</th>
                <th scope="col">Phone</th>
                <th scope="col">Address</th>
                <th scope="col">Brand</th>
                <th scope="col">Color</th>
                <th scope="col">Price</th>
                <th scope="col">Quantity</th>
                <th scope="col">Amount</th>
                <th scope="col">Date</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($orders as $l)
                <tr>

                    <td scope="row">{{ $l->name }}</td>
                    <td>{{ $l->phone }}</td>
                    <td>{{ $l->address }}</td>
                    <td>{{ $l->brand }}</td>
                    <td>{{ $l->color }}</td>
                    <td>{{ $l->price }}</td>
                    <td> {{ $l->qty }}</td>
                    <td>{{ $l->qty * $l->price }}</td>
                    <td> {{ $l->created_at->format('y/m/d') }}</td>
                    <td> {{ $l->payment }}</td>
                </tr>
                {{-- <input value="{{ $total += $l->qty * $l->price}}" type="hidden"></input> --}}
            @endforeach
        </tbody>
    </table>
    <div class="d-flex justify-content-center mt-2">{{ $orders->links() }}</div>
@endsection
