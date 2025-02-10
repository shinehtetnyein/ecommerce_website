@extends('ecommerce.layout')
@section('content')
    <div class="container_form">
        <div>
            @if ($errors->any())
                <div class="alert alert-warning text-danger">
                    <ul>
                        @foreach ($errors->all() as $err)
                            <li>{{ $err }}</li>
                        @endforeach
                    </ul>
                </div>
            @endif
            <form action="{{ route('loginPost') }}" method="post">
                @csrf
                <div class="form-container">
                    <div class="col-md-12 text-center bg-warning p-3">
                        <h5 class="text-uppercase fw-bold p-0 m-0">Login form</h5>
                    </div>

                    <div class="input-group mb-4 mt-4">
                        <i class="fas fa-envelope input-group-text"></i>
                        <input type="email" name="email" id="email" class="form-control" placeholder="Email">
                    </div>

                    <div class="input-group mb-4">
                        <i class="fas fa-key input-group-text"></i>
                        <input type="password" name="password" id="password" class="form-control" placeholder="Password">
                    </div>

                    <div class="d-flex">
                        <button class="btn btn-secondary btn-sm me-2">Cancel</button>
                        <button type="submit" class="btn btn-primary btn-sm me-2">Login</button>
                        <p class="m-auto">If you don't have account, <a href="{{ route('registers') }}">Sign Up</a></p>
                    </div>
                </div>
            </form>
        </div>
    </div>
@endsection
