@extends('admin.layout')
@section('content')

    @if ($errors->any())
        <div class="alert alert-danger text-danger bg-dark">
            <ul>
                @foreach ($errors->all() as $err)
                    <li>{{ $err }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <form class="" style="padding:20px; width:400px; margin:auto;" action="{{ route('createAccount') }}" method="POST">
        @csrf
        <div class="mb-1">
            <label for="exampleInputEmail1" class="form-label">Username</label>
            <input type="text" class="form-control" name="name" value="" autocomplete="off" required>
        </div>
        <div class="mb-1">
            <label for="exampleInputEmail1" class="form-label">Email address</label>
            <input type="email" class="form-control" id="exampleInputEmail1" aria-describedby="emailHelp" name="email"
                value="" required>

        </div>
        <div class="mb-4 ">
            <label class="form-label ">Password</label>
            <input type="password" class="form-control" name="password" value="" autocomplete="off" required>
        </div>

        <div class="text-center">
            <button type="submit" class="btn btn-primary">Register</button>
            <button type="reset" class="btn btn-secondary">Cancel</button>
        </div>
    </form>
@endsection
