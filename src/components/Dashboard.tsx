import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { Users, BookOpen, Star, AlertCircle, TrendingUp } from 'lucide-react';
import { AppData, Student } from '../types';
import { GRADE_TYPE_LABELS } from '../constants';
import { cn } from '../lib/utils';

export default function Dashboard({ data }: { data: AppData }) {
  // Statistics
  const totalStudents = data.students.length;
  const totalGrades = data.grades.length;
  const avgScore = totalGrades > 0 
    ? (data.grades.reduce((acc, curr) => acc + curr.value, 0) / totalGrades).toFixed(1) 
    : '0';

  // Average score by student
  const studentGrowth = data.students.map(s => {
    const studentGrades = data.grades.filter(g => g.studentId === s.id);
    const avg = studentGrades.length > 0
      ? studentGrades.reduce((a, b) => a + b.value, 0) / studentGrades.length
      : 0;
    return { name: s.name, score: parseFloat(avg.toFixed(1)) };
  }).sort((a, b) => b.score - a.score).slice(0, 5);

  // Grade types distribution
  const typeDistribution = Object.keys(GRADE_TYPE_LABELS).map(key => ({
    name: GRADE_TYPE_LABELS[key],
    count: data.grades.filter(g => g.type === key).length
  })).filter(d => d.count > 0);

  const COLORS = ['#4A90E2', '#FF9500', '#10b981', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-8">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Tổng số học sinh" value={totalStudents} icon={Users} color="blue" />
        <StatCard title="Số đầu điểm ghi nhận" value={totalGrades} icon={BookOpen} color="orange" />
        <StatCard title="Điểm trung bình" value={avgScore} icon={Star} color="emerald" />
        <StatCard title="Xếp hạng tích cực" value="+12" icon={TrendingUp} color="violet" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Main Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Top học sinh tiêu biểu
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentGrowth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 10]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="score" fill="#4A90E2" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Second Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <BarChart className="w-5 h-5 text-orange-500" />
            Cơ cấu đầu điểm
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="count"
                >
                  {typeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {typeDistribution.map((t, idx) => (
              <div key={t.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="text-xs text-slate-500">{t.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    orange: 'bg-orange-50 text-orange-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600',
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-500 mb-1">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
      <div className={cn("p-4 rounded-2xl", colors[color as keyof typeof colors])}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
}
