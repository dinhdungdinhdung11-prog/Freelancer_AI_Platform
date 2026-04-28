from rest_framework import viewsets, permissions
from .models import Review
from .serializers import ReviewSerializer

class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(reviewer=self.request.user)

    def get_queryset(self):
        queryset = Review.objects.all()
        reviewee_id = self.request.query_params.get('reviewee_id')
        if reviewee_id:
            queryset = queryset.filter(reviewee_id=reviewee_id)
        return queryset
