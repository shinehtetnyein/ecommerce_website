@extends('admin.layout')
@section('content')
    <table class="table table-dark text-light mt-5">
        <thead>
            <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Remove</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($users as $u)
                <tr>
                    <td>{{ $u->name }}</td>
                    <td>{{ $u->email }}</td>
                    <td class="btn btn-danger"><a href="{{ route('u_delete', $u->id) }}">Delete</a></td>
                </tr>
            @endforeach
        </tbody>
    </table>
    {{ $users->links('') }}
@endsection
