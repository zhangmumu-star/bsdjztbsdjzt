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

### 阶段一：基座平台核心（master 分支）

#### Task 1.1 - 项目概况与架构总览

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/01-project-overview.md`
- **内容要求**：
  1. 项目基本信息（名称 `zkyz-platform`、技术栈 Java 17 + Spring Boot 3.5.5 + MyBatis-Plus 3.5.14、架构模式）
  2. Maven 多模块结构图（4 个顶层模块）及各模块定位说明
  3. 模块依赖关系图（zkyz-dependencies → zkyz-framework → zkyz-module-infra → zkyz-module-system）
  4. 基座 jar 架构设计说明：业务项目通过 Maven 依赖引用基座 jar，不再使用分支隔离模式
  5. 环境要求（JDK 17、Maven、MySQL、Redis 版本）
  6. 本地构建与启动步骤（mvn install 部署到私服）
  7. 私服配置说明（distributionManagement、releases/snapshots 仓库）
  8. 关键 pom.xml 配置说明（flatten-maven-plugin resolveCiFriendliesOnly 模式、Lombok+MapStruct+spring-boot-configuration-processor 注解处理器配置）

#### Task 1.2 - 依赖管理模块（zkyz-dependencies）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/02-zkyz-dependencies.md`
- **内容要求**：
  1. BOM 版本统一管理机制说明（revision 版本变量、flattenMode=bom）
  2. 所有第三方依赖版本清单及分类说明：
     - Spring Boot 基础（3.5.5）
     - Web 相关（springdoc、knife4j）
     - DB 相关（Druid、MyBatis-Plus、MyBatis-Plus-Join、dynamic-datasource、easy-trans、Redisson）
     - 多数据库支持（DM8 达梦、KingBase 人大金仓、OpenGauss、TDengine）
     - 消息队列（RocketMQ）
     - 服务保障（Lock4j 分布式锁）
     - 监控（SkyWalking、Spring Boot Admin）
     - 工作流（Flowable）
     - 工具类（Hutool、Guava、MapStruct、Lombok、FastJSON、FastExcel、Velocity、Tika、ip2region）
     - 三方云（AWS S3、JustAuth 社交登录、微信、积木报表/积木BI）
     - 插件化（PF4J）
     - 物联网（Vert.x、MQTT、Netty）
  3. 各内部模块 artifactId 清单及版本管理方式
  4. 与根 pom.xml 的配合关系

#### Task 1.3 - 公共基础模块（zkyz-common）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/03-zkyz-common.md`
- **内容要求**：
  1. 统一返回体 `CommonResult<T>` 使用说明
  2. 分页体系：`PageParam`、`PageResult<T>`
  3. 异常体系：`ServiceException`、`ErrorCode`、`ServiceExceptionUtil`、`GlobalErrorCodeConstants`
  4. 自定义校验注解
  5. 常用枚举清单及用途说明
  6. 工具类清单（字符串/日期/JSON/文件/对象/集合/Servlet/Spring/校验/缓存等）
  7. 各核心类的文件路径索引

#### Task 1.4 - 框架核心模块（zkyz-framework）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/04-zkyz-framework.md`
- **内容要求**：
  1. 框架整体设计说明（15 个 Spring Boot Starter，分框架组件和业务组件两类）
  2. **框架组件逐一说明**：
     - `zkyz-spring-boot-starter-web`：Web 配置、全局异常处理、Jackson 配置
     - `zkyz-spring-boot-starter-security`：安全认证（Token 校验、SecurityContext、登录用户获取、免登录 URL 配置）
     - `zkyz-spring-boot-starter-mybatis`：MyBatis 增强（BaseDO、BaseMapperX、LambdaQueryWrapperX、自动填充）
     - `zkyz-spring-boot-starter-redis`：Redis/Redisson 配置与封装
     - `zkyz-spring-boot-starter-excel`：Excel 导入导出
     - `zkyz-spring-boot-starter-job`：定时任务
     - `zkyz-spring-boot-starter-mq`：消息队列
     - `zkyz-spring-boot-starter-monitor`：监控（Spring Boot Admin、SkyWalking）
     - `zkyz-spring-boot-starter-protection`：服务保障（分布式锁、限流）
     - `zkyz-spring-boot-starter-test`：单元测试
     - `zkyz-spring-boot-starter-trans`：数据翻译
     - `zkyz-spring-boot-starter-websocket`：WebSocket 支持
  3. **业务组件逐一说明**：
     - `zkyz-spring-boot-starter-biz-data-permission`：数据权限（注解、规则处理、部门权限自动配置）
     - `zkyz-spring-boot-starter-biz-tenant`：多租户
     - `zkyz-spring-boot-starter-biz-ip`：IP 地区解析
  4. 每个 Starter 的核心类、配置项、Spring Boot 自动配置类说明
  5. 各 Starter 的文件路径索引

#### Task 1.5 - 系统管理模块（zkyz-module-system）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/05-zkyz-module-system.md`
- **内容要求**：
  1. **RBAC 权限体系**：
     - 用户/角色/菜单/部门/岗位 的关系模型
     - `PermissionService` 核心方法
     - 菜单类型（目录/菜单/按钮）及权限标识
     - 数据权限范围（全部/指定部门/本部门/本部门及以下/仅本人）
  2. **OAuth2 认证**：
     - 客户端配置、Token 管理（创建/校验/刷新/移除）
     - 登录流程（账号密码、验证码、社交登录）
  3. **字典管理**：字典类型 + 字典数据
  4. **文件管理**：文件上传/下载/配置
  5. **日志体系**：操作日志(bizlog)、登录日志、API 访问日志、API 错误日志
  6. **通知管理**：站内信模板 + 消息发送
  7. **页面表格配置**：动态列表配置
  8. **社交登录**：微信登录、企业微信等
  9. Controller / Service / DO 清单及文件路径索引
  10. 各 Controller 的 API 路径及功能说明

#### Task 1.6 - 基础设施模块（zkyz-module-infra）

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/06-zkyz-module-infra.md`
- **内容要求**：
  1. **代码生成器**：
     - 使用流程（导入表 → 配置字段 → 预览/生成代码）
     - Velocity 模板说明
     - 多表关联代码生成
     - 配置项说明
  2. **文件存储**：
     - `FileClient` 抽象体系
     - 多种实现（本地/S3/SFTP/FTP/DB）
     - `FileClientFactory` 工厂模式
  3. **定时任务管理**：任务配置与调度
  4. **API 日志与监控**：访问日志、错误日志、Spring Boot Admin
  5. **WebSocket** 支持
  6. Controller / Service / DO 清单及文件路径索引
  7. 各 Controller 的 API 路径及功能说明

#### Task 1.7 - 数据库结构与初始化数据

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/07-database.md`
- **内容要求**：
  1. SQL 文件说明（ruoyi-vue-pro.sql 主库结构、quartz.sql 定时任务表）
  2. 数据库基本信息（库名、字符集）
  3. 系统表清单及用途说明
  4. 核心表关系 ER 图（RBAC 权限体系、OAuth2、字典、文件、定时任务等）
  5. 通用审计字段说明（id/creator/create_time/updater/update_time/deleted/tenant_id）
  6. 初始化数据说明：
     - 预置角色
     - 默认管理员账号
     - 字典数据清单
     - OAuth2 客户端配置
     - 文件存储配置
     - 菜单权限初始化数据

#### Task 1.8 - 开发规范与业务项目接入指南

- **状态**：`completed`
- **优先级**：`high`
- **分支**：`master`
- **输出文件**：`docs/handover/08-dev-conventions-and-integration.md`
- **内容要求**：
  1. 分层结构规范：Controller → Service(接口+Impl) → Mapper → DO
  2. 对象转换：MapStruct（`xxxConvert`）
  3. 参数校验：Hibernate Validator + 自定义注解
  4. 异常处理：`ServiceException` + 全局异常处理器
  5. 权限控制：`@PreAuthorize` + `@DataPermission`
  6. 日志审计：操作日志注解 + bizlog-sdk
  7. 命名规范（包名/类名/方法名/变量名，从现有代码推断）
  8. **业务项目接入指南**（重点）：
     - Maven 依赖引入方式（如何引入基座 jar）
     - Spring Boot 自动配置扫描机制（Starter 自动生效）
     - 业务模块开发步骤（新建 Spring Boot 项目 → 引入基座依赖 → 实现业务 → 打包部署）
     - 配置文件约定（application.yml 配置项）
     - 数据库初始化流程
     - 业务项目的 Controller/Service/Mapper 编写规范

### 阶段二：远程分支差异分析

#### Task 2.1 - 远程分支差异汇总

- **状态**：`completed`
- **优先级**：`medium`
- **分支**：`master`（比对目标：`platform-dev`、`p00170-tms`、`p00011-umb`、`UP00004-PIM`、`UP250083-EEM`、`UP250083-159`）
- **输出文件**：`docs/handover/09-remote-branches-diff.md`
- **内容要求**：
  1. 各远程分支基本信息（分支名、提交数、最新提交时间、主要提交人）
  2. 各分支相对于 master 的差异汇总：
     - 新增/修改的代码文件
     - 新增的业务模块或功能
     - 配置文件变更
     - 数据库变更（如有）
  3. 各分支的功能定位说明：
     - `platform-dev`：开发分支
     - `p00170-tms`：TMS 运输管理系统
     - `p00011-umb`：UMB 统一管理后台
     - `UP00004-PIM`：PIM 产品信息管理
     - `UP250083-EEM` / `UP250083-159`：业务项目分支
  4. 各分支的业务模块接入方式分析（如何基于基座 jar 开发）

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
