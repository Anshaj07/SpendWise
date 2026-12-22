from django.http import JsonResponse
from django.db.models.deletion import ProtectedError
from rest_framework import viewsets, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import Category, Transaction, Budget
from .serializers import (
    CategorySerializer,
    TransactionSerializer,
    BudgetSerializer,
)


def home(request):
    return JsonResponse({
        "message": "Welcome to SpendWise",
        "status": "success"
    })


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Category.objects.filter(
            user=self.request.user
        ).order_by('name')

        category_type = self.request.query_params.get('type')

        if category_type:
            queryset = queryset.filter(type=category_type)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()

        if Budget.objects.filter(category=instance).exists():
            return Response(
                {
                    "detail": "Delete associated budgets first."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    "detail": "This category contains transactions."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class TransactionViewSet(viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    search_fields = [
        'title',
        'description',
        'category__name',
    ]

    ordering_fields = ['date', 'amount', 'created_at']
    ordering = ['-date', '-id']

    def get_queryset(self):
        queryset = Transaction.objects.filter(
            user=self.request.user
        ).select_related('category')

        transaction_type = self.request.query_params.get('type')
        category = self.request.query_params.get('category')
        month = self.request.query_params.get('month')
        year = self.request.query_params.get('year')

        if transaction_type:
            queryset = queryset.filter(
                category__type=transaction_type
            )

        try:
            if category:
                queryset = queryset.filter(category_id=int(category))

            if month:
                month = int(month)

                if not 1 <= month <= 12:
                    raise ValueError

                queryset = queryset.filter(date__month=month)

            if year:
                year = int(year)

                if not 1 <= year <= 9999:
                    raise ValueError

                queryset = queryset.filter(date__year=year)

        except ValueError:
            raise ValidationError(
                "Invalid category, month or year."
            )

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Budget.objects.filter(
            user=self.request.user
        ).select_related('category').order_by(
            '-year', '-month', 'category__name'
        )

        month = self.request.query_params.get('month')
        year = self.request.query_params.get('year')

        try:
            if month:
                month = int(month)

                if not 1 <= month <= 12:
                    raise ValueError

                queryset = queryset.filter(month=month)

            if year:
                year = int(year)

                if not 1 <= year <= 9999:
                    raise ValueError

                queryset = queryset.filter(year=year)

        except ValueError:
            raise ValidationError("Invalid month or year.")

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)