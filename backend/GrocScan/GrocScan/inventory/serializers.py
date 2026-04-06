from rest_framework import serializers
from .models import Product, ShoppingTrip, TripItem


# ── Product ────────────────────────────────────────────────
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['id', 'barcode', 'name', 'brand', 'image_url']


# ── Trip item ──────────────────────────────────────────────
class TripItemSerializer(serializers.ModelSerializer):
    total = serializers.ReadOnlyField()

    class Meta:
        model = TripItem
        fields = ['id', 'name', 'price', 'qty', 'icon_idx', 'barcode', 'total']


# ── Shopping trip (read) ───────────────────────────────────
class ShoppingTripSerializer(serializers.ModelSerializer):
    items = TripItemSerializer(many=True, read_only=True)
    saved = serializers.ReadOnlyField()
    is_over_budget = serializers.ReadOnlyField()
    budget_pct = serializers.ReadOnlyField()
    date = serializers.DateTimeField(format="%b %d, %Y", read_only=True)

    class Meta:
        model = ShoppingTrip
        fields = [
            'id', 'name', 'budget', 'spent',
            'saved', 'is_over_budget', 'budget_pct',
            'date', 'items'
        ]


# ── Shopping trip (create) ─────────────────────────────────
class ShoppingTripCreateSerializer(serializers.ModelSerializer):
    items = TripItemSerializer(many=True)

    class Meta:
        model = ShoppingTrip
        fields = ['id', 'name', 'budget', 'spent', 'items']

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        trip = ShoppingTrip.objects.create(**validated_data)
        for item in items_data:
            TripItem.objects.create(trip=trip, **item)
        return trip