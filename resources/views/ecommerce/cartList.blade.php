@extends('ecommerce.layout')
@section('content')
    <?php
    $total = 0;
    ?>
    <table class="table">
        <thead class="table-light text-center">
            <th>Category</th>
            <th>Image</th>
            <th>Brand</th>
            <th>Color</th>
            <th>Price</th>
            <th>Quantity</th>
            <th>Amount</th>
        </thead>
        <tbody class="text-center">
            @foreach ($list as $l)
                @csrf
                <tr>
                    <td>{{ $l->category }}</td>
                    <td class="list_images text-center">
                        <img src="/images/img/dell/{{ $l->img_name }}" alt="">
                    </td>
                    <td>{{ $l->brand }}</td>
                    <td>{{ $l->color }}</td>
                    <td>{{ $l->price }}</td>
                    <td class="list_btn">
                        <a href="{{ route('increaseCart', ['id' => $l->cart_id, 'qty' => $l->qty]) }}"
                            class="text-danger btn btn-primary p-0 me-1 text-white">+</a>
                        {{ $l->qty }}
                        <a href="{{ route('decreaseCart', ['id' => $l->cart_id, 'qty' => $l->qty]) }}"
                            class="text-danger btn btn-primary p-0 ms-1 text-white">-</a>
                        </form>
                    </td>
                    <td>{{ $l->price * $l->qty }}</td>
                    <td><a href="/ecommerce/cartList/{{ $l->cart_id }}" class="btn btn-primary">Remove</a></td>
                </tr>
                <input value="{{ $total += $l->qty * $l->price }}" type="hidden"></input>
            @endforeach
        </tbody>
    </table>

    <form action="{{ route('checkOut', $total) }}" method="POST" class="" style="text-align: center">
        @csrf
        @if ($total > 0)
            <input type="submit" value="Check Out" class="btn btn-primary m-2 w-50"
                style="border-radius:9px; border:1px solid black">
        @endif

    </form>
@endsection
