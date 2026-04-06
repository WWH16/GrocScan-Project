from django.contrib import admin
from .models import Product, ShoppingTrip, TripItem


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'brand', 'barcode', 'created_at')
    search_fields = ('name', 'brand', 'barcode')
    readonly_fields = ('created_at', 'updated_at')


class TripItemInline(admin.TabularInline):
    model = TripItem
    extra = 0
    readonly_fields = ('total',)


@admin.register(ShoppingTrip)
class ShoppingTripAdmin(admin.ModelAdmin):
    list_display = ('name', 'budget', 'spent', 'saved', 'is_over_budget', 'date')
    list_filter = ('date',)
    search_fields = ('name',)
    readonly_fields = ('saved', 'is_over_budget', 'budget_pct', 'date')
    inlines = [TripItemInline]


@admin.register(TripItem)
class TripItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'trip', 'price', 'qty', 'barcode', 'total')
    search_fields = ('name', 'trip__name', 'barcode')