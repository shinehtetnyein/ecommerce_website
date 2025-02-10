@extends('ecommerce.layout')
@section('content')
    <div class="container_register">
        <div class="register_forms d-flex align-items-center">
            <div class="row m-auto">
                <div class="col-md-12 text-center bg-warning p-3">
                    <h3 class="text-uppercase fw-bold p-0 m-0">Register form</h3>
                </div>
                @if ($errors->any())
                    <div class="alert alert-warning text-danger">
                        <ul>
                            @foreach ($errors->all() as $err)
                                <li>{{ $err }}</li>
                            @endforeach
                        </ul>
                    </div>
                @endif
                <div class="forms col-md-6 m-auto p-3">
                    <form action="{{ route('registerPost') }}" method="post">
                        @csrf
                        <div class="input-group mb-4">
                            <i class="fas fa-user input-group-text"></i>
                            <input type="text" name="name" id="username" class="form-control" placeholder="Username">
                        </div>

                        <div class="input-group mb-4">
                            <i class="fas fa-envelope input-group-text"></i>
                            <input type="email" name="email" id="email" class="form-control" placeholder="Email">
                        </div>

                        <div class="input-group mb-4">
                            <i class="fas fa-key input-group-text"></i>
                            <input type="password" name="password" id="password" class="form-control"
                                placeholder="Password">
                        </div>

                        <div class="input-group mb-4">
                            <i class="fas fa-key input-group-text"></i>
                            <input type="password" name="password_confirmation" id="password_confirmation"
                                class="form-control" placeholder="Confirm Password">
                        </div>

                        <div class="form-check form-switch">
                            <input type="checkbox" name="accept" class="form-check-input" />
                            <label for="accept">I agree to get push notify.</label>
                        </div>

                        <div class="d-grid mt-4">
                            <button type="submit" class="btn btn-warning fw-bold text-uppercase rounded-0 p-2">Register
                                Now</button>
                        </div>

                    </form>
                </div>

                <div class="col-md-6 m-auto">
                    <img src="/images/register_image.jpg" alt="register_image.jpg" class="register_images">
                </div>
            </div>
        </div>
    </div>
@endsection
