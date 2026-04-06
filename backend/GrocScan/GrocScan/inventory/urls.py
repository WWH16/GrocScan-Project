from django.urls import path
from . import views

urlpatterns = [
    # Health
    path('health/', views.health_check),

    # Barcode lookup
    path('products/lookup/', views.barcode_lookup),

    # Trips
    path('trips/', views.trips_list),
    path('trips/stats/', views.trip_stats),
    path('trips/<int:pk>/', views.trip_detail),
]