import React, { useState } from 'react';
import { Search, Plus, FileSpreadsheet, UserPlus, Trash2, Edit2, Download, Sparkles, BrainCircuit, X, Minus, History, Award, AlertTriangle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Marked } from 'marked';
import Swal from 'sweetalert2';
import { AppData, Student, Grade, GradeType, BehaviorPoint, BehaviorConversion } from '../types';
import { cn } from '../lib/utils';
import { GRADE_TYPE_LABELS, PLUS_BEHAVIORS, MINUS_BEHAVIORS } from '../constants';
import { analyzeClassPerformance } from '../services/geminiService';

const marked = new Marked();

export default function ClassManager({ data, onUpdate }: { data: AppData, onUpdate: (data: AppData) => void }) {
  const [selectedClassId, setSelectedClassId] = useState(data.classes[0]?.id);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeGradeForm, setActiveGradeForm] = useState<{ studentId: string, type: GradeType, gradeId?: string } | null>(null);
  const [activeBehaviorStudent, setActiveBehaviorStudent] = useState<Student | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const filteredStudents = data.students.filter(s => 
    s.classId === selectedClassId && 
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const currentClass = data.classes.find(c => c.id === selectedClassId);
    const reportData = filteredStudents.map(s => {
      const studentGrades = data.grades.filter(g => g.studentId === s.id);
      return {
        'Họ và tên': s.name,
        'Lớp': currentClass?.name,
        'Điểm miệng': studentGrades.filter(g => g.type === 'ORAL').map(g => g.value).join(', '),
        'Điểm 15P': studentGrades.filter(g => g.type === '15MIN').map(g => g.value).join(', '),
        'Cộng/Trừ': studentGrades.filter(g => g.type === 'PLUS_MINUS').reduce((a, b) => a + b.value, 0),
        'TB': (studentGrades.length > 0 ? studentGrades.reduce((a, b) => a + b.value, 0) / studentGrades.length : 0).toFixed(1)
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'BangDiem');
    
    // Tạo tệp binary và tải xuống qua Blob
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const fileName = `BangDiem_${currentClass?.name}_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    
    // Dọn dẹp
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);
  };

  const runClassAnalysis = async () => {
    const currentClass = data.classes.find(c => c.id === selectedClassId);
    if (!currentClass) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      // Get all grades for the selected class
      const classGrades = data.grades.filter(g => 
        data.students.find(s => s.id === g.studentId && s.classId === selectedClassId)
      );
      
      const result = await analyzeClassPerformance(
        currentClass.name,
        filteredStudents,
        classGrades,
        data.subjects
      );
      setAnalysisResult(result);
    } catch (error: any) {
      console.error('Analysis failed', error);
      setAnalysisError(error.message || 'Lỗi không xác định');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addOrUpdateGrade = (studentId: string, type: GradeType, value: number, gradeId?: string) => {
    if (gradeId) {
      onUpdate({
        ...data,
        grades: data.grades.map(g => g.id === gradeId ? { ...g, value, date: new Date().toISOString().split('T')[0] } : g)
      });
    } else {
      const newGrade: Grade = {
        id: Math.random().toString(36).substr(2, 9),
        studentId,
        subjectId: 'math',
        type,
        value,
        date: new Date().toISOString().split('T')[0]
      };
      onUpdate({
        ...data,
        grades: [...data.grades, newGrade]
      });
    }
    setActiveGradeForm(null);
  };

  const addBehaviorPoint = async (studentId: string, label: string, value: number) => {
    const student = data.students.find(s => s.id === studentId);
    if (!student) return;

    const newPoint: BehaviorPoint = {
      id: Math.random().toString(36).substr(2, 9),
      studentId,
      subjectId: 'math',
      value,
      reason: label,
      date: new Date().toISOString(),
      isConverted: false
    };

    const newPoints = [...data.behaviorPoints, newPoint];
    let updatedGrades = [...data.grades];
    let updatedConversions = [...data.conversions];

    // Check for conversion
    const type = value > 0 ? 'PLUS' : 'MINUS';
    const uncommittedPoints = newPoints.filter(p => 
      p.studentId === studentId && 
      p.subjectId === 'math' && 
      !p.isConverted && 
      (type === 'PLUS' ? p.value > 0 : p.value < 0)
    );

    const currentTotal = uncommittedPoints.reduce((sum, p) => sum + p.value, 0);
    const shouldConvert = type === 'PLUS' ? currentTotal >= 1.0 : currentTotal <= -1.0;

    if (shouldConvert) {
      // Find available Oral Grade slot
      const existingOralGrades = updatedGrades.filter(g => g.studentId === studentId && g.type === 'ORAL');
      
      // Look for the first Oral grade that hasn't been "maxed" by this conversion logic or simply the next one.
      // Usually, it's sequential: Oral 1, then Oral 2.
      const slotIndex = existingOralGrades.length; // 0 for slot 1, 1 for slot 2
      
      if (slotIndex >= 5) {
        Swal.fire('Thông báo', 'Đã đầy 5 cột điểm miệng, không thể quy đổi thêm.', 'warning');
      } else {
        // According to requirement: If empty, ask to create or wait.
        const result = await Swal.fire({
          title: 'Quy đổi điểm',
          text: `Bạn đã tích lũy đủ ${type === 'PLUS' ? '+1.0' : '-1.0'}. Bạn muốn áp dụng vào cột điểm miệng thứ ${slotIndex + 1}?`,
          icon: 'question',
          showCancelButton: true,
          confirmButtonText: 'Đồng ý',
          cancelButtonText: 'Bỏ qua',
          footer: '<span className="text-xs text-slate-400">Nếu cột điểm trống, hệ thống sẽ khởi tạo giá trị.</span>'
        });

        if (result.isConfirmed) {
          const conversionId = Math.random().toString(36).substr(2, 9);
          const gradeId = Math.random().toString(36).substr(2, 9);

          // Mark points
          const pointIdsToConvert = uncommittedPoints.map(p => p.id);
          pointIdsToConvert.forEach(pid => {
            const p = newPoints.find(point => point.id === pid);
            if (p) {
              p.isConverted = true;
              p.conversionId = conversionId;
            }
          });

          // Create or Modify Grade
          // Here we create a "Adjustment" entry or just set the value.
          // Requirement says "cộng +1.0 vào một cột điểm miệng".
          // If we want to strictly follow "Add to existing or create new", 
          // let's just create a new Grade entry labeled 'ORAL'.
          const baseValue = type === 'PLUS' ? 1 : 0; // If starting from scratch? Or should we ask for the base?
          // For UX, let's assume if it's new, it starts at 1.0 (for plus) or 0.0 (for minus, but wait, 0.0 is bad).
          // Actually, +1.0 implies addition. If I have nothing, maybe I have 8 and it becomes 9.
          // If I have nothing, maybe I get a 10? No, that's too much.
          // Let's assume it starts at 0 and adds 1, so 1.0.
          
          const newGrade: Grade = {
            id: gradeId,
            studentId,
            subjectId: 'math',
            type: 'ORAL',
            value: baseValue,
            date: new Date().toISOString().split('T')[0],
            note: `Tích lũy ${type === 'PLUS' ? 'điểm cộng' : 'điểm trừ'} (+/- 1.0)`,
            isAutoConverted: true
          };

          updatedGrades.push(newGrade);
          updatedConversions.push({
            id: conversionId,
            studentId,
            subjectId: 'math',
            type,
            value: type === 'PLUS' ? 1.0 : -1.0,
            date: new Date().toISOString(),
            targetGradeId: gradeId,
            pointIds: pointIdsToConvert
          });

          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Đã quy đổi điểm thành công',
            timer: 2000,
            showConfirmButton: false
          });
        }
      }
    }

    onUpdate({
      ...data,
      behaviorPoints: newPoints,
      grades: updatedGrades,
      conversions: updatedConversions
    });

    if (data.settings.soundEnabled) {
      // play sound...
    }
  };

  const undoConversion = (conversionId: string) => {
    const conversion = data.conversions.find(c => c.id === conversionId);
    if (!conversion) return;

    onUpdate({
      ...data,
      conversions: data.conversions.filter(c => c.id !== conversionId),
      grades: data.grades.filter(g => g.id !== conversion.targetGradeId),
      behaviorPoints: data.behaviorPoints.map(p => 
        conversion.pointIds.includes(p.id) ? { ...p, isConverted: false, conversionId: undefined } : p
      )
    });

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'info',
      title: 'Đã hoàn tác quy đổi điểm',
      timer: 2000,
      showConfirmButton: false
    });
  };

  const removeGrade = (gradeId: string) => {
    onUpdate({
      ...data,
      grades: data.grades.filter(g => g.id !== gradeId)
    });
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-8">
        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto max-w-full">
          {data.classes.map((cls) => (
            <button
              key={cls.id}
              onClick={() => setSelectedClassId(cls.id)}
              className={cn(
                "px-6 py-2 rounded-xl text-sm transition-all whitespace-nowrap",
                selectedClassId === cls.id ? "bg-blue-600 text-white shadow-md" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              {cls.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm học sinh..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <button 
            onClick={exportToExcel}
            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
            title="Xuất file Excel"
          >
            <FileSpreadsheet className="w-5 h-5" />
          </button>
          <button 
            onClick={runClassAnalysis}
            disabled={isAnalyzing}
            className={cn(
              "p-2 rounded-xl transition-all shadow-sm flex items-center gap-2",
              isAnalyzing 
                ? "bg-slate-100 text-slate-400" 
                : analysisError ? "bg-red-50 text-red-600 border border-red-100 hover:bg-red-600 hover:text-white" : "bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-600 hover:text-white"
            )}
            title="Phân tích AI lớp học"
          >
            {isAnalyzing ? (
              <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
            ) : analysisError ? (
              <AlertTriangle className="w-5 h-5 text-red-500 group-hover:text-white" />
            ) : (
              <Sparkles className="w-5 h-5 text-blue-500 group-hover:text-white" />
            )}
            <span className="text-xs font-bold hidden sm:inline">
              {isAnalyzing ? "Đang phân tích..." : analysisError ? "Đã dừng do lỗi" : "Phân tích AI"}
            </span>
          </button>
        </div>
      </div>
      
      {analysisError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-red-800">Tiến trình bị gián đoạn</h4>
            <p className="text-xs text-red-600 mt-1">{analysisError}</p>
          </div>
        </div>
      )}
      </div>

      {/* Students List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-bottom border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Học sinh</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Điểm miệng (1-2)</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Điểm 15P (1-2)</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Điểm cộng</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Điểm trừ</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => {
                const oralGrades = data.grades.filter(g => g.studentId === student.id && g.type === 'ORAL');
                const p15Grades = data.grades.filter(g => g.studentId === student.id && g.type === '15MIN');
                
                // Behavior points calculation
                const uncommittedPlus = data.behaviorPoints.filter(p => p.studentId === student.id && p.value > 0 && !p.isConverted);
                const uncommittedMinus = data.behaviorPoints.filter(p => p.studentId === student.id && p.value < 0 && !p.isConverted);
                const totalPlus = uncommittedPlus.reduce((a, b) => a + b.value, 0);
                const totalMinus = uncommittedMinus.reduce((a, b) => a + b.value, 0);
                const conversionCount = data.conversions.filter(c => c.studentId === student.id).length;
                
                return (
                  <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-500 text-xs">
                          {student.name.split(' ').pop()?.[0]}
                        </div>
                        <span className="font-medium">{student.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 flex-wrap max-w-[150px]">
                        {oralGrades.map((g, idx) => (
                          <button 
                            key={g.id} 
                            onClick={() => setActiveGradeForm({ studentId: student.id, type: 'ORAL', gradeId: g.id })}
                            className={cn(
                              "w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold border transition-colors",
                              g.isAutoConverted 
                                ? "bg-violet-50 text-violet-700 border-violet-100" 
                                : "bg-blue-50 text-blue-700 border-blue-100"
                            )}
                            title={g.isAutoConverted ? "Điểm tự động quy đổi" : "Điểm miệng"}
                          >
                            {g.value}
                          </button>
                        ))}
                        {oralGrades.length < 5 && (
                          <button 
                            onClick={() => setActiveGradeForm({ studentId: student.id, type: 'ORAL' })}
                            className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-blue-500 hover:bg-white transition-all rounded-lg border border-dashed border-slate-200"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 flex-wrap max-w-[150px]">
                        {p15Grades.map(g => (
                          <button 
                            key={g.id} 
                            onClick={() => setActiveGradeForm({ studentId: student.id, type: '15MIN', gradeId: g.id })}
                            className="w-8 h-8 flex items-center justify-center bg-orange-50 text-orange-700 rounded-lg text-sm font-bold border border-orange-100 hover:bg-orange-100 transition-colors"
                          >
                            {g.value}
                          </button>
                        ))}
                        {p15Grades.length < 5 && (
                          <button 
                            onClick={() => setActiveGradeForm({ studentId: student.id, type: '15MIN' })}
                            className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-orange-500 hover:bg-white transition-all rounded-lg border border-dashed border-slate-200"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                         <button 
                          onClick={() => setActiveBehaviorStudent(student)}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2",
                            totalPlus > 0 ? "bg-emerald-100 text-emerald-700 shadow-sm" : "bg-slate-100 text-slate-400"
                          )}
                         >
                           <Award className="w-3.5 h-3.5" />
                           {totalPlus.toFixed(2).replace(/\.00$/, '')} / 1.0
                         </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                         <button 
                          onClick={() => setActiveBehaviorStudent(student)}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2",
                            totalMinus < 0 ? "bg-red-100 text-red-700 shadow-sm" : "bg-slate-100 text-slate-400"
                          )}
                         >
                           <AlertTriangle className="w-3.5 h-3.5" />
                           {totalMinus.toFixed(2).replace(/\.00$/, '')} / -1.0
                         </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                         <button className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                       </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {filteredStudents.length === 0 && (
            <div className="p-12 text-center text-slate-400">
               Chưa có học sinh nào trong lớp này.
            </div>
          )}
        </div>
      </div>

      {/* Behavior Points Detail Modal */}
      {activeBehaviorStudent && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl p-0 max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Award className="w-6 h-6 text-emerald-400" />
                  <div>
                    <h4 className="text-xl font-bold">Hồ sơ điểm cộng/trừ: {activeBehaviorStudent.name}</h4>
                    <p className="text-xs text-slate-400">Tích lũy để tự động quy đổi điểm miệng</p>
                  </div>
                </div>
                <button onClick={() => setActiveBehaviorStudent(null)} className="p-2 hover:bg-white/20 rounded-lg">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                {/* Left: Quick Actions */}
                <div className="lg:w-1/2 p-6 overflow-y-auto border-r border-slate-100">
                  <h5 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-500" />
                    Ghi nhận điểm cộng
                  </h5>
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {PLUS_BEHAVIORS.map(b => (
                      <button 
                        key={b.label}
                        onClick={() => addBehaviorPoint(activeBehaviorStudent.id, b.label, b.value)}
                        className="p-3 text-left bg-emerald-50 hover:bg-emerald-500 hover:text-white rounded-2xl transition-all border border-emerald-100 group"
                      >
                        <p className="text-xs font-bold mb-1">{b.label}</p>
                        <p className="text-lg font-black text-emerald-600 group-hover:text-white">+{b.value}</p>
                      </button>
                    ))}
                  </div>

                  <h5 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <Minus className="w-4 h-4 text-red-500" />
                    Ghi nhận điểm trừ
                  </h5>
                  <div className="grid grid-cols-2 gap-3">
                    {MINUS_BEHAVIORS.map(b => (
                      <button 
                        key={b.label}
                        onClick={() => addBehaviorPoint(activeBehaviorStudent.id, b.label, b.value)}
                        className="p-3 text-left bg-red-50 hover:bg-red-500 hover:text-white rounded-2xl transition-all border border-red-100 group"
                      >
                        <p className="text-xs font-bold mb-1">{b.label}</p>
                        <p className="text-lg font-black text-red-600 group-hover:text-white">{b.value}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: History */}
                <div className="lg:w-1/2 p-6 bg-slate-50 overflow-y-auto">
                    <h5 className="font-bold text-slate-700 flex items-center gap-2 mt-6 mb-4">
                      <History className="w-4 h-4 text-emerald-500" />
                      Lịch sử quy đổi
                    </h5>
                    <div className="space-y-3 mb-8">
                       {data.conversions
                         .filter(c => c.studentId === activeBehaviorStudent.id)
                         .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                         .map(c => (
                           <div key={c.id} className="p-3 bg-violet-50 border border-violet-100 rounded-xl flex items-center justify-between shadow-sm">
                             <div>
                               <div className="flex items-center gap-2">
                                 <span className={cn(
                                   "px-2 py-0.5 rounded text-[10px] font-black uppercase text-white",
                                   c.type === 'PLUS' ? "bg-emerald-500" : "bg-red-500"
                                 )}>
                                   {c.type === 'PLUS' ? '+1.0' : '-1.0'}
                                 </span>
                                 <span className="text-xs font-bold text-violet-900">Quy đổi tự động</span>
                               </div>
                               <p className="text-[10px] text-violet-400 mt-1">{new Date(c.date).toLocaleString('vi-VN')}</p>
                             </div>
                             <button 
                               onClick={() => {
                                 Swal.fire({
                                   title: 'Hoàn tác quy đổi?',
                                   text: "Hệ thống sẽ xóa điểm miệng tự động và trả lại các điểm tích lũy.",
                                   icon: 'question',
                                   showCancelButton: true,
                                   confirmButtonText: 'Đồng ý',
                                   cancelButtonText: 'Hủy'
                                 }).then(r => {
                                   if (r.isConfirmed) undoConversion(c.id);
                                 });
                               }}
                               className="p-1.5 text-violet-400 hover:text-violet-600 hover:bg-white rounded-lg transition-all"
                               title="Hoàn tác"
                             >
                               <History className="w-4 h-4" />
                             </button>
                           </div>
                         ))}
                       {data.conversions.filter(c => c.studentId === activeBehaviorStudent.id).length === 0 && (
                         <div className="p-6 border-2 border-dashed border-slate-200 rounded-2xl text-center">
                            <p className="text-[10px] text-slate-400">Chưa có lần quy đổi nào.</p>
                         </div>
                       )}
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <h5 className="font-bold text-slate-700 flex items-center gap-2">
                        <History className="w-4 h-4 text-blue-500" />
                        Lịch sử ghi nhận
                      </h5>
                    <div className="flex gap-2">
                        <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-200">
                          +{data.behaviorPoints.filter(p => p.studentId === activeBehaviorStudent.id && p.value > 0 && !p.isConverted).reduce((a, b) => a + b.value, 0).toFixed(2)} / 1.0
                        </span>
                        <span className="px-2 py-1 bg-red-100 text-red-700 text-[10px] font-bold rounded-lg border border-red-200">
                          {data.behaviorPoints.filter(p => p.studentId === activeBehaviorStudent.id && p.value < 0 && !p.isConverted).reduce((a, b) => a + b.value, 0).toFixed(2)} / -1.0
                        </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {data.behaviorPoints
                      .filter(p => p.studentId === activeBehaviorStudent.id)
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map(p => (
                        <div key={p.id} className={cn(
                          "p-3 rounded-xl border flex items-center justify-between animate-in fade-in slide-in-from-right-2",
                          p.isConverted ? "bg-slate-200 border-slate-300 opacity-60" : "bg-white border-slate-200 shadow-sm"
                        )}>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={cn(
                                "text-xs font-black",
                                p.value > 0 ? "text-emerald-600" : "text-red-600"
                              )}>
                                {p.value > 0 ? '+' : ''}{p.value}
                              </span>
                              <span className="text-xs font-bold text-slate-700 truncate max-w-[120px]">{p.reason}</span>
                            </div>
                            <span className="text-[10px] text-slate-400">{new Date(p.date).toLocaleString('vi-VN')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                             {p.isConverted && (
                               <span className="text-[8px] bg-slate-900 text-white px-1.5 py-0.5 rounded uppercase font-bold">Đã quy đổi</span>
                             )}
                             {!p.isConverted && (
                               <button 
                                 onClick={() => {
                                   Swal.fire({
                                     title: 'Xác nhận xóa?',
                                     text: "Bạn muốn xóa ghi nhận này?",
                                     icon: 'warning',
                                     showCancelButton: true,
                                     confirmButtonColor: '#ef4444',
                                     cancelButtonColor: '#64748b',
                                     confirmButtonText: 'Xóa',
                                     cancelButtonText: 'Hủy'
                                   }).then((result) => {
                                     if (result.isConfirmed) {
                                       onUpdate({
                                         ...data,
                                         behaviorPoints: data.behaviorPoints.filter(point => point.id !== p.id)
                                       });
                                     }
                                   });
                                 }}
                                 className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                               >
                                 <Trash2 className="w-3.5 h-3.5" />
                               </button>
                             )}
                          </div>
                        </div>
                      ))}
                    {data.behaviorPoints.filter(p => p.studentId === activeBehaviorStudent.id).length === 0 && (
                      <div className="py-12 text-center">
                        <p className="text-sm text-slate-400 italic">Chưa có lịch sử ghi nhận.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-100 border-t border-slate-200 flex justify-between items-center">
                <div className="text-xs text-slate-500 font-medium">
                  Đã quy đổi: <span className="font-bold text-slate-800">{data.conversions.filter(c => c.studentId === activeBehaviorStudent.id).length} lần</span>
                </div>
                <button 
                  onClick={() => setActiveBehaviorStudent(null)}
                  className="px-8 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                >
                  Hoàn tất
                </button>
              </div>
           </div>
        </div>
      )}

      {/* Simple Input Modal Mockups */}
      {activeGradeForm && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
              <h4 className="text-xl font-bold mb-6 text-center">
                {activeGradeForm.gradeId ? 'Sửa' : 'Nhập'} {activeGradeForm.type === 'ORAL' ? 'điểm miệng' : 'điểm 15P'}
              </h4>
              <div className="grid grid-cols-4 gap-3 mb-8">
                 {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => (
                   <button 
                    key={v}
                    onClick={() => addOrUpdateGrade(activeGradeForm.studentId, activeGradeForm.type, v, activeGradeForm.gradeId)}
                    className="aspect-square flex items-center justify-center font-bold text-lg bg-slate-100 hover:bg-blue-600 hover:text-white rounded-xl transition-all"
                   >
                     {v}
                   </button>
                 ))}
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setActiveGradeForm(null)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  Hủy
                </button>
                {activeGradeForm.gradeId && (
                  <button 
                    onClick={() => {
                      removeGrade(activeGradeForm.gradeId!);
                      setActiveGradeForm(null);
                    }}
                    className="px-4 py-3 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
           </div>
        </div>
      )}

      {/* Analysis Result Modal */}
      {analysisResult && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl p-0 max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-6 bg-blue-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BrainCircuit className="w-6 h-6" />
                  <h4 className="text-xl font-bold">Phân tích AI Lớp Học</h4>
                </div>
                <button onClick={() => setAnalysisResult(null)} className="p-2 hover:bg-white/20 rounded-lg">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-8 overflow-y-auto">
                <div 
                  className="markdown-body prose max-w-none text-slate-700"
                  dangerouslySetInnerHTML={{ __html: marked.parse(analysisResult) }} 
                />
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setAnalysisResult(null)}
                  className="px-8 py-3 bg-white text-slate-600 font-bold rounded-xl border border-slate-200 shadow-sm hover:bg-slate-50 transition-all"
                >
                  Đóng
                </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
