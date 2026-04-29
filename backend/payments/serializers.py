from rest_framework import serializers
from .models import Wallet, Transaction, Escrow

class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = '__all__'

class WalletSerializer(serializers.ModelSerializer):
    recent_transactions = serializers.SerializerMethodField()

    class Meta:
        model = Wallet
        fields = ['balance', 'escrow_balance', 'ai_credits', 'recent_transactions']

    def get_recent_transactions(self, obj):
        transactions = Transaction.objects.filter(wallet=obj).order_by('-created_at')[:10]
        return TransactionSerializer(transactions, many=True).data

class EscrowSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source='job.title', read_only=True)
    class Meta:
        model = Escrow
        fields = '__all__'
