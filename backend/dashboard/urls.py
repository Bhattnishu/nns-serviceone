from django.urls import path

from . import views

urlpatterns = [
    path("categories/", views.CategoryListCreateView.as_view()),
    path("categories/<int:pk>/", views.CategoryDeleteView.as_view()),
    path("providers/", views.ProviderListView.as_view()),
    path("providers/<int:pk>/", views.ProviderStatusView.as_view()),
    path("services/", views.ServiceListView.as_view()),
    path("services/<int:pk>/", views.ServiceStatusView.as_view()),
    path("bookings/", views.BookingListView.as_view()),
]
