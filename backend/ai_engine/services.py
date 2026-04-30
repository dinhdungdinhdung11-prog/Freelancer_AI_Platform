import json
from google import genai
from google.genai import types
from django.conf import settings
from django.db import transaction
from accounts.models import FreelancerProfile
from jobs.models import Skill, FreelancerSkill
from notifications.models import AIChatHistory

client = genai.Client(api_key=settings.GEMINI_API_KEY)

# Hàm thực hiện process cv with ai
def process_cv_with_ai(freelancer_profile_id, cv_absolute_path):
    """
    Hàm nhận đường dẫn file (PDF, ảnh scan), tải lên Gemini để đọc 
    và trích xuất dữ liệu, sau đó lưu vào Database.
    """
    
    system_instruction = """
    Bạn là chuyên gia HR AI. Hãy đọc nội dung trong file CV đính kèm và trích xuất kỹ năng.
    Chú ý: File có thể là ảnh scan, hãy đọc thật kỹ toàn bộ văn bản có trong ảnh/file.
    Chỉ trả về JSON thuần túy theo cấu trúc: 
    { "skills": [{"skill_name": "Tên", "category": "Technical/Soft_Skill", "level": 1-5}], "summary": "Tóm tắt" }
    """
    
    cv_file_uploaded = None
    
    try:
        # 1. Tải trực tiếp file CV lên server của Gemini (hỗ trợ đọc cả PDF text và PDF ảnh scan)
        cv_file_uploaded = client.files.upload(file=cv_absolute_path)
        
        # 2. Gọi API sử dụng model Gemini 2.5 Flash, truyền cả file và system_instruction
        response = client.models.generate_content(
            model="gemini-flash-latest", 
            contents=[cv_file_uploaded, system_instruction],
            config=types.GenerateContentConfig(
                response_mime_type="application/json", # Ép AI trả về JSON thuần
            )
        )
        
        # 3. Parse JSON từ AI trả về
        ai_data = json.loads(response.text)
        
        # Lấy profile từ DB
        profile = FreelancerProfile.objects.get(id=freelancer_profile_id)
        
        # 4. Lưu vào Database (Dùng transaction để an toàn)
        with transaction.atomic():
            profile.ai_summary_report = ai_data.get("summary", "")
            profile.save()
            
            FreelancerSkill.objects.filter(freelancer=profile, is_ai_extracted=True).delete()
            
            for skill_item in ai_data.get("skills", []):
                skill_name = skill_item.get("skill_name", "").strip()
                category = skill_item.get("category", "Technical")
                level = skill_item.get("level", 3)
                
                if not skill_name:
                    continue
                
                skill_obj, created = Skill.objects.get_or_create(
                    name__iexact=skill_name, 
                    defaults={'name': skill_name, 'category': category}
                )
                
                FreelancerSkill.objects.create(
                    freelancer=profile,
                    skill=skill_obj,
                    level=level,
                    is_ai_extracted=True
                )
                
        return {"status": "success", "message": "Trích xuất CV (kể cả Scan) thành công"}

    except json.JSONDecodeError:
        return {"status": "error", "message": "AI trả về dữ liệu không đúng chuẩn JSON."}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        # 5. Dọn dẹp: Xóa file trên server Google sau khi xử lý xong để bảo mật và tiết kiệm
        if cv_file_uploaded:
            try:
                client.files.delete(name=cv_file_uploaded.name)
            except Exception:
                pass
            
# Hàm lấy dữ liệu ai chat response
def get_ai_chat_response(user, user_message):
    """
    Hàm nhận tin nhắn của User, gửi cho Gemini và lưu lịch sử chat.
    """
    try:
        # 1. Gọi Gemini 2.5 Flash
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=user_message,
        )
        ai_reply = response.text

        # 2. Lưu vào lịch sử (Notification App)
        AIChatHistory.objects.create(
            user=user,
            user_message=user_message,
            ai_response=ai_reply
        )

        return {"status": "success", "ai_response": ai_reply}
        
    except Exception as e:
        print("====== AI GEMINI ERROR DETAIL: ======")
        print(str(e))
        print("=========================================")
        return {"status": "error", "message": str(e)}

# Hàm thực hiện generate bio with ai
def generate_bio_with_ai(profile):
    try:
        ext_info = getattr(profile, 'ext_info', None)
        title = ext_info.professional_title if (ext_info and ext_info.professional_title) else "Freelancer"
        
        experience = profile.experience if hasattr(profile, 'experience') else []
        education = profile.education if hasattr(profile, 'education') else []

        exp_str = ', '.join([e.get('title', '') + ' tại ' + e.get('company', '') for e in experience])
        edu_str = ', '.join([e.get('degree', '') for e in education])

        prompt = f"""
        Bạn là chuyên gia viết hồ sơ cá nhân (Bio) trên nền tảng kết nối việc làm.
        Hãy đóng vai tôi để viết một đoạn giới thiệu bản thân thật ấn tượng, súc tích (khoảng 3-4 câu, tiếng Việt).
        
        Thông tin của tôi:
        - Vị trí chuyên môn: {title}
        - Lĩnh vực học vấn: {edu_str}
        - Kinh nghiệm: {exp_str}

        Lưu ý: Kết hợp các thông tin một cách chân thực và chuyên nghiệp. Chỉ trả về một đoạn text, tuyệt đối KHÔNG có lời chào, ngoặc kép, KHÔNG giải thích gì thêm.
        """
        
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=prompt,
        )
        bio_text = response.text.replace('"', '').replace('```', '').replace('json', '').strip()
        return {"status": "success", "bio": bio_text}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# Hàm thực hiện suggest skills with ai
def suggest_skills_with_ai(profile):
    try:
        ext_info = getattr(profile, 'ext_info', None)
        title = ext_info.professional_title if (ext_info and ext_info.professional_title) else ""
        bio = profile.bio if profile.bio else ""

        if not title and not bio:
            return {"status": "success", "skills": ["Javascript", "Figma", "Marketing"]} # fallback mặc định nếu hồ sơ trắng

        prompt = f"""
        Dựa vào Vị trí: "{title}" và Giới thiệu: "{bio}".
        Hãy đưa ra 5 Kỹ năng phù hợp chuyên môn nhất (ngôn ngữ tiếng Anh hoặc tiếng Việt thông dụng như Python, UI Design, Marketing).
        Trình bày theo format JSON Array duy nhất. VD: ["Skill 1", "Skill 2"]
        Không kèm Markdown.
        """
        
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            )
        )
        
        skills = json.loads(response.text)
        if not isinstance(skills, list):
            skills = []
            
        return {"status": "success", "skills": skills[:5]}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# Hàm thực hiện analyze cv strengths weaknesses
def analyze_cv_strengths_weaknesses(freelancer_profile_id, cv_absolute_path):
    """
    Hàm đọc CV và phân tích điểm mạnh, điểm yếu, và lời khuyên sự nghiệp.
    Sử dụng Gemini 2.5 Flash để xử lý tài liệu.
    """
    system_instruction = """
    Bạn là chuyên gia tư vấn sự nghiệp (Career Coach) cao cấp và chuyên gia HR. 
    Hãy đọc kỹ nội dung trong file CV/Hồ sơ đính kèm và thực hiện phân tích chuyên sâu.
    
    Yêu cầu cấu trúc phản hồi:
    1. 🌟 **Tóm tắt chuyên môn**: (2-3 câu tổng quan nhất về ứng viên).
    2. 💪 **Điểm mạnh nổi bật**: (Liệt kê 3-4 điểm mạnh về kỹ năng cứng, mềm hoặc kinh nghiệm dự án).
    3. 🎯 **Điểm cần cải thiện**: (Những kỹ năng còn thiếu hoặc cách trình bày CV chưa tối ưu).
    4. 🚀 **Lộ trình phát triển (Action Plan)**: (Gợi ý các công nghệ nên học thêm hoặc các chứng chỉ nên lấy).
    
    Lưu ý quan trọng:
    - Trình bày bằng tiếng Việt.
    - Ngôn ngữ chuyên nghiệp, mang tính xây dựng và khích lệ.
    - Sử dụng định dạng Markdown (Emoji, Bullet points, Bold) để nội dung dễ đọc và đẹp mắt.
    - Tuyệt đối không trả về JSON, hãy trả về văn bản Markdown thuần.
    """
    
    cv_file_uploaded = None
    try:
        # 1. Tải file lên Gemini
        cv_file_uploaded = client.files.upload(file=cv_absolute_path)
        
        # 2. Gọi AI phân tích
        response = client.models.generate_content(
            model="gemini-flash-latest", 
            contents=[cv_file_uploaded, system_instruction]
        )
        
        analysis_text = response.text
        return {"status": "success", "analysis": analysis_text}

    except Exception as e:
        return {"status": "error", "message": f"Lỗi AI: {str(e)}"}
    finally:
        # 3. Dọn dẹp file
        if cv_file_uploaded:
            try:
                client.files.delete(name=cv_file_uploaded.name)
            except Exception:
                pass