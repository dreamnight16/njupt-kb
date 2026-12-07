export interface User {
  id: string;
  email: string;
  display_name: string;
  student_id?: string | null;
  avatar_url?: string | null;
  points: number;
  role: string;
  is_verified: boolean;
  created_at: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface Resource {
  id: string;
  course_id: string;
  uploader_id: string;
  title: string;
  description?: string | null;
  resource_type: string;
  file_path?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  file_type?: string | null;
  page_count?: number | null;
  view_count: number;
  download_count: number;
  favorite_count: number;
  avg_rating: number;
  rating_count: number;
  year?: number | null;
  semester_season?: string | null;
  is_verified: boolean;
  status: string;
  created_at: string;
  updated_at: string;
  uploader_name?: string | null;
  course_name?: string | null;
  college_name?: string | null;
  tags?: { name: string; color?: string | null }[];
}

export interface BaoyanPolicy {
  id: string;
  college_id: string;
  year: number;
  gpa_min?: number | null;
  gpa_rank_requirement?: string | null;
  comprehensive_formula?: string | null;
  total_quota?: number | null;
  regular_quota?: number | null;
  special_quota?: number | null;
  competition_bonus?: Record<string, unknown> | null;
  research_bonus?: Record<string, unknown> | null;
  timeline?: Record<string, unknown> | null;
  source_url?: string | null;
  source_type?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface BaoyanExperience {
  id: string;
  author_id: string;
  college_id: string;
  major_id: string;
  original_major?: string | null;
  gpa?: number | null;
  gpa_rank?: string | null;
  target_university: string;
  target_college?: string | null;
  target_major?: string | null;
  offer_result?: string | null;
  timeline?: Record<string, unknown> | null;
  summer_camp_experience?: string | null;
  pre_interview_experience?: string | null;
  interview_questions?: Record<string, unknown> | null;
  advice?: string | null;
  year: number;
  tags?: unknown;
  view_count: number;
  helpful_count: number;
  status: string;
  created_at: string;
}

export interface Competition {
  id: string;
  name: string;
  category?: string | null;
  difficulty?: number | null;
  organizer?: string | null;
  official_url?: string | null;
  description?: string | null;
  registration_period?: string | null;
  competition_period?: string | null;
  suitable_majors?: unknown;
  suitable_grades?: unknown;
  team_size?: string | null;
  njupt_contact?: string | null;
  njupt_winners_count?: number | null;
  created_at: string;
}

export interface Course {
  id: string;
  major_id: string;
  name: string;
  course_code?: string | null;
  semester?: string | null;
  type?: string | null;
  credits?: number | null;
  description?: string | null;
  teacher?: string | null;
  created_at: string;
}

export interface SearchResult {
  type: "resource" | "baoyan_experience";
  id: string;
  title: string;
  description?: string | null;
  resource_type?: string;
  course_name?: string | null;
  target_university?: string;
  year?: number;
  created_at: string;
}

export interface PointsLog {
  id: string;
  user_id: string;
  amount: number;
  action: string;
  resource_id?: string | null;
  description?: string | null;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  points: number;
  avatar_url?: string | null;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  model?: string;
  sources?: AIChatSource[];
}

export interface AIChatSource {
  kind: "resource" | "experience";
  id: string;
  title: string;
  subtitle?: string | null;
}

export interface AIChatResponse {
  response: string;
  model_used: string;
  tokens_used: number;
  sources?: AIChatSource[];
}

export interface TransferPolicy {
  id: string;
  year: number;
  college_id: string;
  major_id?: string | null;
  quota?: number | null;
  requirements?: Record<string, unknown> | null;
  exam_subjects?: Record<string, unknown> | null;
  interview_required: boolean;
  application_start?: string | null;
  application_end?: string | null;
  source_url?: string | null;
  created_at: string;
}

export interface TransferCase {
  id: string;
  author_id: string;
  year: number;
  from_major?: string | null;
  from_college?: string | null;
  to_major?: string | null;
  to_college?: string | null;
  gpa?: number | null;
  exam_scores?: Record<string, unknown> | null;
  experience_text?: string | null;
  result: boolean;
  created_at: string;
}

export interface KaoyanSchool {
  id: string;
  name: string;
  is_njupt: boolean;
  website_url?: string | null;
  created_at: string;
}

export interface KaoyanMajor {
  id: string;
  school_id: string;
  name: string;
  college?: string | null;
  exam_subjects?: Record<string, unknown> | null;
  reference_books?: Record<string, unknown> | null;
  created_at: string;
}

export interface KaoyanScoreLine {
  id: string;
  kaoyan_major_id: string;
  year: number;
  total_score_line?: number | null;
  political_line?: number | null;
  english_line?: number | null;
  business1_line?: number | null;
  business2_line?: number | null;
  applicants?: number | null;
  admitted?: number | null;
  lowest_score?: number | null;
  highest_score?: number | null;
  avg_score?: number | null;
  source_url?: string | null;
  created_at: string;
}

export interface CommentItem {
  id: string;
  content?: string | null;
  rating?: number | null;
  parent_id?: string | null;
  created_at: string;
  user_display_name?: string | null;
  user_avatar_url?: string | null;
}

declare global {
  interface Window {
    DNDL?: {
      toast?: (message: string) => void;
      init?: () => void;
    };
  }
}
