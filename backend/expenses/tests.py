from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from decimal import Decimal
from datetime import date

from .models import Category, Transaction, Budget


class ExpenseTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="user1",
            password="StrongPassword@123"
        )

        self.other_user = User.objects.create_user(
            username="user2",
            password="StrongPassword@456"
        )

        self.client.force_authenticate(user=self.user)

        self.food = Category.objects.create(
            user=self.user,
            name="Food",
            type="expense"
        )

        self.salary = Category.objects.create(
            user=self.user,
            name="Salary",
            type="income"
        )

        self.other_category = Category.objects.create(
            user=self.other_user,
            name="Private Category",
            type="expense"
        )

        self.expense = Transaction.objects.create(
            user=self.user,
            category=self.food,
            title="Lunch",
            amount=Decimal("250.00"),
            date=date(2026, 12, 22)
        )

        self.income = Transaction.objects.create(
            user=self.user,
            category=self.salary,
            title="Salary",
            amount=Decimal("25000.00"),
            date=date(2026, 12, 22)
        )

        self.budget = Budget.objects.create(
            user=self.user,
            category=self.food,
            amount=Decimal("5000.00"),
            month=12,
            year=2026
        )

    def test_unauthorized_transactions(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/transactions/")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_category(self):
        response = self.client.post("/api/categories/", {
            "name": "Transport",
            "type": "expense"
        })

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_duplicate_category(self):
        response = self.client.post("/api/categories/", {
            "name": "Food",
            "type": "expense"
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_category_isolation(self):
        response = self.client.get("/api/categories/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        ids = [item["id"] for item in response.data]

        self.assertNotIn(self.other_category.id, ids)

    def test_protected_category_deletion(self):
        response = self.client.delete(
            f"/api/categories/{self.food.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_transaction(self):
        response = self.client.post("/api/transactions/", {
            "title": "Dinner",
            "category": self.food.id,
            "amount": "350.00",
            "description": "Dinner with friends",
            "date": "2026-12-22"
        })

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_negative_transaction_amount(self):
        response = self.client.post("/api/transactions/", {
            "title": "Invalid Expense",
            "category": self.food.id,
            "amount": "-100.00",
            "date": "2026-12-22"
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_transaction(self):
        response = self.client.patch(
            f"/api/transactions/{self.expense.id}/",
            {"amount": "400.00"}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.expense.refresh_from_db()

        self.assertEqual(self.expense.amount, Decimal("400.00"))

    def test_delete_transaction(self):
        response = self.client.delete(
            f"/api/transactions/{self.expense.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.assertFalse(
            Transaction.objects.filter(id=self.expense.id).exists()
        )

    def test_other_users_category(self):
        response = self.client.post("/api/transactions/", {
            "title": "Unauthorized Expense",
            "category": self.other_category.id,
            "amount": "100.00",
            "date": "2026-12-22"
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_transaction_isolation(self):
        private_transaction = Transaction.objects.create(
            user=self.other_user,
            category=self.other_category,
            title="Private Expense",
            amount=Decimal("500.00"),
            date=date(2026, 12, 22)
        )

        response = self.client.get(
            f"/api/transactions/{private_transaction.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_transaction_filter(self):
        response = self.client.get(
            "/api/transactions/?type=expense"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["title"], "Lunch")

    def test_create_budget(self):
        response = self.client.post("/api/budgets/", {
            "category": self.food.id,
            "amount": "6000.00",
            "month": 1,
            "year": 2027
        })

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_duplicate_budget(self):
        response = self.client.post("/api/budgets/", {
            "category": self.food.id,
            "amount": "5000.00",
            "month": 12,
            "year": 2026
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_income_category_budget(self):
        response = self.client.post("/api/budgets/", {
            "category": self.salary.id,
            "amount": "5000.00",
            "month": 12,
            "year": 2026
        })

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_budget_calculation(self):
        response = self.client.get(
            f"/api/budgets/{self.budget.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(
            Decimal(str(response.data["spent"])),
            Decimal("250.00")
        )

        self.assertEqual(
            Decimal(str(response.data["remaining"])),
            Decimal("4750.00")
        )

    def test_dashboard_calculation(self):
        response = self.client.get(
            "/api/dashboard/?month=12&year=2026"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        summary = response.data["summary"]

        self.assertEqual(
            Decimal(str(summary["total_income"])),
            Decimal("25000.00")
        )

        self.assertEqual(
            Decimal(str(summary["total_expenses"])),
            Decimal("250.00")
        )

        self.assertEqual(
            Decimal(str(summary["balance"])),
            Decimal("24750.00")
        )

        self.assertEqual(
            Decimal(str(summary["savings_rate"])),
            Decimal("99")
        )

    def test_empty_month_dashboard(self):
        response = self.client.get(
            "/api/dashboard/?month=11&year=2026"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(
            Decimal(str(response.data["summary"]["total_expenses"])),
            Decimal("0")
        )