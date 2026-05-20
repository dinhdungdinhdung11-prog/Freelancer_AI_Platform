from rest_framework import viewsets
from .models import AIAnalysis
from .serializers import AIAnalysisSerializer
from .services import get_ai_chat_response
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from accounts.models import FreelancerProfile
from .models import AIAnalysis, InterviewQuestion, InterviewPracticeHistory

# Class xử lý API (View) cho AIAnalysisViewSet
class AIAnalysisViewSet(viewsets.ModelViewSet):
    queryset = AIAnalysis.objects.all()
    serializer_class = AIAnalysisSerializer
    
# Class xử lý API (View) cho ChatWithAIView
class ChatWithAIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        user_message = request.data.get('user_message')
        session_id = request.data.get('session_id')
        
        if not user_message:
            return Response({"error": "Tin nhắn không được để trống."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Gọi hàm xử lý AI từ services.py
        result = get_ai_chat_response(request.user, user_message, session_id=session_id)
        
        if result["status"] == "success":
            return Response({"ai_response": result["ai_response"]}, status=status.HTTP_200_OK)
        else:
            return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Class xử lý API (View) cho AnalyzeCVView
class AnalyzeCVView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    # Hàm thực hiện post
    def post(self, request):
        from accounts.models import FreelancerProfile
        import os
        from django.conf import settings
        from .services import analyze_cv_strengths_weaknesses

        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            if not profile.cv_url:
                return Response({"error": "Bạn chưa tải CV lên hồ sơ. Vui lòng cập nhật CV tại trang cá nhân để AI có thể phân tích."}, status=status.HTTP_400_BAD_REQUEST)
            
            cv_path = profile.cv_url.path
            career_goal = request.data.get('career_goal')
            
            if career_goal:
                profile.career_goal = career_goal
                profile.interview_prep_data = None # Clear stale interview data
                profile.save()

            if not os.path.exists(cv_path):
                return Response({"error": "Không tìm thấy file CV trên máy chủ."}, status=status.HTTP_404_NOT_FOUND)
            
            result = analyze_cv_strengths_weaknesses(profile.id, cv_path, career_goal=career_goal)
            
            if result["status"] == "success":
                # Save the roadmap to the profile
                if isinstance(result.get("analysis"), dict) and "roadmap" in result["analysis"]:
                    profile.learning_roadmap = result["analysis"]
                    profile.save()
                return Response({"analysis": result["analysis"]}, status=status.HTTP_200_OK)
            else:
                return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GenerateQuizView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        task_title = request.data.get('task_title')
        career_goal = request.data.get('career_goal')

        if not task_title:
            return Response({"error": "Vui lòng cung cấp task_title."}, status=status.HTTP_400_BAD_REQUEST)

        from .services import generate_micro_quiz
        result = generate_micro_quiz(task_title, career_goal)

        if result["status"] == "success":
            return Response({"quiz": result["quiz"]}, status=status.HTTP_200_OK)
        else:
            return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GenerateMiniProjectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        topic_interest = request.data.get('topic_interest', 'Dự án thực tế')

        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            from .services import generate_mini_project
            result = generate_mini_project(profile, topic_interest)

            if result["status"] == "success":
                return Response({"project": result["project"]}, status=status.HTTP_200_OK)
            else:
                return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GenerateInterviewPrepView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            career_goal = profile.career_goal
            
            force_ai = request.data.get('force_ai', False)
            company_type = request.data.get('company_type', 'All')
            
            # Simple Rate Limiting for force_ai
            if force_ai:
                from django.core.cache import cache
                cache_key = f"generate_interview_{request.user.id}"
                count = cache.get(cache_key, 0)
                if count >= 3:
                    return Response({"error": "Bạn đã vượt quá số lần tạo mới bằng AI (3 lần / 10 phút). Vui lòng thử lại sau."}, status=status.HTTP_429_TOO_MANY_REQUESTS)
                cache.set(cache_key, count + 1, 600) # 10 phút
            
            from .services import generate_interview_prep
            result = generate_interview_prep(career_goal, user=request.user, force_ai=force_ai, company_type=company_type)

            if result["status"] == "success":
                # Save to profile
                profile.interview_prep_data = result["data"]
                profile.save()
                return Response(result["data"], status=status.HTTP_200_OK)
            else:
                return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SaveInterviewQuestionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            question_id = request.data.get('question_id')
            
            if not question_id:
                return Response({"error": "Vui lòng cung cấp question_id"}, status=status.HTTP_400_BAD_REQUEST)
                
            from .models import InterviewQuestion, SavedInterviewQuestion
            question = InterviewQuestion.objects.get(id=question_id)
            
            saved, created = SavedInterviewQuestion.objects.get_or_create(freelancer=profile, question=question)
            if not created:
                saved.delete()
                return Response({"status": "unsaved"}, status=status.HTTP_200_OK)
                
            return Response({"status": "saved"}, status=status.HTTP_201_CREATED)
            
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except InterviewQuestion.DoesNotExist:
            return Response({"error": "Câu hỏi không tồn tại trong Global Question Bank."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ReviewInterviewAnswerView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        question_text = request.data.get('question_text')
        question_type = request.data.get('question_type', 'General')
        user_answer = request.data.get('user_answer')

        if not question_text or not user_answer:
            return Response({"error": "Vui lòng cung cấp đầy đủ câu hỏi và câu trả lời."}, status=status.HTTP_400_BAD_REQUEST)

        from .services import review_interview_answer_with_ai
        result = review_interview_answer_with_ai(question_text, question_type, user_answer)

        if result["status"] == "success":
            # Save to history
            try:
                profile = FreelancerProfile.objects.get(user=request.user)
                InterviewPracticeHistory.objects.create(
                    freelancer=profile,
                    question_text=question_text,
                    question_type=question_type,
                    user_answer=user_answer,
                    ai_feedback=result["review"],
                    career_goal=profile.career_goal,
                    score=result["review"].get("score", 0)
                )
            except Exception as e:
                print("Failed to save practice history:", e)
                
            return Response({"review": result["review"]}, status=status.HTTP_200_OK)
        else:
            return Response({"error": result["message"]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class PracticeHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            history = InterviewPracticeHistory.objects.filter(freelancer=profile).order_by('-created_at')[:20]
            
            data = []
            for item in history:
                data.append({
                    "id": item.id,
                    "question_text": item.question_text,
                    "question_type": item.question_type,
                    "user_answer": item.user_answer,
                    "ai_feedback": item.ai_feedback,
                    "score": item.score,
                    "created_at": item.created_at
                })
            return Response(data, status=status.HTTP_200_OK)
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SemanticMatchJobsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            profile = FreelancerProfile.objects.get(user=request.user)
            from .services import find_matching_jobs, update_freelancer_embedding
            
            # Refresh embedding if requested
            if request.query_params.get('refresh') == 'true' or not profile.embedding:
                update_freelancer_embedding(profile)

            matching_jobs = find_matching_jobs(profile)
            
            results = []
            for job in matching_jobs:
                results.append({
                    "id": job.id,
                    "title": job.title,
                    "description": job.description[:200] + "...",
                    "budget": str(job.budget),
                    "distance": getattr(job, 'distance', 0) # lower is better
                })
                
            return Response({"matching_jobs": results}, status=status.HTTP_200_OK)
        except FreelancerProfile.DoesNotExist:
            return Response({"error": "Hồ sơ Freelancer không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
