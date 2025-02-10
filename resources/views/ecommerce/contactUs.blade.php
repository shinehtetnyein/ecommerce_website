@extends('ecommerce.layout')
@section('content')
    <!DOCTYPE html>
    <html lang="en">

    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="X-UA-Compatible" content="ie=edge">
        <title>Contact Us</title>
    </head>

    <body>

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
                <form action="{{ route('saveMessage') }}" method="POST">
                    @csrf
                    <div class="form-container">
                        <div class="col-md-12 text-center bg-warning p-3">
                            <h5 class="text-uppercase fw-bold p-0 m-0">Contact Us</h5>
                        </div>

                        <div class="input-group mb-4 mt-4">
                            <i class="fas fa-person input-group-text"></i>
                            <input type="text" name="username" id="username" value="{{ session()->get('user')->name }}"
                                class="form-control" placeholder="Username">
                        </div>

                        <div class="input-group mb-4">
                            <i class="fas fa-envelope input-group-text"></i>
                            <input type="email" name="email" id="email" class="form-control"
                                value="{{ session()->get('user')->email }}" placeholder="Email">
                        </div>

                        <div>
                            <textarea class="form-control" name="msg"></textarea>
                        </div>

                        <div class="d-flex p-3">
                            <button class="btn btn-secondary btn-sm me-2 form-control">Cancel</button>
                            <button type="submit" class="btn btn-primary btn-sm me-2 form-control">Submit</button>
                        </div>
                    </div>
                </form>
            </div>
        </div>

    </body>

    </html>
@endsection
