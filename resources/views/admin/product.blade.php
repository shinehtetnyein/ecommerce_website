@extends('admin.layout')
@section('content')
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
            @foreach ($modifyProducts as $m)
                @csrf
                <tr>
                    <td>{{ $m->category }}</td>
                    <td class="list_images text-center">
                        <img src="/images/img/dell/{{ $m->img_name }}" alt="">
                    </td>
                    <td>{{ $m->brand }}</td>
                    <td>{{ $m->color }}</td>
                    <td>{{ $m->price }}</td>
                    <td class="list_btn">
                        <a href="" class="btn btn-primary p-0 me-1 text-white">+</a>
                        {{ $m->qty }}
                        <a href="{" class="btn btn-primary p-0 ms-1 text-white">-</a>
                        </form>
                    </td>
                    <td>{{ $m->price * $m->qty }}</td>
                    <td><a href="{{ route('adminEdit', ['pid' => $m->id, 'pd_id' => $m->product_id]) }}"
                            class="btn btn-primary">Edit</a></td>
                    <td><a href="{{ route('delete', ['pid' => $m->id, 'color' => $m->color]) }}"
                            class="btn btn-primary">Delete</a></td>
                </tr>
                {{-- <input value="{{ $total += $l->qty * $l->price }}" type="hidden"></input> --}}
            @endforeach
        </tbody>
    </table>
    <div class="d-flex justify-content-center mt-3 mb-3">
        <div>
            {{ $modifyProducts->links('') }}
        </div>
    </div>
@endsection
