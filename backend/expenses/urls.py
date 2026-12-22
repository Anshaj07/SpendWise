from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    home,
    CategoryViewSet,
    TransactionViewSet,
    BudgetViewSet
)
from .analytics import DashboardView

router = DefaultRouter()

router.register("categories", CategoryViewSet, basename="category")
router.register("transactions", TransactionViewSet, basename="transaction")
router.register("budgets", BudgetViewSet, basename="budget")

urlpatterns = [
    path("", home, name="home"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("", include(router.urls)),
]