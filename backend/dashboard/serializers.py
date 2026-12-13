from rest_framework import serializers

from bookings.models import Booking
from providers.models import ProviderProfile, Service, ServiceCategory


class CategorySerializer(serializers.ModelSerializer):
    service_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = ServiceCategory
        fields = ["id", "name", "description", "service_count"]

    def validate_name(self, value):
        if ServiceCategory.objects.filter(name__iexact=value).exists():
            raise serializers.ValidationError("This category already exists.")
        return value


def validate_decision(value):
    # An admin can only approve or reject, not move back to pending.
    if value not in ["APPROVED", "REJECTED"]:
        raise serializers.ValidationError("Status must be APPROVED or REJECTED.")
    return value


class ProviderSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)

    class Meta:
        model = ProviderProfile
        fields = [
            "id", "name", "email", "phone", "profile_photo", "description",
            "experience_years", "service_area", "service_district",
            "service_state", "service_pincode", "status",
        ]
        read_only_fields = [field for field in fields if field != "status"]

    def validate_status(self, value):
        return validate_decision(value)


class ServiceSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.user.name", read_only=True)
    provider_status = serializers.CharField(source="provider.status", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Service
        fields = [
            "id", "service_name", "description", "price", "provider_name",
            "provider_status", "category_name", "status",
        ]
        read_only_fields = [field for field in fields if field != "status"]

    def validate_status(self, value):
        return validate_decision(value)


class BookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.name", read_only=True)
    provider_name = serializers.CharField(source="service.provider.user.name", read_only=True)
    service_name = serializers.CharField(source="service.service_name", read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id", "customer_name", "provider_name", "service_name",
            "preferred_date", "status", "created_at",
        ]
