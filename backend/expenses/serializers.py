from rest_framework import serializers
from .models import Category, Transaction, Budget


class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = ['id', 'name', 'type']
        read_only_fields = ['id']

    def validate(self, attrs):
        user = self.context['request'].user
        name = attrs.get('name', getattr(self.instance, 'name', None))
        category_type = attrs.get(
            'type', getattr(self.instance, 'type', None)
        )

        categories = Category.objects.filter(
            user=user,
            name__iexact=name,
            type=category_type
        )

        if self.instance:
            categories = categories.exclude(pk=self.instance.pk)

            if category_type != self.instance.type:
                if (
                    Transaction.objects.filter(
                        category=self.instance
                    ).exists()
                    or Budget.objects.filter(
                        category=self.instance
                    ).exists()
                ):
                    raise serializers.ValidationError({
                        'type': 'Cannot change the type of a category in use.'
                    })

        if categories.exists():
            raise serializers.ValidationError(
                "This category already exists."
            )

        return attrs


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.name',
        read_only=True
    )

    type = serializers.CharField(
        source='category.type',
        read_only=True
    )

    class Meta:
        model = Transaction
        fields = [
            'id',
            'title',
            'category',
            'category_name',
            'type',
            'amount',
            'description',
            'date',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

    def validate_category(self, value):
        if value.user != self.context['request'].user:
            raise serializers.ValidationError(
                "Invalid category."
            )
        return value

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Amount must be greater than zero."
            )
        return value


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.name',
        read_only=True
    )

    spent = serializers.SerializerMethodField()
    remaining = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = [
            'id',
            'category',
            'category_name',
            'amount',
            'month',
            'year',
            'spent',
            'remaining',
            'created_at',
        ]

        read_only_fields = ['id', 'created_at']

    def validate_category(self, value):
        if value.user != self.context['request'].user:
            raise serializers.ValidationError(
                "Invalid category."
            )

        if value.type != 'expense':
            raise serializers.ValidationError(
                "Budgets can only be created for expense categories."
            )

        return value

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Budget must be greater than zero."
            )
        return value

    def validate_month(self, value):
        if not 1 <= value <= 12:
            raise serializers.ValidationError(
                "Month must be between 1 and 12."
            )
        return value

    def validate_year(self, value):
        if not 1 <= value <= 9999:
            raise serializers.ValidationError(
                "Invalid year."
            )
        return value

    def validate(self, attrs):
        user = self.context['request'].user

        category = attrs.get(
            'category', getattr(self.instance, 'category', None)
        )

        month = attrs.get(
            'month', getattr(self.instance, 'month', None)
        )

        year = attrs.get(
            'year', getattr(self.instance, 'year', None)
        )

        budgets = Budget.objects.filter(
            user=user,
            category=category,
            month=month,
            year=year
        )

        if self.instance:
            budgets = budgets.exclude(pk=self.instance.pk)

        if budgets.exists():
            raise serializers.ValidationError(
                "A budget already exists for this category and month."
            )

        return attrs

    def get_spent(self, obj):
        from django.db.models import Sum

        return Transaction.objects.filter(
            user=obj.user,
            category=obj.category,
            date__month=obj.month,
            date__year=obj.year
        ).aggregate(total=Sum('amount'))['total'] or 0

    def get_remaining(self, obj):
        return obj.amount - self.get_spent(obj)