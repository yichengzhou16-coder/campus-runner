import { createClient } from '@supabase/supabase-js';

// 这些环境变量需要在 .env.local 中配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey);

// 数据库类型定义
export interface Run {
  id: string;
  date: string;
  time: string;
  location: string;
  status: '招募中' | '已满' | '已完成';
  applicants: number;
  max_participants: number;
  created_at: string;
}

export interface Application {
  id: string;
  run_id: string;
  applicant_name: string;
  applicant_gender: '男' | '女';
  reason: string;
  rejection_reason?: string;  // 拒绝理由
  status: '待审核' | '已接受' | '已拒绝';
  created_at: string;
}

// 跑步计划相关的 API
export const runApi = {
  // 获取所有跑步计划
  getAllRuns: async () => {
    const { data, error } = await supabase
      .from('runs')
      .select('*')
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // 创建跑步计划
  createRun: async (run: Omit<Run, 'id' | 'created_at' | 'applicants'>) => {
    const { data, error } = await supabase
      .from('runs')
      .insert({ ...run, applicants: 0 })
      .select()
      .single();
    return { data, error };
  },

  // 更新跑步计划
  updateRun: async (id: string, updates: Partial<Run>) => {
    const { data, error } = await supabase
      .from('runs')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    return { data, error };
  },
};

// 申请相关的 API
export const applicationApi = {
  // 获取某个跑步计划的所有申请
  getApplicationsByRun: async (runId: string) => {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('run_id', runId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // 创建申请
  createApplication: async (application: Omit<Application, 'id' | 'created_at' | 'status'>) => {
    const { data, error } = await supabase
      .from('applications')
      .insert({ ...application, status: '待审核' })
      .select()
      .single();

    // 如果创建成功，增加对应跑步计划的申请人数
    if (!error) {
      await supabase
        .from('runs')
        .update({ applicants: (await supabase.from('runs').select('applicants').eq('id', application.run_id).single()).data?.applicants || 0 + 1 })
        .eq('id', application.run_id);
    }

    return { data, error };
  },

  // 更新申请状态
  updateApplication: async (id: string, status: '已接受' | '已拒绝', rejectionReason?: string) => {
    const updateData: any = { status };
    if (status === '已拒绝' && rejectionReason) {
      updateData.rejection_reason = rejectionReason;
    }

    const { data, error } = await supabase
      .from('applications')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    return { data, error };
  },
};
