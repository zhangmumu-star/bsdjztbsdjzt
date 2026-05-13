# 交接文档生成任务

## 背景

本项目 `zkyz-application` 是中科科凌/中科赛凌/中科优仪的后端管理系统，基于 Java 11 + Spring Boot 2.6.13 + MyBatis-Plus + Spring Security + OAuth2 + Redis + MySQL 构建。

项目采用 **main 分支作为脚手架，各业务项目通过 git 分支隔离** 的架构模式。

## 仓库信息

- 仓库路径：`/home/zmm/1_work/zkyz/1_back/up00008`
- 脚手架分支：`main`
- 提交人映射：`zhangyunlong`、`zhangmumu`、`张云龙` 均为同一人（离职交接人）；`jenkins` 为 CI/CD 自动部署账号

## 交接文档输出目录

所有交接文档统一输出到 `docs/handover/` 目录下。

---

## 约定（必须严格遵守）

### 1. 文件保护约定

- **禁止修改代码文件**：任务执行过程中不能修改任何业务代码文件、配置文件、SQL 文件、模板文件等
- **禁止新增或删除 git 分支**：不能创建新的业务分支，不能删除任何已有分支
- **禁止修改 AGENTS.md**：任务执行过程中不能修改本文件的内容（除任务状态字段外，见下方例外）
- **AGENTS.md 状态字段例外**：每个任务完成后，**仅允许**将对应 Task 的 `- **状态**：`pending` 修改为 `- **状态**：`completed`，除此以外的任何内容均不可修改
- **如果任务执行过程中确实需要修改 AGENTS.md 的其他内容，必须先与用户交互确认，获得明确同意后方可修改**

### 2. 任务执行约定

- **任务产出**：每个任务只能产出对应输出文件中指定的交接文档，写入 `docs/handover/` 目录
- **任务顺序**：任务必须从上到下按编号顺序执行（Task 1.1 → 1.2 → ... → 3.2）
- **跳序执行**：如果用户明确要求先执行某个任务，需要先交互确认该任务的依赖是否满足，确认后方可执行
- **进度确认**：每次开始执行任务前，必须先读取 AGENTS.md 确认当前所有任务的状态进度，确保不遗漏、不重复

### 3. Git 管理约定

- **交接专用分支**：创建本地分支 `handover/docs` 用于管理本次交接任务的进度
- **仅限本地**：`handover/docs` 分支只能存在于本地，**严禁推送到远程仓库**
- **提交时机**：每个任务完成或任务暂时中断时，必须提交 git（提交内容仅限交接文档产出和 AGENTS.md 状态变更）
- **提交信息格式**：`docs: 完成 Task x.x - 任务简述` 或 `docs: 暂停 - Task x.x 进行中`
- **分支清理**：全部交接任务完成后，**等待用户发出指令后再删除** `handover/docs` 分支，不要自动执行删除命令
- **AGENTS.md 清理**：全部交接任务完成后，**等待用户发出指令后再删除** AGENTS.md 文件
- **未完成时删除指令**：如果用户在任务未全部完成时发出删除分支/AGENTS.md 的指令，**必须先与用户交互确认**，提醒尚有未完成的任务，确认后方可执行
- **文档保留**：交接任务产出的 `docs/handover/` 目录及所有交接文档永久保留
- **文档归档流程**（全部任务完成后，**等待用户发出指令后再执行**）：
  ```bash
  # 1. 确保 handover/docs 分支上所有任务已完成并已提交
  # 2. 切换到 main 分支
  git checkout main
  # 3. 仅拷贝 docs/handover/ 目录（不带入提交历史和 AGENTS.md）
  git checkout handover/docs -- docs/handover/
  # 4. 在 main 上提交（只有交接文档，无 AGENTS.md）
  git commit -m "docs: 添加交接文档"
  # 5. 删除 handover/docs 分支
  git branch -D handover/docs
  # 6. 删除 AGENTS.md
  git rm AGENTS.md
  git commit -m "docs: 删除 AGENTS.md"
  ```

### 4. 分支切换约定（读取业务代码）

交接过程中需要读取业务分支代码时，采用 **"提交 → 切换 → 切回"** 的方式，确保交接文档不丢失：

```
步骤 1：在 handover/docs 分支上提交当前进度（git add + git commit）
步骤 2：切换到业务分支（git checkout <业务分支>），用 glob/grep/read 等工具自由读取代码
步骤 3：代码阅读完毕后，切回 handover/docs 分支（git checkout handover/docs）
步骤 4：交接文档和 AGENTS.md 自动恢复，继续编写交接文档
```

**注意事项**：
- **切换前必须提交**：未提交的交接文档在切换分支时会丢失
- **禁止在业务分支上写文件**：切换到业务分支后只能读取代码，不能修改任何文件、不能 git commit
- **`main` 分支任务无需切换**：阶段一的任务均在 main 分支读取代码，可从 main 分支创建 handover/docs 分支，无需额外切换
- **切换回 handover/docs 后**：先确认 `docs/handover/` 目录和 AGENTS.md 完整恢复，再继续工作

---

## 任务列表

### 阶段一：脚手架（main 分支）

#### Task 1.1 - 项目概况与架构总览

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main`
- **输出文件**：`docs/handover/01-project-overview.md`
- **内容要求**：
  1. 项目基本信息（名称、技术栈、架构模式）
  2. Maven 多模块结构图及各模块定位说明
  3. 模块依赖关系图
  4. 环境要求（JDK、Maven、MySQL、Redis 版本）
  5. 本地构建与启动步骤
  6. 关键 pom.xml 配置说明（flatten-maven-plugin 统一版本、Lombok+MapStruct 注解处理器配置等）

#### Task 1.2 - 公共基础模块（zkyz-common）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main`
- **输出文件**：`docs/handover/02-zkyz-common.md`
- **内容要求**：
  1. 统一返回体 `CommonResult<T>` 使用说明
  2. 分页体系：`PageParam`、`PageResult<T>`、`HeaderedPageResult<T>`
  3. 异常体系：`ServiceException`、`ErrorCode`、`ServiceExceptionUtil`、`GlobalErrorCodeConstants`
  4. 自定义校验注解：`@Mobile`、`@InEnum`
  5. 常用枚举清单及用途说明
  6. 工具类清单（字符串/日期/JSON/文件/对象/集合/Servlet/Spring/校验/缓存）
  7. 各核心类的文件路径索引

#### Task 1.3 - 接口契约层（zkyz-api）

- **状态**：`completed`
- **优先级**：`medium`
- **分支**：`main`
- **输出文件**：`docs/handover/03-zkyz-api.md`
- **内容要求**：
  1. SPI 解耦设计说明（api 定义接口，system 提供实现，framework 消费）
  2. 各 API 接口清单及方法签名：`PermissionApiService`、`DictDataApiService`、`OAuth2TokenApiService`、`OperateLogApiService`、`ApiAccessLogApiService`、`FileApiService`
  3. 对应 DTO 说明
  4. 使用示例

#### Task 1.4 - 框架核心模块（zkyz-framework）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main`
- **输出文件**：`docs/handover/04-zkyz-framework.md`
- **内容要求**：
  1. **安全认证**：
     - `TokenAuthenticationFilter` 工作流程（Token 提取 → 校验 → 构建 LoginUser → 设置 SecurityContext）
     - `ZkyzWebSecurityConfigurerAdapter` 配置项
     - `SecurityFrameworkUtils` 获取当前登录用户
     - `SecurityProperties` 配置项（tokenHeader、mock 模式、免登录 URL）
     - `AccessDeniedHandlerImpl` / `AuthenticationEntryPointImpl` 异常处理
  2. **数据权限**：
     - `@DataPermission` 注解用法（enable、includeRules、excludeRules）
     - `DataPermissionRuleHandler` SQL 规则处理原理
     - 部门数据权限自动配置
     - `DataPermissionUtils` 手动控制用法
  3. **MyBatis 增强**：
     - `BaseDO` 通用字段（createTime/updateTime/creator/updater/deleted）及自动填充机制
     - `BaseMapperX<T>` 便捷方法清单（selectPage/selectOne/selectCount/insertBatch 等）
     - `LambdaQueryWrapperX<T>` 的 `xxxIfPresent` 条件构造用法
     - `DefaultDBFieldHandler` 自动填充实现
  4. **缓存体系**：
     - `CacheService` 统一接口（对象/List/Set/Map/Hash 操作）
     - 三种后端配置：Redis / Caffeine / EhCache
  5. **文件存储**：
     - `FileClient` 抽象体系
     - 五种实现（本地/S3/SFTP/FTP/DB）
     - `FileClientFactory` 工厂模式
  6. **数据翻译**：
     - `@FullDataTrans` 注解用法
     - `TransType` / `TransMode` 枚举说明
  7. **其他能力**：
     - `ExcelUtils` 导入导出
     - `@ApiAccessLog` API 访问日志
     - `DictFrameworkUtils` 字典工具（带缓存）
     - `PdfUtils` PDF 处理
     - `AreaUtils` / `IPUtils` 地区解析
  8. 各核心类的文件路径索引

#### Task 1.5 - 系统管理模块（zkyz-system）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main`
- **输出文件**：`docs/handover/05-zkyz-system.md`
- **内容要求**：
  1. **RBAC 权限体系**：
     - 用户/角色/菜单/部门/岗位 的关系模型
     - `PermissionService` 核心方法
     - 菜单类型（目录/菜单/按钮）及权限标识
     - 数据权限范围（全部/指定部门/本部门/本部门及以下/仅本人）
  2. **OAuth2 认证**：
     - 客户端配置、Token 管理（创建/校验/刷新/移除）
     - `AdminAuthService` 登录流程
  3. **字典管理**：字典类型 + 字典数据，`DictFrameworkUtils` 使用
  4. **文件管理**：文件上传/下载/配置
  5. **日志体系**：操作日志(bizlog)、登录日志、API 访问日志、API 错误日志
  6. **通知管理**：站内信模板 + 消息发送
  7. **页面表格配置**：动态列表配置
  8. Controller / Service / DO 清单及文件路径索引
  9. 各 Controller 的 API 路径及功能说明

#### Task 1.6 - 代码生成器与部署模块

- **状态**：`completed`
- **优先级**：`medium`
- **分支**：`main`
- **输出文件**：`docs/handover/06-generator-and-assembly.md`
- **内容要求**：
  1. **代码生成器（zkyz-generator）**：
     - 使用流程（导入表 → 配置字段 → 预览/生成代码）
     - Velocity 模板说明
     - `CodegenProperties` 配置项
  2. **部署装配（zkyz-assembly）**：
     - `ZkyzApplication` 启动类（MapperScan 范围、ComponentScan 范围）
     - 打包方式（spring-boot-maven-plugin）
  3. **依赖管理（zkyz-dependencies）**：版本统一管理说明

#### Task 1.7 - 数据库结构与初始化数据（main 分支）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main`
- **输出文件**：`docs/handover/07-database-main.md`
- **内容要求**：
  1. 数据库基本信息（库名、字符集）
  2. 30 张系统表清单及用途说明
  3. 核心表关系 ER 图（RBAC 权限体系、OAuth2、字典、文件等）
  4. 通用审计字段说明（id/creator/create_time/updater/update_time/deleted）
  5. 初始化数据说明：
     - 组织架构（中科科凌/中科赛凌/中科优仪）
     - 预置角色（超级管理员/普通角色/业务员/财务人员）
     - 默认管理员账号
     - 字典数据清单
     - OAuth2 客户端配置
     - 文件存储配置
     - 菜单权限初始化数据

#### Task 1.8 - 开发规范

- **状态**：`completed`
- **优先级**：`medium`
- **分支**：`main`
- **输出文件**：`docs/handover/08-dev-conventions.md`
- **内容要求**：
  1. 分层结构规范：Controller → Service(接口+Impl) → Mapper → DO
  2. 对象转换：MapStruct（`xxxConvert`）
  3. 参数校验：Hibernate Validator + 自定义注解
  4. 异常处理：`ServiceException` + 全局异常处理器
  5. 权限控制：`@PreAuthorize` + `@DataPermission`
  6. 日志审计：操作日志注解 + bizlog-sdk
  7. 命名规范（包名/类名/方法名/变量名，从现有代码推断）
  8. 新业务模块开发步骤（基于脚手架新建分支 → 新建模块 → 注册 pom.xml → 实现业务）

---

### 阶段二：业务项目

#### Task 2.1 - UP00008 产品价格信息检索查询系统（报价助手 PriceHelper）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master_08`
- **输出文件**：`docs/handover/09-UP00008-price-helper.md`
- **提交信息**：独立完成（15次提交，提交人 zhangyunlong/jenkins/lizhen）
- **内容要求**：
  1. 项目概述（功能定位、与 main 分支的差异）
  2. 业务模块 `zkyz-product` 的完整结构
  3. 新增数据库表清单（12张）及字段说明、ER 关系
  4. 新增菜单权限初始化数据
  5. 核心业务逻辑详解：
     - 产品 SPU/SKU 管理流程
     - 属性键值管理体系
     - **价格配置机制**（折扣系数 rate、价格关联依赖、自动计算联动）- 重点
     - **价格分配服务** `SkuPriceConfigAndValueAssignServiceImpl` - 重点
     - 价格操作日志审计
  6. Controller / Service / Mapper / DO / VO 完整清单及文件路径
  7. 各 Controller 的 API 路径及功能说明
  8. 配置文件变更说明
  9. 相对于 main 分支删除了 `zkyz-importer` 模块，说明原因

#### Task 2.2 - UP-P250004 U-PIM 项目信息管理平台

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main_04`
- **输出文件**：`docs/handover/10-UP-P250004-PIM.md`
- **提交信息**：主导开发（zhangyunlong 23次 + zhangmumu 8次 + lizhen 1次 = 33次）
- **内容要求**：
  1. 项目概述（功能定位、与 main 分支的差异）
  2. 业务模块 `zkyz-project` 的完整结构
  3. 新增数据库表及字段说明
  4. 核心业务逻辑详解：
     - 项目信息 CRUD
     - 工作日志管理
     - 首页汇总统计
     - 项目人员管理
     - 文件上传
  5. Controller / Service / Mapper / DO / VO 完整清单及文件路径
  6. 各 Controller 的 API 路径及功能说明
  7. 配置文件变更说明

#### Task 2.3 - UP-P250005 U-DMS 项目方案管理系统

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main_05`
- **输出文件**：`docs/handover/11-UP-P250005-DMS.md`
- **提交信息**：独立完成（zhangyunlong 6次提交）
- **内容要求**：
  1. 项目概述（功能定位、与 main 分支的差异）
  2. 业务模块 `zkyz-resource` 的完整结构
  3. 新增数据库表及字段说明
  4. 核心业务逻辑详解：
     - 文件分类树管理
     - 文件上传
     - 高级搜索
     - 文档属性及属性值管理
  5. Controller / Service / Mapper / DO / VO 完整清单及文件路径
  6. 各 Controller 的 API 路径及功能说明
  7. 配置文件变更说明

#### Task 2.4 - UP-P250024 U-LDM 物流快递管理系统

- **状态**：`completed`
- **优先级**：`medium`
- **分支**：`master_24`
- **输出文件**：`docs/handover/12-UP-P250024-LDM.md`
- **提交信息**：独立完成（zhangyunlong 2次提交）
- **内容要求**：
  1. 项目概述（功能定位、当前进度）
  2. 相对于 main 分支的变更内容
  3. 配置文件变更说明
  4. 项目状态说明（初期阶段/配置阶段/业务开发中）

#### Task 2.5 - UP250042 U-CDM 项目案例管理平台

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main_42`
- **输出文件**：`docs/handover/13-UP250042-CDM.md`
- **提交信息**：主导开发（zhangyunlong 91次 + zhangmumu 30次 + lizhen 1次 = 122次）
- **内容要求**：
  1. 项目概述（功能定位、与 main 分支的差异）
  2. 业务模块 `zkyz-projshowcase` 的完整结构
  3. 新增数据库表及字段说明
  4. 核心业务逻辑详解：
     - 案例管理 CRUD
     - 销售负责人管理
     - 高级搜索
     - 数据权限配置
     - 表头动态配置
     - 操作记录
  5. Controller / Service / Mapper / DO / VO 完整清单及文件路径
  6. 各 Controller 的 API 路径及功能说明
  7. 配置文件变更说明

#### Task 2.6 - UP2500070 PRM 价格检索系统

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`main_70`
- **输出文件**：`docs/handover/14-UP2500070-PRM.md`
- **提交信息**：主导开发（zhangyunlong 163次 + zhangmumu 1次 + lizhen 1次 + jenkins 1次 = 166次）
- **内容要求**：
  1. 项目概述（功能定位、与 main 分支的差异）
  2. 业务模块 `zkyz-prm` 的完整结构
  3. **数据导入框架 `zkyz-importer`**（11个子模块）详解 - 重点：
     - 框架架构设计（注解驱动 + 策略模式 + 处理器注册）
     - 接入方式（`@ImportBusiness` / `@ExcelTemplate`）
     - 完整链路：模板管理 → 数据校验 → 类型转换 → 批量执行 → 异步处理 → 结果导出 → 监控
     - 各子模块核心类说明
  4. 新增数据库表及字段说明（业务表 + 导入任务表）
  5. 核心业务逻辑详解：
     - 产品/型号/价格管理
     - 客商/合同管理
     - Excel 数据导入流程（模板下载 → 上传 → 校验 → 入库）
     - 汇总统计
     - 高级搜索
     - 表头配置
  6. Controller / Service / Mapper / DO / VO 完整清单及文件路径
  7. 各 Controller 的 API 路径及功能说明
  8. 配置文件变更说明
  9. 关联分支说明：`main_70_importer_20250907`（导入功能独立分支）、`main_70_merge_base`（合并基线）

---

## 执行说明

1. 按任务编号顺序执行：先完成阶段一（Task 1.1 ~ 1.8），再执行阶段二（Task 2.1 ~ 2.6）
2. 每个任务执行前，先读取 AGENTS.md 确认当前所有任务的状态进度
3. 需要读取业务分支代码时，按约定第 4 节"分支切换约定"执行（提交 → 切换 → 读取 → 切回）；阶段一 main 分支任务无需切换
4. 读取代码时重点关注：类注释、方法注释、业务逻辑、配置项
5. 输出文档使用中文编写，包含代码示例和文件路径引用
6. 文档中涉及代码引用时，使用格式 `文件路径:行号`
7. 每完成一个任务：
   a. 将对应 Task 的状态更新为 `completed`（仅修改状态字段，不修改 AGENTS.md 其他内容）
   b. 提交 git 到 `handover/docs` 本地分支
