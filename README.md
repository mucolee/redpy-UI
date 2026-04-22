## 🌟 项目介绍

本项目面向全国高校学生与房东，打造**校园周边租房垂直服务平台**，支持学期制租期、学生身份认证、在线预约看房、即时聊天、投诉维权等核心功能，兼顾高并发稳定性与大学生使用习惯。

### 核心优势

- 垂直适配：**校园周边优先、学期制租期、低预算筛选**
- 流程极简：一键预约、即时沟通、线上认证
- 安全可靠：身份核验、投诉处理、房源审核
- 高并发支撑：Redis 缓存 + MinIO 对象存储 + PostgreSQL

------

## 🖼️ 界面展示

### 1. 首页 / 房源推荐

<img src="https://github.com/mucolee/redpy-UI/blob/main/assets/home.jpg?raw=true" style="zoom:50%;" />

### 2. 房源详情页

<img src="https://github.com/mucolee/redpy-UI/blob/main/assets/create-house.jpg?raw=true" style="zoom:50%;" />

### 3. 预约看房 / 行程中心

<img src="https://github.com/mucolee/redpy-UI/blob/main/assets/Mytrip.jpg?raw=true" style="zoom:50%;" />

### 4. 即时聊天

<img src="https://github.com/mucolee/redpy-UI/blob/main/assets/messages.jpg?raw=true" style="zoom:80%;" />

### 5. 管理后台

<img src="https://github.com/mucolee/redpy-UI/blob/main/assets/admindashboard.jpg?raw=true" style="zoom:50%;" />

------

## 🧱 技术栈

### 前端

- Vue3 + Composition API
- Pinia 状态管理
- Vue Router 路由
- Axios 网络请求
- HTML5 + CSS3 响应式布局

### 后端

- Node.js 运行环境
- Express.js 框架
- JWT 身份认证
- WebSocket 即时通讯

### 数据存储

- PostgreSQL 关系型数据
- Redis 缓存优化
- MinIO 图片 / 文件对象存储
- Sequelize ORM

------

## 🚀 功能清单

### 租客端

- 注册 / 登录、学生身份认证
- 房源模糊搜索 + 精准筛选（租金、面积、设施、租期）
- 在线预约看房、行程管理
- 房东即时聊天
- 房源投诉维权
- 个人中心、消息通知

### 房东端

- 身份认证、房源发布（支持学期制）
- 房源管理、上下架
- 预约处理、消息回复
- 房源数据查看

### 管理员端

- 用户管理、身份审核
- 房源审核、违规下架
- 投诉处理、裁决
- 平台数据可视化统计

------

## 📥 下载与部署

### 1. 环境准备

- Node.js >= 16.x
- PostgreSQL >= 13
- Redis
- MinIO（可选，可用本地存储替代）
- Git

### 2. 前端部署

1. **克隆项目**

   ```bash
   git clone https://github.com/mucolee/redpy-UI.git
   cd redpy-UI
   ```

2. **安装依赖**

   ```bash
   npm install
   ```

3. **配置环境变量**
   复制 `.env.example` 文件为 `.env` 并填写相关配置：

   ```env
   # 后端API地址
   VITE_API_BASE_URL=http://localhost:3000/api
   
   # WebSocket地址
   VITE_WS_BASE_URL=ws://localhost:3000
   ```

4. **启动开发服务器**

   ```bash
   npm run dev
   ```

5. **构建生产版本**

   ```bash
   npm run build
   ```

6. **预览生产构建**

   ```bash
   npm run preview
   ```

## 🚀 页面说明

### 首页 (`/`)

- 轮播图展示热门房源
- 推荐房源列表
- 无限滚动加载

### 房源搜索页 (`/search`)

- 多条件筛选
- 排序功能
- 房源列表展示

### 房源详情页 (`/house/:id`)

- 房源图片轮播
- 详细信息展示
- 预约看房按钮

### 个人中心 (`/profile`)

- 个人信息展示
- 信息编辑
- 我的房源管理

### 我的行程 (`/my-itinerary`)

- 预约列表
- 预约状态管理

### 消息中心 (`/messages`)

- 系统通知
- 聊天消息
- 消息已读状态

### 管理员后台 (`/admin`)

- 房源审核
- 投诉处理
- 数据统计仪表盘

### 5. 访问项目

- 前端：http://localhost:5173
- 后端接口：http://localhost:3000
- 管理后台：http://localhost:5173/admin/login

------

## 📁 repy-UI项目结构

```
redpy-UI/
├── src/
│   ├── api/           # API调用
│   ├── components/     # 公共组件
│   ├── router/         # 路由配置
│   ├── stores/         # 状态管理
│   ├── utils/          # 工具函数
│   ├── views/          # 页面组件
│   │   ├── admin/       # 管理员页面
│   │   ├── ChatDetail.vue
│   │   ├── CreateHouse.vue
│   │   ├── EditHouse.vue
│   │   ├── Home.vue
│   │   ├── HouseDetail.vue
│   │   ├── Login.vue
│   │   ├── Messages.vue
│   │   ├── MyHouseComplaintList.vue
│   │   ├── MyItinerary.vue
│   │   ├── Profile.vue
│   │   ├── Register.vue
│   │   └── SearchPage.vue
│   ├── App.vue         # 应用根组件
│   └── main.js         # 应用入口
├── public/             # 静态资源
├── dist/               # 构建输出
├── .env                # 环境变量
├── index.html          # HTML模板
├── package.json        # 依赖配置
└── vite.config.js      # Vite配置
```

后端项目地址：https://github.com/mucolee/redpy
