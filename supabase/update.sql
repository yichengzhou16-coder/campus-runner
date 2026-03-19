-- 添加 rejection_reason 字段到 applications 表

-- 添加拒绝理由字段
ALTER TABLE applications ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 添加注释
COMMENT ON COLUMN applications.rejection_reason IS '男神拒绝申请时的理由';
