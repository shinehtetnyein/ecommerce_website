@extends('admin.layout')
@section('content')
    <table class="table table-dark text-light mt-5">
        <thead>
            <tr>
                <th>No:</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Color</th>
                <th>Price</th>
                <th>Quantity</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($admin_products as $p)
                <tr>
                    <td>{{ $p->id }}</td>
                    <td>{{ $p->category }}</td>
                    <td>{{ $p->brand }}</td>
                    <td>{{ $p->color }}</td>
                    <td>{{ $p->price }}</td>
                    <td>{{ $p->stock_qty }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    {{-- {{ $mes->links('') }} --}}
@endsection
