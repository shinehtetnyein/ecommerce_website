@extends('admin.layout')
@section('content')
    <div class="table-responsive">
        <table class="table table-hover table-nowrap text-center">
            <thead class="table-light">
                <tr>
                    <th scope="col">Room_id</th>
                    <th scope="col">Name</th>
                    <th scope="col">Phone</th>
                    <th scope="col">email</th>
                    <th scope="col">Check_in</th>
                    <th scope="col">Check_out</th>
                    <th scope="col">guest</th>
                    <th scope="col">price</th>
                    <th scope="col">Status</th>
                    <th scope="col">Payment</th>
                    <th scope="col">Status</th>
                    <th scope="col">Order Date</th>
                    <th scope="col">Date</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($orders as $o)
                    <tr>
                        <td>{{ $o->name }}</td>
                        <td>{{ $o->phone_number }}</td>
                        <td>{{ $o->address }}</td>
                        <td>{{ $o->category }}</td>
                        <td>{{ $o->brand }}</td>
                        <td>{{ $o->color }}</td>
                        <td>{{ $o->price }}</td>
                        <td>{{ $o->qty }}</td>
                        <td>{{ $o->price * $o->qty }}</td>
                        <td>{{ $o->payment }}</td>
                        <td>
                            <select name="status" id="">
                                <option value="pending">pending</option>
                                <option value="deliver">deliver</option>
                            </select>
                        </td>
                        <td class="btn">
                            <a href="{{ route('status', $o->order_id) }}">Change Status</a>
                        </td>

                        </a>
                        <td>{{ $o->created_at->format('m-d-y') }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
@endsection
