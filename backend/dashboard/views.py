from django.db.models import Count, ProtectedError
from rest_framework import generics, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from bookings.models import Booking
from providers.models import ProviderProfile, Service, ServiceCategory

from .serializers import (
    BookingSerializer,
    CategorySerializer,
    ProviderSerializer,
    ServiceSerializer,
)

# Every view uses IsAdminUser, so only users with is_staff=True get access.


class CategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return ServiceCategory.objects.annotate(
            service_count=Count("services")
        ).order_by("name")


class CategoryDeleteView(generics.DestroyAPIView):
    queryset = ServiceCategory.objects.all()
    permission_classes = [IsAdminUser]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This category is used by services, so it cannot be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )


class ProviderListView(generics.ListAPIView):
    queryset = ProviderProfile.objects.select_related("user").order_by("-id")
    serializer_class = ProviderSerializer
    permission_classes = [IsAdminUser]


class ProviderStatusView(generics.UpdateAPIView):
    queryset = ProviderProfile.objects.select_related("user")
    serializer_class = ProviderSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ["patch"]


class ServiceListView(generics.ListAPIView):
    queryset = Service.objects.select_related("provider__user", "category").order_by("-id")
    serializer_class = ServiceSerializer
    permission_classes = [IsAdminUser]


class ServiceStatusView(generics.UpdateAPIView):
    queryset = Service.objects.select_related("provider__user", "category")
    serializer_class = ServiceSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ["patch"]


class BookingListView(generics.ListAPIView):
    queryset = Booking.objects.select_related(
        "customer", "service__provider__user"
    ).order_by("-created_at")
    serializer_class = BookingSerializer
    permission_classes = [IsAdminUser]
