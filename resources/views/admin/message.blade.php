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
            @foreach ($messages as $m)
                <tr>
                    <td>{{ $m->name }}</td>
                    <td>{{ $m->email }}</td>
                    <td>{{ $m->msg }}</td>
                    <td class="btn btn-danger">
                        <a href="{{ route('messageDel', $m->id) }}">
                            Delete
                        </a>
                    </td>
                </tr>
            @endforeach
        </tbody>
    </table>
    {{-- {{ $mes->links('') }} --}}
@endsection
