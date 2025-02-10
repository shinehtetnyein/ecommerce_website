@extends('admin.layout')
@section('content')
    @foreach ($products as $p)
        <form action="{{ route('adminUpdate', ['pid' => $p->id, 'pd_id' => $p->pd_id]) }}"
            style="padding:20px; width:400px; margin:auto;" method="POST">
            @csrf

            <div class="mb-2">
                <label for="category" class="form-label">Category</label>
                <input type="text" class="form-control" id="category" name="category" value="{{ $p->category }}">
            </div>
            <div class="mb-3">
                <label for="brand" class="form-label">Brand</label>
                <input type="text" class="form-control" id="brand" name="brand" value="{{ $p->brand }}">
            </div>
            <div class="mb-3">
                <label for="color" class="form-label">Color</label>
                <input type="text" class="form-control" id="color" name="color" value="{{ $p->color }}">
            </div>
            <div class="mb-3">
                <label for="price" class="form-label">Price</label>
                <input type="number" min="0" class="form-control" id="price" name="price"
                    value="{{ $p->price }}">
            </div>
            <div class="mb-3">
                <label for="qty" class="form-label">Quantities</label>
                <input type="number" min="0" class="form-control" id="qty" name="stock_qty"
                    value="{{ $p->stock_qty }}">
            </div>
    @endforeach

    <button type="submit" class="btn btn-primary">Submit</button>
    <button type="reset" class="btn btn-secondary">Cancel</button>
    </form>
@endsection
