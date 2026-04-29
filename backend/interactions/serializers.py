from rest_framework import serializers
from .models import Review
from accounts.serializers import UserSerializer

class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.ReadOnlyField(source='reviewer.full_name')
    reviewee_name = serializers.ReadOnlyField(source='reviewee.full_name')

    class Meta:
        model = Review
        fields = ['id', 'reviewer', 'reviewee', 'job', 'rating', 'comment', 'created_at', 'reviewer_name', 'reviewee_name']
        read_only_fields = ['reviewer', 'created_at']
