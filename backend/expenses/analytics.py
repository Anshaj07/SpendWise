from decimal import Decimal
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Transaction, Budget
from .serializers import TransactionSerializer, BudgetSerializer


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()

        try:
            month = int(request.query_params.get("month", today.month))
            year = int(request.query_params.get("year", today.year))

            if not 1 <= month <= 12 or not 1 <= year <= 9999:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid month or year"},
                status=400
            )

        transactions = Transaction.objects.filter(
            user=request.user
        ).select_related("category")

        monthly_transactions = transactions.filter(
            date__month=month,
            date__year=year
        )

        income = monthly_transactions.filter(
            category__type="income"
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0")

        expenses = monthly_transactions.filter(
            category__type="expense"
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0")

        balance = income - expenses

        savings_rate = Decimal("0")

        if income > 0:
            savings_rate = round((balance / income) * 100, 2)

        expense_breakdown = monthly_transactions.filter(
            category__type="expense"
        ).values(
            "category__name"
        ).annotate(
            total=Sum("amount")
        ).order_by("-total")

        category_expenses = []

        for item in expense_breakdown:
            category_expenses.append({
                "category": item["category__name"],
                "amount": float(item["total"])
            })

        trends = transactions.filter(
            date__year=year
        ).annotate(
            month=TruncMonth("date")
        ).values(
            "month", "category__type"
        ).annotate(
            total=Sum("amount")
        ).order_by("month")

        monthly_trends = []

        for m in range(1, 13):
            monthly_trends.append({
                "month": m,
                "income": 0,
                "expenses": 0
            })

        for item in trends:
            index = item["month"].month - 1

            if item["category__type"] == "income":
                monthly_trends[index]["income"] = float(item["total"])
            else:
                monthly_trends[index]["expenses"] = float(item["total"])

        budgets = Budget.objects.filter(
            user=request.user,
            month=month,
            year=year
        ).select_related("category")

        recent_transactions = monthly_transactions.order_by(
            "-date", "-id"
        )[:5]

        return Response({
            "month": month,
            "year": year,
            "summary": {
                "total_income": float(income),
                "total_expenses": float(expenses),
                "balance": float(balance),
                "savings_rate": float(savings_rate)
            },
            "category_expenses": category_expenses,
            "monthly_trends": monthly_trends,
            "budgets": BudgetSerializer(budgets, many=True).data,
            "recent_transactions": TransactionSerializer(
                recent_transactions,
                many=True
            ).data
        })