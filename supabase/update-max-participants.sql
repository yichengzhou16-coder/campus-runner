-- 将所有现有跑步计划的最大参与人数从 3 改为 4

-- 更新现有记录
UPDATE runs SET max_participants = 4 WHERE max_participants = 3;

-- 更新默认值（对于新创建的记录）
ALTER TABLE runs ALTER COLUMN max_participants SET DEFAULT 4;
