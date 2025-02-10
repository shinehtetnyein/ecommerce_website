@extends('admin.layout')
@section('content')
    <div class="container mt-3">
        <div class="row">
            <div class="col-md-4">
                <div class="card bg-dark">
                    <div class="card-body">
                        <h4 class="card-title mt-5 text-center text-light">Register User :</h4>
                        <h4 class="card-title mt-5 text-center text-light">{{ $users }}</h4>
                    </div>
                </div>
            </div>

            <div class="col-md-4">
                <div class="card bg-dark">
                    <div class="card-body ">
                        <h4 class="card-title mt-5 text-center text-light">Booking Qty :</h4>
                        <h4 class="card-title mt-5 text-center text-light">{{ $orders }}</h4>
                    </div>
                </div>
            </div>

            <div class="col-md-4">
                <div class="card bg-dark">
                    <div class="card-body ">
                        <h4 class="card-title mt-5 text-center text-light">Sales Amount :</h4>
                        <h4 class="card-title mt-5 text-center text-light">{{ $sales }}</h4>
                    </div>
                </div>
            </div>

        </div>
    </div>

    <div class="container mt-4 d-flex justify-content-center align-items-center">
        <div class="w-50 m-5 card p-3">
            <h1 class="m-5">Sales by Day</h1>
            <canvas id="salesChart"></canvas>
        </div>

        <div class="w-50 m-5 card">
            <h1 class="mt-5">Order by Day</h1>
            <canvas id="ordersChart"></canvas>
        </div>
        {{-- chart library --}}
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
            var ctx = document.getElementById('salesChart').getContext('2d');
            var ordersChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: @json($sale_days),
                    datasets: [{
                        label: 'Total Orders',
                        data: @json($sale_totals),
                        backgroundColor: ['red', 'blue', 'purple', 'blue', 'green', ],
                    }]
                },
                options: {
                    scales: {
                        y: {
                            beginAtZero: true,
                            stepSize: 1
                        }
                    }
                }

            });

            var ctx = document.getElementById('ordersChart').getContext('2d');
            var ordersChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: @json($order_days),
                    datasets: [{
                        label: 'Total Orders',
                        data: @json($order_totals),
                        backgroundColor: ['red', 'blue', 'purple', 'blue', 'green', ],
                    }]
                },
                options: {
                    scales: {
                        y: {
                            beginAtZero: true,
                            stepSize: 1
                        }
                    }
                }

            });
        </script>

    </div>
@endsection
