import React from 'react';
import { Save, Bell, Shield, Palette, Database, Trash2 } from 'lucide-react';
import { AppData } from '../types';

export default function SettingsView({ data, onUpdate }: { data: AppData; onUpdate: (data: AppData) => void }) {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 bg-slate-50/50 border-bottom border-slate-100">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Palette className="w-5 h-5 text-blue-600" />
            Cài đặt chung
          </h3>
        </div>
        <div className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">Giao diện tối (Dark Mode)</p>
              <p className="text-xs text-slate-500">Tối ưu trải nghiệm sử dụng ban đêm</p>
            </div>
            <button className="w-12 h-6 bg-slate-200 rounded-full relative transition-colors">
              <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all" />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-slate-50 pt-6">
            <div>
              <p className="font-semibold">Âm thanh thông báo</p>
              <p className="text-xs text-slate-500">Phát âm thanh khi ghi điểm hoặc nhận cảnh báo</p>
            </div>
            <button className="w-12 h-6 bg-emerald-500 rounded-full relative transition-colors">
              <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full transition-all" />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-slate-50 pt-6">
            <div>
              <p className="font-semibold">Tự động sao lưu</p>
              <p className="text-xs text-slate-500">Lưu dữ liệu vào LocalStorage sau mỗi thay đổi</p>
            </div>
            <button className="w-12 h-6 bg-emerald-500 rounded-full relative transition-colors">
              <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full transition-all" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden border-red-100">
        <div className="p-6 bg-red-50/30 border-bottom border-red-50">
          <h3 className="font-bold text-lg flex items-center gap-2 text-red-600">
            <Database className="w-5 h-5" />
            Dữ liệu & Bảo mật
          </h3>
        </div>
        <div className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">Xóa toàn bộ dữ liệu</p>
              <p className="text-xs text-slate-500">Hành động này không thể hoàn tác</p>
            </div>
            <button 
              onClick={() => {
                if (confirm('Bạn có chắc chắn muốn xóa toàn bộ dữ liệu?')) {
                  localStorage.removeItem('edugrade_data');
                  window.location.reload();
                }
              }}
              className="px-6 py-2 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-600 hover:text-white transition-all"
            >
              Reset Ứng dụng
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 flex gap-4">
         <Shield className="w-6 h-6 text-blue-600 shrink-0" />
         <div>
            <p className="text-sm font-semibold text-blue-800">Quyền riêng tư</p>
            <p className="text-xs text-blue-600 leading-relaxed">
              Dữ liệu của bạn được lưu trữ cục bộ trên trình duyệt. EduGrade không thu thập dữ liệu học sinh của bạn. 
              Các yêu cầu AI được gửi an toàn thông qua Google Gemini API.
            </p>
         </div>
      </div>
    </div>
  );
}
