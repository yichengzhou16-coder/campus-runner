-- 男神约跑平台 - 数据库表结构

-- 跑步计划表
CREATE TABLE IF NOT EXISTS runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  location TEXT NOT NULL,
  status TEXT DEFAULT '招募中' CHECK (status IN ('招募中', '已满', '已完成')),
  applicants INTEGER DEFAULT 0,
  max_participants INTEGER DEFAULT 3,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 申请表
CREATE TABLE IF NOT EXISTS applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL,
  applicant_gender TEXT CHECK (applicant_gender IN ('男', '女')),
  reason TEXT,
  status TEXT DEFAULT '待审核' CHECK (status IN ('待审核', '已接受', '已拒绝')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引以提升查询性能
CREATE INDEX IF NOT EXISTS idx_runs_created_at ON runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_run_id ON applications(run_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);

-- 启用行级安全性 (RLS)
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- 允许所有人读取跑步计划
CREATE POLICY "允许所有人查看跑步计划" ON runs
  FOR SELECT USING (true);

-- 允许所有人创建跑步计划
CREATE POLICY "允许所有人创建跑步计划" ON runs
  FOR INSERT WITH CHECK (true);

-- 允许所有人更新跑步计划
CREATE POLICY "允许所有人更新跑步计划" ON runs
  FOR UPDATE USING (true);

-- 允许所有人查看申请
CREATE POLICY "允许所有人查看申请" ON applications
  FOR SELECT USING (true);

-- 允许所有人创建申请
CREATE POLICY "允许所有人创建申请" ON applications
  FOR INSERT WITH CHECK (true);

-- 允许所有人更新申请状态
CREATE POLICY "允许所有人更新申请" ON applications
  FOR UPDATE USING (true);
