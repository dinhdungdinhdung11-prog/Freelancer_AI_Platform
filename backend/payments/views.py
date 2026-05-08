import stripe
import requests
import time
import json
from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import views, status, permissions
from rest_framework.response import Response
from .models import Wallet, Transaction, Escrow
from .serializers import WalletSerializer, TransactionSerializer, EscrowSerializer
from .momo_utils import create_momo_payment, verify_momo_signature
from jobs.models import Job

stripe.api_key = settings.STRIPE_SECRET_KEY
webhook_secret = getattr(settings, 'STRIPE_WEBHOOK_SECRET', None)

# Class xử lý API (View) cho WalletDetailView
class WalletDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện get
    def get(self, request):
        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        serializer = WalletSerializer(wallet)
        return Response(serializer.data)

# Class xử lý API (View) cho DepositView
class DepositView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        amount = request.data.get('amount')
        if not amount or float(amount) <= 0:
            return Response({'error': 'Invalid amount'}, status=status.HTTP_400_BAD_REQUEST)

        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        with transaction.atomic():
            wallet.balance += Decimal(str(amount))
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type=Transaction.TransactionType.DEPOSIT,
                status=Transaction.Status.COMPLETED,
                description=f"Deposited ${amount}"
            )

        return Response({'message': f'Successfully deposited ${amount}', 'balance': wallet.balance})

# Class xử lý API (View) cho CreatePaymentIntentView
class CreatePaymentIntentView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        amount = request.data.get('amount')
        if not amount or float(amount) <= 0:
            return Response({'error': 'Invalid amount'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Create a PaymentIntent with the order amount and currency
            intent = stripe.PaymentIntent.create(
                amount=int(float(amount) * 100), # Stripe expects cents
                currency='usd',
                automatic_payment_methods={'enabled': True},
                metadata={
                    'user_id': request.user.id,
                    'type': 'deposit'
                }
            )
            return Response({'clientSecret': intent.client_secret})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

# Class xử lý API (View) cho StripeWebhookView
class StripeWebhookView(views.APIView):
    permission_classes = [permissions.AllowAny] # Stripe needs to call this without auth

    # Hàm thực hiện post
    def post(self, request):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        event = None

        try:
            event = stripe.Webhook.construct_event(
                payload, sig_header, webhook_secret
            )
        except ValueError as e:
            return Response({'error': 'Invalid payload'}, status=status.HTTP_400_BAD_REQUEST)
        except stripe.error.SignatureVerificationError as e:
            return Response({'error': 'Invalid signature'}, status=status.HTTP_400_BAD_REQUEST)

        # Handle the event
        if event['type'] == 'payment_intent.succeeded':
            payment_intent = event['data']['object']
            user_id = payment_intent['metadata'].get('user_id')
            amount = payment_intent['amount'] / 100.0

            if user_id:
                from django.contrib.auth import get_user_model
                User = get_user_model()
                try:
                    user = User.objects.get(id=user_id)
                    wallet, _ = Wallet.objects.get_or_create(user=user)
                    
                    with transaction.atomic():
                        wallet.balance += Decimal(str(amount))
                        wallet.save()

                        Transaction.objects.create(
                            wallet=wallet,
                            amount=amount,
                            transaction_type=Transaction.TransactionType.DEPOSIT,
                            status=Transaction.Status.COMPLETED,
                            description=f"Stripe Deposit: {payment_intent['id']}"
                        )
                except User.DoesNotExist:
                    pass

        return Response({'status': 'success'})

# Class xử lý API (View) cho MoMoCreatePaymentView
class MoMoCreatePaymentView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        amount = request.data.get('amount')
        order_info = request.data.get('order_info', 'Nạp tiền vào ví FreelanceAI')
        
        if not amount or int(amount) < 1000:
            return Response({'error': 'Số tiền tối thiểu là 1,000đ'}, status=status.HTTP_400_BAD_REQUEST)

        order_id = f"PAY_{int(time.time())}_{request.user.id}"
        
        # Define URLs
        # In production, these should be absolute URLs
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        backend_url = getattr(settings, 'BACKEND_URL', 'http://127.0.0.1:8000')
        return_url = f"{frontend_url}/wallet?status=success"
        notify_url = f"{backend_url}/api/payments/momo-ipn/"

        response = create_momo_payment(amount, order_id, order_info, return_url, notify_url)
        
        if response.get('resultCode') == 0:
            # Create a pending transaction
            wallet, _ = Wallet.objects.get_or_create(user=request.user)
            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type=Transaction.TransactionType.DEPOSIT,
                status=Transaction.Status.PENDING,
                order_id=order_id,
                description=order_info
            )
            return Response(response)
        else:
            return Response({'error': response.get('message', 'MoMo API Error')}, status=status.HTTP_400_BAD_REQUEST)

# Class xử lý API (View) cho MoMoIPNView
class MoMoIPNView(views.APIView):
    permission_classes = [permissions.AllowAny]

    # Hàm thực hiện post
    def post(self, request):
        # IMPORTANT: Use raw body for signature verification as required by security best practices
        payload = request.body.decode('utf-8')
        try:
            data = json.loads(payload)
        except:
            return Response({'error': 'Invalid JSON'}, status=status.HTTP_400_BAD_REQUEST)
            
        secret_key = getattr(settings, 'MOMO_SECRET_KEY', '')

        # 1. Verify Signature using original fields
        if not verify_momo_signature(data.copy(), secret_key):
            return Response({'error': 'Invalid signature'}, status=status.HTTP_400_BAD_REQUEST)

        order_id = data.get('orderId')
        result_code = data.get('resultCode')
        amount = data.get('amount')

        # 2. Check Idempotency & Process with Row-level locking
        try:
            with transaction.atomic():
                # select_for_update() prevents other processes from touching this transaction simultaneously
                tx = Transaction.objects.select_for_update().get(order_id=order_id)
                
                if tx.status == Transaction.Status.COMPLETED:
                    return Response(status=status.HTTP_204_NO_CONTENT)

                if result_code == 0:
                    tx.status = Transaction.Status.COMPLETED
                    tx.wallet.balance += Decimal(str(amount))
                    tx.wallet.save()
                    tx.save()
                    
                    # Update User Profile to PRO if applicable
                    # For graduation project, any deposit >= 50k makes user PRO
                    if float(amount) >= 50000:
                        profile = tx.wallet.user.freelancer_profile
                        if profile:
                            profile.is_pro = True
                            profile.save()
                else:
                    tx.status = Transaction.Status.FAILED
                    tx.save()
        except Transaction.DoesNotExist:
            return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)

        return Response(status=status.HTTP_204_NO_CONTENT)

# Class xử lý API (View) cho MockPaymentSuccessView
class MockPaymentSuccessView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        order_id = request.data.get('orderId')
        amount = request.data.get('amount')

        if not order_id or not amount:
            return Response({'error': 'Missing orderId or amount'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                tx = Transaction.objects.select_for_update().get(order_id=order_id)
                
                if tx.status == Transaction.Status.COMPLETED:
                    return Response({'message': 'Already processed'}, status=status.HTTP_200_OK)

                tx.status = Transaction.Status.COMPLETED
                tx.wallet.balance += Decimal(str(amount))
                tx.wallet.save()
                tx.save()
                
                return Response({'message': 'Simulation Success! Wallet updated.'}, status=status.HTTP_200_OK)
        except Transaction.DoesNotExist:
            return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)

# Class xử lý API (View) cho BuyAICreditsView
class BuyAICreditsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        cost = settings.AI_CREDIT_PRICE
        credits_to_add = settings.AI_CREDITS_PER_PURCHASE

        if wallet.balance < cost:
            return Response({'error': 'Insufficient balance'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            wallet.balance -= cost
            wallet.ai_credits += credits_to_add
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=cost,
                transaction_type=Transaction.TransactionType.AI_CREDIT_PURCHASE,
                status=Transaction.Status.COMPLETED,
                description=f"Purchased {credits_to_add} AI Credits"
            )

        return Response({'message': f'Successfully purchased {credits_to_add} credits'})

# Class xử lý API (View) cho EscrowActionView
class EscrowActionView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request, action):
        job_id = request.data.get('job_id')
        job = Job.objects.get(id=job_id)

        if action == 'lock':
            if job.client != request.user:
                return Response({'error': 'Only client can lock funds'}, status=status.HTTP_403_FORBIDDEN)
            
            wallet = request.user.wallet
            if wallet.balance < job.budget:
                return Response({'error': 'Insufficient balance'}, status=status.HTTP_400_BAD_REQUEST)

            with transaction.atomic():
                wallet.balance -= job.budget
                wallet.escrow_balance += job.budget
                wallet.save()

                Escrow.objects.create(
                    job=job,
                    client=request.user,
                    amount=job.budget,
                    status=Escrow.Status.LOCKED
                )

                Transaction.objects.create(
                    wallet=wallet,
                    amount=job.budget,
                    transaction_type=Transaction.TransactionType.ESCROW_LOCK,
                    status=Transaction.Status.COMPLETED,
                    description=f"Locked funds for job: {job.title}"
                )
            return Response({'message': 'Funds locked in escrow'})

        elif action == 'release':
            escrow = job.escrow
            if escrow.client != request.user:
                return Response({'error': 'Only client can release funds'}, status=status.HTTP_403_FORBIDDEN)

            if escrow.status != Escrow.Status.LOCKED:
                return Response({'error': 'Escrow is not in LOCKED status'}, status=status.HTTP_400_BAD_REQUEST)

            # Find the winning freelancer
            winning_app = job.applications.filter(status='accepted').first()
            if not winning_app:
                return Response({'error': 'No accepted freelancer found'}, status=status.HTTP_400_BAD_REQUEST)

            freelancer = winning_app.freelancer
            freelancer_wallet, _ = Wallet.objects.get_or_create(user=freelancer)
            client_wallet = request.user.wallet

            with transaction.atomic():
                platform_fee = escrow.amount * 0.10 # 10% fee
                payout_amount = escrow.amount - platform_fee

                client_wallet.escrow_balance -= escrow.amount
                client_wallet.save()

                freelancer_wallet.balance += payout_amount
                freelancer_wallet.save()

                escrow.status = Escrow.Status.RELEASED
                escrow.freelancer = freelancer
                escrow.released_at = timezone.now()
                escrow.save()

                Transaction.objects.create(
                    wallet=freelancer_wallet,
                    amount=payout_amount,
                    transaction_type=Transaction.TransactionType.ESCROW_RELEASE,
                    status=Transaction.Status.COMPLETED,
                    description=f"Received payment for job: {job.title}"
                )
            return Response({'message': 'Funds released to freelancer'})

        return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
