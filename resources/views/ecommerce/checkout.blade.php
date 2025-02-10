@extends('ecommerce.layout')
@section('content')
    <div class="container mt-3 mb-2" style="width:80%">
        <table border="2" class="table">
            <tbody>
                <tr>
                    <td>Total Amount:</td>
                    <td>{{ $total }}</td>
                </tr>
                <tr>
                    <td>Tax:</td>
                    <td>{{ $total }}</td>
                </tr>
                <tr>
                    <td>Shipping Fee:</td>
                    <td>{{ $total }}</td>
                </tr>
            </tbody>
        </table>

        <form action="{{ route('currentOrder') }}" class="" method="post">
            @csrf

            <textarea name="address" id="" placeholder="enter address" style="resize: none; width:100%; height:150px;"
                required></textarea><br>
            <input type="text" name="phone" placeholder="enter your phone" required><br>
            <Label>Payment type:</Label>
            <input type="radio" name="payment" id="ConD" required><label for="ConD">Cash On Delivery</label>
            <input type="radio" name="payment" id="ConD2" required><label for="ConD2">Mobile banking</label>
            <input type="radio" name="payment" id="ConD3" required><label for="ConD3">Visa card</label><br>
            <br>
            <input type="submit" value="Submit">
        </form>
    </div>
@endsection
