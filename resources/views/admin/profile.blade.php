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

    <form class="{{ route('profile') }}" style="padding:20px; width:400px; margin:auto;" action="" method="POST">
        @csrf
        @foreach ($admins as $a)
            {{-- Post nae so parameter tway pr par lr dl --}}
            <div class="mb-1">
                <label for="exampleInputEmail1" class="form-label">Username</label>
                <input type="text" class="form-control" id="exampleInputEmail1" aria-describedby="emailHelp" name="name"
                    value="{{ $a->username }}" required>

            </div>
            <div class="mb-1">
                <label for="exampleInputEmail1" class="form-label">Email address</label>
                <input type="email" class="form-control" id="exampleInputEmail1" aria-describedby="emailHelp"
                    name="email" value="{{ $a->email }}" autocomplete="off" required>

            </div>
            <div class="mb-4 ">
                <label for="exampleInputPassword1" class="form-label ">Password</label>
                <input type="password" class="form-control" id="exampleInputPassword1" name="password" value=""
                    required>
            </div>
        @endforeach
        <div class="text-center">
            <button type="submit" class="btn btn-primary">Update</button>
            <button type="reset" class="btn btn-secondary">Cancel</button>
        </div>


    </form>
@endsection
