import requests
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Product, ShoppingTrip, TripItem
from .serializers import (
    ProductSerializer,
    ShoppingTripSerializer,
    ShoppingTripCreateSerializer,
    TripItemSerializer,
)

# Open Food Facts base URL — free, no key needed
OFF_API = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"


# ── HEALTH CHECK ──────────────────────────────────────────
@api_view(['GET'])
def health_check(request):
    return Response({"status": "ok", "app": "SulitScan"})


# ── BARCODE LOOKUP ────────────────────────────────────────
@api_view(['GET'])
def barcode_lookup(request):
    """
    GET /api/products/lookup/?barcode=4800016014901

    Flow:
    1. Check local Product cache first (fast)
    2. If not found, call Open Food Facts API
    3. If found on OFF, save to local cache and return
    4. If not found anywhere, return 404 with a helpful message
    """
    barcode = request.query_params.get('barcode', '').strip()

    if not barcode:
        return Response(
            {"error": "barcode parameter is required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # ── Step 1: check local cache ──
    try:
        product = Product.objects.get(barcode=barcode)
        return Response({
            "found": True,
            "source": "cache",
            "product": ProductSerializer(product).data
        })
    except Product.DoesNotExist:
        pass

    # ── Step 2: call Open Food Facts ──
    try:
        response = requests.get(
            OFF_API.format(barcode=barcode),
            timeout=5,
            headers={"User-Agent": "SulitScan/1.0 (grocery budget tracker)"}
        )
        data = response.json()
    except requests.RequestException:
        return Response(
            {"error": "Could not reach product database. Check your connection."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    # ── Step 3: parse OFF response ──
    if data.get("status") != 1:
        # Product not found in Open Food Facts
        return Response(
            {
                "found": False,
                "message": "Product not found. Please enter the name manually.",
                "barcode": barcode,
            },
            status=status.HTTP_404_NOT_FOUND
        )

    p = data.get("product", {})

    # Extract the best available product name
    name = (
        p.get("product_name_en")
        or p.get("product_name")
        or p.get("abbreviated_product_name")
        or "Unknown Product"
    ).strip()

    brand = (p.get("brands") or "").split(",")[0].strip()
    image_url = p.get("image_front_small_url") or p.get("image_url") or ""

    # ── Step 4: save to local cache ──
    product = Product.objects.create(
        barcode=barcode,
        name=name,
        brand=brand,
        image_url=image_url,
    )

    return Response({
        "found": True,
        "source": "open_food_facts",
        "product": ProductSerializer(product).data
    })


# ── TRIPS ─────────────────────────────────────────────────
@api_view(['GET', 'POST'])
def trips_list(request):
    if request.method == 'GET':
        trips = ShoppingTrip.objects.all()
        serializer = ShoppingTripSerializer(trips, many=True)
        return Response(serializer.data)

    if request.method == 'POST':
        serializer = ShoppingTripCreateSerializer(data=request.data)
        if serializer.is_valid():
            trip = serializer.save()
            out = ShoppingTripSerializer(trip)
            return Response(out.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'DELETE'])
def trip_detail(request, pk):
    trip = get_object_or_404(ShoppingTrip, pk=pk)

    if request.method == 'GET':
        serializer = ShoppingTripSerializer(trip)
        return Response(serializer.data)

    if request.method == 'DELETE':
        trip.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── STATS ─────────────────────────────────────────────────
@api_view(['GET'])
def trip_stats(request):
    trips = ShoppingTrip.objects.all()
    total_trips = trips.count()

    if total_trips == 0:
        return Response({"total_trips": 0, "avg_spent": 0, "total_saved": 0})

    total_spent_sum = sum(float(t.spent) for t in trips)
    total_saved = sum(max(0, float(t.budget) - float(t.spent)) for t in trips)

    return Response({
        "total_trips": total_trips,
        "avg_spent": round(total_spent_sum / total_trips, 2),
        "total_saved": round(total_saved, 2),
    })