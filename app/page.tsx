// 这是一个完整的响应式设计示例
// 主要改进：
// 1. 添加了 sm:、md: 断点
// 2. 调整了移动端的字体、间距、尺寸
// 3. 优化了移动端的触摸目标大小
// 4. 改进了移动端的布局（垂直堆叠）

'use client';

import { useState, useEffect } from 'react';
import { supabase, runApi, applicationApi, Run, Application } from '@/lib/supabase';

type UserRole = 'admin' | 'user' | null;

// 口令配置
const PASSWORDS = {
  admin: '6666',  // 男神口令
  user: '8888',   // 女神口令
};

export default function Home() {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [activeTab, setActiveTab] = useState<'schedule' | 'requests'>('schedule');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // 从 Supabase 获取的数据
  const [runs, setRuns] = useState<Run[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsByRun, setApplicationsByRun] = useState<Record<string, Application[]>>({});
  const [loading, setLoading] = useState(true);

  // 检查 localStorage 中是否已登录
  useEffect(() => {
    const savedRole = localStorage.getItem('userRole');
    if (savedRole === 'admin' || savedRole === 'user') {
      setUserRole(savedRole);
    }
  }, []);

  // 保存登录状态到 localStorage
  const saveRole = (role: 'admin' | 'user') => {
    localStorage.setItem('userRole', role);
    setUserRole(role);
  };

  // 退出登录
  const handleLogout = () => {
    localStorage.removeItem('userRole');
    setUserRole(null);
    setPassword('');
    setLoginError('');
  };

  // 处理登录
  const handleLogin = (role: 'admin' | 'user') => {
    const correctPassword = role === 'admin' ? PASSWORDS.admin : PASSWORDS.user;

    if (password === correctPassword) {
      saveRole(role);
      setLoginError('');
      setPassword('');
    } else {
      setLoginError('口令错误，请重试');
    }
  };

  // 加载数据
  useEffect(() => {
    if (userRole) {
      loadData();

      // 设置实时订阅
      const runsSubscription = supabase
        .channel('runs_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'runs' }, () => {
          loadData();
        })
        .subscribe();

      return () => {
        runsSubscription.unsubscribe();
      };
    }
  }, [userRole]);

  const loadData = async () => {
    setLoading(true);
    const { data: runsData } = await runApi.getAllRuns();
    if (runsData) {
      setRuns(runsData);
    }
    setLoading(false);
  };

  // 加载申请数据
  const loadApplications = async () => {
    const allApplications: Application[] = [];
    const byRun: Record<string, Application[]> = {};

    for (const run of runs) {
      const { data } = await applicationApi.getApplicationsByRun(run.id);
      if (data) {
        byRun[run.id] = data;
        allApplications.push(...data);
      }
    }

    setApplicationsByRun(byRun);
    setApplications(allApplications);
  };

  useEffect(() => {
    if (runs.length > 0) {
      loadApplications();
    }
  }, [runs]);

  // 处理发布新计划
  const handlePublishRun = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const date = formData.get('date') as string;
    const time = formData.get('time') as string;

    if (!date || !time) {
      alert('请填写完整信息');
      return;
    }

    const { data, error } = await runApi.createRun({
      date,
      time,
      location: '操场', // 固定为操场
      status: '招募中',
      max_participants: 4,
    });

    if (error) {
      alert('发布失败：' + error.message);
    } else {
      alert('发布成功！');
      e.currentTarget.reset();
      loadData();
    }
  };

  // 处理申请
  const handleApply = async (runId: string) => {
    const name = prompt('请输入你的昵称：');
    if (!name) return;

    const reason = prompt('请输入申请理由（选填）：') || '';

    const { error } = await applicationApi.createApplication({
      run_id: runId,
      applicant_name: name,
      applicant_gender: '女', // 默认为女
      reason,
    });

    if (error) {
      alert('申请失败：' + error.message);
    } else {
      alert('申请成功！男神会看到你的申请');
      loadData();
    }
  };

  // 处理接受/拒绝申请
  const handleApplicationAction = async (applicationId: string, action: 'accept' | 'reject') => {
    if (action === 'accept') {
      const { error } = await applicationApi.updateApplication(applicationId, '已接受');
      if (error) {
        alert('操作失败：' + error.message);
      } else {
        alert('已接受申请');
        loadApplications();
      }
    } else {
      // 拒绝时必须输入理由
      const rejectionReason = prompt('请输入拒绝理由：');

      if (!rejectionReason || rejectionReason.trim() === '') {
        alert('请输入拒绝理由');
        return;
      }

      const { error } = await applicationApi.updateApplication(
        applicationId,
        '已拒绝',
        rejectionReason.trim()
      );

      if (error) {
        alert('操作失败：' + error.message);
      } else {
        alert('已拒绝申请');
        loadApplications();
      }
    }
  };

  // ========== 登录页面 ==========
  if (userRole === null) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-fuchsia-600 via-purple-600 to-cyan-500 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
        {/* 动态背景装饰 */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-20 -right-20 sm:-top-40 sm:-right-40 w-48 h-48 sm:w-80 sm:h-80 bg-yellow-400/30 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-20 -left-20 sm:-bottom-40 sm:-left-40 w-48 h-48 sm:w-80 sm:h-80 bg-pink-500/30 rounded-full blur-3xl animate-pulse delay-700"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-96 sm:h-96 bg-cyan-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <div className="max-w-md w-full relative z-10">
          {/* Logo 和标题 */}
          <div className="text-center mb-8 sm:mb-10">
            <div className="w-20 h-20 sm:w-32 sm:h-32 mx-auto mb-6 sm:mb-8 relative">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 via-orange-500 to-pink-500 rounded-full blur-2xl animate-ping"></div>
              <div className="relative w-full h-full bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-4xl sm:text-6xl md:text-7xl shadow-2xl animate-bounce">
                💪
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-3 sm:mb-4 drop-shadow-2xl tracking-tight">
              男神约跑
            </h1>
            <p className="text-white/90 text-base sm:text-lg md:text-xl font-medium">活力满满，一起奔跑！</p>
          </div>

          {/* 登录表单 */}
          <div className="bg-white/20 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 md:p-8 border-2 border-white/30 shadow-2xl">
            {/* 密码输入 */}
            <div className="mb-5 sm:mb-6">
              <label className="block text-white text-sm mb-2 sm:mb-3 font-bold uppercase tracking-wide">
                🔑 输入口令
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setLoginError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (password === PASSWORDS.admin) {
                        handleLogin('admin');
                      } else if (password === PASSWORDS.user) {
                        handleLogin('user');
                      } else {
                        setLoginError('口令错误，请重试');
                      }
                    }
                  }}
                  className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white/90 border-2 border-white/40 rounded-2xl text-gray-900 text-lg sm:text-xl font-bold placeholder-gray-400 focus:ring-4 focus:ring-yellow-400/50 focus:border-transparent transition-all shadow-lg"
                  placeholder="●●●●"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-900 text-xl sm:text-2xl transition-all hover:scale-110"
                >
                  {showPassword ? '👁️' : '🔒'}
                </button>
              </div>
              {loginError && (
                <div className="mt-3 sm:mt-4 bg-red-500/90 text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-center">
                  ⚠️ {loginError}
                </div>
              )}
            </div>

            {/* 登录按钮 */}
            <div className="space-y-3 sm:space-y-4">
              <button
                onClick={() => handleLogin('admin')}
                className="w-full py-4 sm:py-5 bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-600 hover:from-blue-600 hover:via-indigo-700 hover:to-purple-700 text-white font-bold rounded-2xl hover:shadow-2xl hover:scale-105 transition-all text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-3 border-2 border-white/20 relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none"></span>
                <span className="text-2xl sm:text-3xl">👨‍💼</span>
                <span>男神登录</span>
              </button>

              <button
                onClick={() => handleLogin('user')}
                className="w-full py-4 sm:py-5 bg-gradient-to-r from-pink-500 via-rose-600 to-red-600 hover:from-pink-600 hover:via-rose-700 hover:to-red-700 text-white font-bold rounded-2xl hover:shadow-2xl hover:scale-105 transition-all text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-3 border-2 border-white/20 relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none"></span>
                <span className="text-2xl sm:text-3xl">👩</span>
                <span>女神登录</span>
              </button>
            </div>

            {/* 提示信息 */}
            <div className="mt-5 sm:mt-6 pt-5 sm:pt-6 border-t-2 border-white/20">
              <p className="text-center text-white/90 text-xs sm:text-sm font-medium leading-relaxed">
                ✨ 输入口令后点击对应按钮，或按回车键自动识别
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ========== Admin（男神）界面 ==========
  if (userRole === 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 relative overflow-hidden">
        {/* 动态背景装饰 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="hidden sm:block absolute top-20 right-20 w-64 h-64 bg-yellow-400/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="hidden sm:block absolute bottom-40 left-20 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl animate-pulse delay-500"></div>
          <div className="hidden sm:block absolute top-1/2 right-1/4 w-72 h-72 bg-pink-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <nav className="sticky top-0 z-50 bg-white/10 backdrop-blur-2xl border-b-2 border-white/20 shadow-xl">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="w-10 h-10 sm:w-14 sm:h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-xl animate-pulse">
                <span className="text-xl sm:text-3xl">💪</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="text-lg sm:text-2xl font-black text-white">男神约跑</span>
                <span className="hidden sm:inline px-3 py-1.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-full text-xs font-bold shadow-lg">
                  ⚡ ADMIN
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={handleLogout}
                className="hidden sm:block px-5 py-2.5 bg-white/20 hover:bg-white/30 text-white font-bold rounded-2xl transition-all hover:scale-105 shadow-lg"
              >
                🚪 退出
              </button>
              <button
                onClick={handleLogout}
                className="sm:hidden px-3 py-2 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl transition-all hover:scale-105 shadow-lg text-base"
              >
                退出
              </button>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-lg sm:text-xl font-bold shadow-xl border-2 border-white/30">
                👨
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative z-10">
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white mb-3 sm:mb-4 drop-shadow-2xl">
              🔥 嗨，男神！
            </h1>
            <p className="text-xl sm:text-2xl text-white/90 font-medium">
              {loading ? '⏳ 加载中...' : `💫 你有 ${runs.length} 个跑步计划`}
            </p>
          </div>

          <div className="flex justify-center mb-8 sm:mb-10 overflow-x-auto">
            <div className="inline-flex p-2 bg-white/20 backdrop-blur-2xl rounded-3xl shadow-2xl border-2 border-white/30">
              <button
                onClick={() => setActiveTab('schedule')}
                className={`px-4 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-bold rounded-2xl transition-all whitespace-nowrap ${
                  activeTab === 'schedule'
                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-xl scale-105'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                📅 我的跑步计划
              </button>
              <button
                onClick={() => setActiveTab('requests')}
                className={`px-4 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-bold rounded-2xl transition-all relative whitespace-nowrap ${
                  activeTab === 'requests'
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xl scale-105'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                💝 收到的申请
                {applications.length > 0 && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 sm:w-8 sm:h-8 bg-red-500 text-white text-xs sm:text-sm rounded-full flex items-center justify-center font-bold animate-ping">
                    {applications.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {activeTab === 'schedule' && (
            <div className="space-y-4 sm:space-y-6">
              <form onSubmit={handlePublishRun} className="bg-white/20 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 md:p-8 border-2 border-white/30 shadow-2xl">
                <h3 className="text-xl sm:text-2xl font-black text-white mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
                  ✨ 发布新的跑步计划
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
                  <div>
                    <label className="block text-white font-bold mb-2 text-xs sm:text-sm uppercase">📆 日期</label>
                    <input
                      name="date"
                      type="date"
                      className="w-full px-4 sm:px-5 py-3 bg-white/90 border-2 border-white/40 rounded-2xl text-gray-900 font-bold focus:ring-4 focus:ring-yellow-400/50 transition-all shadow-lg text-sm sm:text-base"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-white font-bold mb-2 text-xs sm:text-sm uppercase">⏰ 时间</label>
                    <input
                      name="time"
                      type="time"
                      className="w-full px-4 sm:px-5 py-3 bg-white/90 border-2 border-white/40 rounded-2xl text-gray-900 font-bold focus:ring-4 focus:ring-yellow-400/50 transition-all shadow-lg text-sm sm:text-base"
                      required
                    />
                  </div>
                </div>
                <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-white/10 rounded-2xl">
                  <div className="flex items-center gap-2 text-white/90 text-sm sm:text-base font-medium">
                    <span className="text-xl sm:text-2xl">📍</span>
                    <span className="font-bold">地点：操场</span>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 sm:py-4 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 hover:from-yellow-500 hover:via-orange-600 hover:to-red-600 text-white font-black text-lg sm:text-xl rounded-2xl hover:shadow-2xl hover:scale-105 transition-all border-2 border-white/20"
                >
                  🚀 发布计划
                </button>
              </form>

              <div className="space-y-3 sm:space-y-4">
                {runs.map((run) => (
                  <div
                    key={run.id}
                    className="bg-white/20 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 md:p-8 border-2 border-white/30 shadow-2xl hover:scale-[1.02] transition-transform hover:shadow-3xl"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4 sm:mb-5">
                      <div className="flex items-center gap-3 sm:gap-5">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl sm:rounded-3xl flex items-center justify-center text-2xl sm:text-4xl shadow-xl flex-shrink-0">
                          🏃
                        </div>
                        <div>
                          <div className="text-white font-black text-xl sm:text-2xl">{run.date}</div>
                          <div className="text-white/90 text-sm sm:text-base font-medium">{run.time}</div>
                        </div>
                      </div>
                      <div className={`px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-base font-bold ${
                        run.status === '招募中'
                          ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-lg'
                          : 'bg-gray-500/50 text-gray-200'
                      }`}>
                        {run.status === '招募中' ? '🔥 招募中' : '✅ 已满'}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2 text-white/90 text-sm sm:text-base font-medium">
                        <span className="text-xl sm:text-2xl">📍</span>
                        <span>{run.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-white/90 text-sm sm:text-base font-medium">
                        <span className="text-xl sm:text-2xl">👥</span>
                        <span>{run.applicants}/{run.max_participants} 人</span>
                      </div>
                    </div>

                    {/* 显示已申请人的名字 */}
                    {applicationsByRun[run.id] && applicationsByRun[run.id].length > 0 && (
                      <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t-2 border-white/20">
                        <p className="text-xs sm:text-sm text-white/90 mb-2 sm:mb-3 font-bold uppercase">💕 已申请的人：</p>
                        <div className="flex flex-wrap gap-2 sm:gap-3">
                          {applicationsByRun[run.id].map(app => (
                            <span key={app.id} className="text-xs sm:text-sm bg-white/30 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-white font-bold border-2 border-white/30 shadow-lg">
                              {app.applicant_name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-4 sm:space-y-5">
              {applications.length === 0 ? (
                <div className="text-center py-12 sm:py-20 bg-white/10 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] border-2 border-white/20">
                  <div className="text-6xl sm:text-8xl mb-4 sm:mb-6 animate-bounce">📭</div>
                  <p className="text-2xl sm:text-3xl font-black text-white mb-2 sm:mb-3">还没有收到任何申请</p>
                  <p className="text-base sm:text-lg text-white/80">发布跑步计划后，女神们就可以申请了 💕</p>
                </div>
              ) : (
                applications.map((app) => (
                  <div
                    key={app.id}
                    className="bg-white/20 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 md:p-8 border-2 border-white/30 shadow-2xl hover:scale-[1.02] transition-transform hover:shadow-3xl"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                      <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gradient-to-br from-pink-400 to-rose-500 rounded-2xl sm:rounded-3xl flex items-center justify-center text-3xl sm:text-5xl flex-shrink-0 shadow-xl">
                        {app.applicant_gender === '女' ? '👧' : '👦'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                          <h4 className="text-white font-black text-xl sm:text-2xl">{app.applicant_name}</h4>
                          <div className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-bold ${
                            app.applicant_gender === '女'
                              ? 'bg-gradient-to-r from-pink-400 to-rose-500 text-white shadow-lg'
                              : 'bg-gradient-to-r from-blue-400 to-blue-600 text-white shadow-lg'
                          }`}>
                            {app.applicant_gender}生
                          </div>
                        </div>
                        <p className="text-white/90 text-sm sm:text-base mb-3 sm:mb-4 p-3 sm:p-4 bg-white/10 rounded-2xl">
                          {app.reason || '💭 没有填写理由'}
                        </p>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-bold ${
                            app.status === '待审核'
                              ? 'bg-yellow-400/90 text-yellow-900'
                              : app.status === '已接受'
                              ? 'bg-green-400/90 text-green-900'
                              : 'bg-red-400/90 text-red-900'
                          }`}>
                            {app.status === '待审核' ? '⏳ 待审核' : app.status === '已接受' ? '✅ 已接受' : '❌ 已拒绝'}
                          </div>
                          {app.status === '待审核' && (
                            <div className="flex gap-2 sm:gap-3">
                              <button
                                onClick={() => handleApplicationAction(app.id, 'reject')}
                                className="flex-1 sm:flex-none px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-bold rounded-2xl hover:shadow-xl hover:scale-105 transition-all text-sm sm:text-base"
                              >
                                ❌ 拒绝
                              </button>
                              <button
                                onClick={() => handleApplicationAction(app.id, 'accept')}
                                className="flex-1 sm:flex-none px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-green-400 to-emerald-600 hover:from-green-500 hover:to-emerald-700 text-white font-bold rounded-2xl hover:shadow-xl hover:scale-105 transition-all text-sm sm:text-base"
                              >
                                ✅ 接受
                              </button>
                            </div>
                          )}
                        </div>
                        {app.status === '已拒绝' && app.rejection_reason && (
                          <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-red-500/20 backdrop-blur-sm rounded-2xl border-2 border-red-400/30">
                            <p className="text-xs sm:text-sm text-red-200 font-bold">
                              💔 拒绝理由：{app.rejection_reason}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ========== User（女神）界面 ==========
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-500 via-rose-600 to-red-600 relative overflow-hidden">
      {/* 动态背景装饰 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="hidden sm:block absolute -top-32 -right-32 w-96 h-96 bg-yellow-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="hidden sm:block absolute -bottom-32 -left-32 w-96 h-96 bg-pink-300/30 rounded-full blur-3xl animate-pulse delay-500"></div>
        <div className="hidden sm:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-rose-300/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <nav className="sticky top-0 z-50 bg-white/10 backdrop-blur-2xl border-b-2 border-white/20 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="w-10 h-10 sm:w-14 sm:h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-xl animate-pulse">
              <span className="text-xl sm:text-3xl">💪</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-lg sm:text-2xl font-black text-white">男神约跑</span>
              <span className="hidden sm:inline px-3 py-1.5 bg-gradient-to-r from-pink-400 to-rose-500 text-white rounded-full text-xs font-bold shadow-lg">
                💕 User
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={handleLogout}
              className="hidden sm:block px-5 py-2.5 bg-white/20 hover:bg-white/30 text-white font-bold rounded-2xl transition-all hover:scale-105 shadow-lg"
            >
              🚪 退出
            </button>
            <button
              onClick={handleLogout}
              className="sm:hidden px-3 py-2 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl transition-all hover:scale-105 shadow-lg text-base"
            >
              退出
            </button>
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-pink-400 to-pink-600 rounded-full flex items-center justify-center text-white text-lg sm:text-xl font-bold shadow-xl border-2 border-white/30">
              👩
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative z-10">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white mb-3 sm:mb-4 drop-shadow-2xl">
            🏃‍♂️ 男神的跑步计划
          </h1>
          <p className="text-xl sm:text-2xl text-white/90 font-medium">
            {loading ? '⏳ 加载中...' : `✨ 共有 ${runs.length} 个跑步计划`}
          </p>
        </div>

        <div className="space-y-4 sm:space-y-6">
          {runs.length === 0 ? (
            <div className="text-center py-12 sm:py-20 bg-white/10 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] border-2 border-white/20">
              <div className="text-6xl sm:text-8xl mb-4 sm:mb-6 animate-bounce">🌸</div>
              <p className="text-2xl sm:text-3xl font-black text-white mb-2 sm:mb-3">还没有跑步计划</p>
              <p className="text-base sm:text-lg text-white/80">等待男神发布计划吧 💕</p>
            </div>
          ) : (
            runs.map((run) => (
              <div
                key={run.id}
                className="bg-white/20 backdrop-blur-2xl rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 md:p-10 border-2 border-white/30 shadow-2xl hover:scale-[1.02] transition-all hover:shadow-3xl"
              >
                <div className="flex flex-col gap-4 sm:gap-8">
                  <div className="flex items-start gap-4 sm:gap-8">
                    <div className="w-16 h-16 sm:w-28 sm:h-28 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl sm:rounded-3xl flex items-center justify-center text-4xl sm:text-6xl flex-shrink-0 shadow-xl">
                      🏃
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
                        <h3 className="text-2xl sm:text-3xl font-black text-white">{run.date}</h3>
                        <div className={`px-4 py-1.5 sm:px-5 sm:py-2 rounded-full text-xs sm:text-base font-bold w-fit ${
                          run.status === '招募中'
                            ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-lg'
                            : 'bg-gray-500/50 text-gray-200'
                        }`}>
                          {run.status === '招募中' ? '🔥 招募中' : '✅ 已满'}
                        </div>
                      </div>
                      <div className="space-y-2 sm:space-y-3">
                        <div className="flex items-center gap-2 text-white/90 text-base sm:text-lg font-medium">
                          <span className="text-xl sm:text-2xl">⏰</span>
                          <span className="font-bold">{run.time}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/90 text-base sm:text-lg font-medium">
                          <span className="text-xl sm:text-2xl">📍</span>
                          <span className="font-bold">{run.location}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/90 text-sm sm:text-base font-medium">
                          <span className="text-xl sm:text-2xl">👥</span>
                          <span className="font-bold">{run.applicants}/{run.max_participants} 人已申请</span>
                        </div>

                        {/* 显示已申请人的名字 */}
                        {applicationsByRun[run.id] && applicationsByRun[run.id].length > 0 && (
                          <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t-2 border-white/20">
                            <p className="text-xs sm:text-sm text-white/90 mb-2 sm:mb-3 font-bold uppercase">💕 已申请的人：</p>
                            <div className="flex flex-wrap gap-2 sm:gap-3">
                              {applicationsByRun[run.id].map(app => (
                                <span key={app.id} className="text-xs sm:text-sm bg-white/30 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-white font-bold border-2 border-white/30 shadow-lg">
                                  {app.applicant_name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    {run.status === '已满' ? (
                      <div className="w-full sm:w-auto px-6 sm:px-10 py-3 sm:py-5 bg-gray-500/30 backdrop-blur-sm text-gray-200 rounded-2xl sm:rounded-3xl text-center border-2 border-white/20">
                        <div className="text-base sm:text-xl font-black">😢 已满员</div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleApply(run.id)}
                        className="w-full sm:w-auto px-6 sm:px-10 py-4 sm:py-5 bg-gradient-to-r from-pink-400 via-rose-500 to-red-500 hover:from-pink-500 hover:via-rose-600 hover:to-red-600 text-white font-black text-base sm:text-xl rounded-2xl sm:rounded-3xl hover:shadow-2xl hover:scale-105 transition-all border-2 border-white/20 shadow-xl animate-pulse"
                      >
                        💖 申请参加
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-8 sm:mt-12 text-center">
          <div className="inline-flex items-center gap-2 sm:gap-3 px-5 sm:px-8 py-3 sm:py-4 bg-white/10 backdrop-blur-2xl rounded-2xl sm:rounded-3xl border-2 border-white/20 shadow-xl">
            <span className="text-2xl sm:text-3xl">💡</span>
            <p className="text-sm sm:text-lg text-white font-medium">
              点击"申请参加"后，男神会收到你的申请通知
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t-2 border-white/20 mt-12 sm:mt-16 py-6 sm:py-8 bg-white/5 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-base sm:text-lg text-white/90 font-bold">
            💪 男神约跑 - 一起跑步，一起变强 💕
          </p>
        </div>
      </footer>
    </div>
  );
}
