from django.db import models


# ── Product (barcode cache) ────────────────────────────────
class Product(models.Model):
    """
    Cached product lookup table.
    First time a barcode is scanned we call Open Food Facts,
    save the result here, and return it instantly on every
    subsequent scan of the same barcode.
    """
    barcode = models.CharField(max_length=100, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    brand = models.CharField(max_length=100, blank=True, default='')
    image_url = models.URLField(blank=True, default='')
    # Price is NOT stored here — it is store-specific and set by the user
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.barcode})"


# ── Shopping trip ──────────────────────────────────────────
class ShoppingTrip(models.Model):
    name = models.CharField(max_length=100)
    budget = models.DecimalField(max_digits=10, decimal_places=2)
    spent = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    date = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date']

    def __str__(self):
        return f"{self.name} — ₱{self.spent}/{self.budget}"

    @property
    def saved(self):
        return float(self.budget) - float(self.spent)

    @property
    def is_over_budget(self):
        return float(self.spent) > float(self.budget)

    @property
    def budget_pct(self):
        if float(self.budget) == 0:
            return 0
        return round((float(self.spent) / float(self.budget)) * 100, 1)


# ── Trip item ──────────────────────────────────────────────
class TripItem(models.Model):
    trip = models.ForeignKey(
        ShoppingTrip,
        on_delete=models.CASCADE,
        related_name='items'
    )
    name = models.CharField(max_length=200)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    qty = models.PositiveIntegerField(default=1)
    icon_idx = models.IntegerField(default=0)
    barcode = models.CharField(max_length=100, blank=True, default='')

    def __str__(self):
        return f"{self.name} x{self.qty}"

    @property
    def total(self):
        return float(self.price) * self.qty