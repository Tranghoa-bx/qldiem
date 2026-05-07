import { AppData, Subject, Class } from './types';

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'math', name: 'Toán học', icon: 'Calculator', color: '#4A90E2' },
  { id: 'literature', name: 'Ngữ văn', icon: 'BookOpen', color: '#FF9500' },
  { id: 'english', name: 'Tiếng Anh', icon: 'Languages', color: '#10b981' },
  { id: 'physics', name: 'Vật lý', icon: 'Zap', color: '#8b5cf6' },
  { id: 'chemistry', name: 'Hóa học', icon: 'FlaskConical', color: '#ec4899' },
  { id: 'biology', name: 'Sinh học', icon: 'Dna', color: '#14b8a6' },
];

export const DEFAULT_CLASSES: Class[] = [
  { id: '9a1', name: 'Lớp 9A1' },
  { id: '9a2', name: 'Lớp 9A2' },
  { id: '8b1', name: 'Lớp 8B1' },
];

export const DEMO_DATA: AppData = {
  classes: DEFAULT_CLASSES,
  subjects: DEFAULT_SUBJECTS,
  students: [
    { id: 's1', name: 'Nguyễn Văn An', classId: '9a1' },
    { id: 's2', name: 'Trần Thị Bình', classId: '9a1' },
    { id: 's3', name: 'Lê Hoàng Cường', classId: '9a1' },
    { id: 's4', name: 'Phạm Minh Đức', classId: '9a2' },
    { id: 's5', name: 'Vũ Hải Yến', classId: '9a2' },
  ],
  grades: [
    { id: 'g1', studentId: 's1', subjectId: 'math', type: 'ORAL', value: 9, date: '2024-05-01' },
    { id: 'g2', studentId: 's1', subjectId: 'math', type: '15MIN', value: 8, date: '2024-05-10' },
    { id: 'g3', studentId: 's2', subjectId: 'math', type: 'ORAL', value: 7, date: '2024-05-02' },
    { id: 'g4', studentId: 's3', subjectId: 'math', type: 'PLUS_MINUS', value: 1, date: '2024-05-05', note: 'Hăng hái phát biểu' },
  ],
  behaviorPoints: [],
  conversions: [],
  analyses: [],
  settings: {
    theme: 'light',
    soundEnabled: true,
    autoSave: true,
    defaultModel: 'gemini-3-flash-preview',
  },
};

export const PLUS_BEHAVIORS = [
  { label: 'Phát biểu đúng', value: 0.25 },
  { label: 'Làm bài tốt', value: 0.25 },
  { label: 'Hỗ trợ nhóm', value: 0.25 },
  { label: 'Sáng tạo', value: 0.5 },
  { label: 'Tiến bộ rõ rệt', value: 0.5 },
  { label: 'Hoàn thành xuất sắc', value: 0.5 },
];

export const MINUS_BEHAVIORS = [
  { label: 'Quên đồ dùng', value: -0.25 },
  { label: 'Mất tập trung', value: -0.25 },
  { label: 'Không làm bài tập', value: -0.5 },
  { label: 'Không học bài', value: -0.5 },
  { label: 'Không tham gia nhóm', value: -0.5 },
  { label: 'Vi phạm nghiêm trọng', value: -1.0 },
];

export const GRADE_TYPE_LABELS: Record<string, string> = {
  ORAL: 'Điểm miệng',
  '15MIN': 'Điểm 15 phút',
  ONE_PERIOD: 'Điểm 1 tiết',
  GROUP_WORK: 'Bài tập nhóm',
  PLUS_MINUS: 'Cộng/Trừ',
};
