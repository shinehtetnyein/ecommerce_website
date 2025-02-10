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

    {{-- @foreach ($products as $p) --}}
    <form action="{{ route('addNew') }}" style="padding:10px; width:400px; margin:auto;" method="POST"
        enctype="multipart/form-data">
        @csrf

        <div class="mb-2">
            <label for="category" class="form-label">Category</label>
            <input type="text" class="form-control" id="category" name="category" value="" required>
        </div>
        <div class="mb-2">
            <label for="brand" class="form-label">Brand</label>
            <input type="text" class="form-control" id="brand" name="brand" value="" required>
        </div>
        <div class="mb-2">
            <label for="color" class="form-label">Color</label>
            <input type="text" class="form-control" id="color" name="color" value="" required>
        </div>
        <div class="mb-2">
            <label for="price" class="form-label">Price</label>
            <input type="number" min="0" class="form-control" id="price" name="price" value="" required>
        </div>
        <div class="mb-2">
            <label for="qty" class="form-label">Quantities</label>
            <input type="number" min="0" class="form-control" id="qty" name="stock_qty" value=""
                required>
        </div>

        <div class="mb-2 d-flex flex-column">
            <label for="img-pic" class="form-label">Your Image</label>
            <img src="/image/" alt="" id="img-pic" style="border: 1px solid black; width:100px; height:100px;">
        </div>

        {{-- <form action="{{ route('uploadImg') }}" action="post"> --}}
        <div class="mb-2">
            <label for="img" class="form-label">Image</label>
            <div class="d-flex">
                <input type="file" class="form-control" id="img-f" name="img_name" required>
            </div>
        </div>

        {{-- </form> --}}
        <div class="text-center d-flex">
            <button type="submit" class="btn btn-primary me-3">Save</button>
            <button type="reset" class="btn btn-secondary me-2">Cancel</button>
            <a href="{{ route('newDetail') }}" class="btn btn-dark">New color and Quantities</a>
        </div>


    </form>

    <script>
        document.getElementById('img-f').addEventListener('change', function(event) {
            const [file] = event.target.files;
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    const imgPreview = document.getElementById('img-pic');
                    imgPreview.src = e.target.result;
                    imgPreview.style.display = 'block';
                }
                reader.readAsDataURL(file);
            }
        });
    </script>

@endsection
