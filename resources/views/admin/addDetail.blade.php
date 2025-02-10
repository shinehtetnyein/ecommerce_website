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

    <form action="{{ route('saveDetail') }}" style="padding:10px; width:400px; margin:auto;" method="POST">
        @csrf

        <div class="mb-2">
            <label for="category" class="form-label">Color</label>
            <input type="text" class="form-control" id="category" name="color" value="" required>
        </div>
        <div class="mb-2">
            <label for="brand" class="form-label">Quantities</label>
            <input type="text" class="form-control" id="brand" name="stock_qty" value="" required>
        </div>
        {{-- </form> --}}
        <div class="text-center">
            <button type="submit" class="btn btn-primary w-25">Save</button>
            <button type="reset" class="btn btn-secondary w-25 ms-5">Cancel</button>
        </div>


    </form>
@endsection
