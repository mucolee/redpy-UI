import axios from "axios";
const service=axios.create({
    baseURL: '',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});
// 不需要token的接口列表
const noTokenUrls = [
  '/v1/api/users/code',
  '/v1/api/users/pubkey',
  '/v1/api/users/email_code',
  '/v1/api/users/user',//注册用户
  '/v1/api/users/simple_register',//U
  '/v1/api/users/register_1',//U
  '/v1/api/users/login',
  '/v1/api/users/simple_login',//U
  '/v1/api/users/email_code_login',//U
  '/v1/api/users/login_without_code',
  '/v1/api/houses/push',//获取推荐房屋列表
  '/v1/api/houses/query',//查询房屋详情
];
//请求拦截器
service.interceptors.request.use(config=>{
    // 检查是否需要携带token - 使用完整URL或路径进行匹配
    const fullUrl = config.url;
    const needToken = !noTokenUrls.some(url => fullUrl.includes(url));
    if (needToken) {
        // 从localStorage获取token，管理员API使用adminToken
        let token;
        if (fullUrl.includes('/v1/api/admin')) {
            token = localStorage.getItem('adminToken');
        } else {
            token = localStorage.getItem('token');
        }
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
},error=>{
    alert(error.message);
    return Promise.reject(error);
});
//响应拦截器
service.interceptors.response.use((res)=>{
    const result =res.data;
    if(!result.status){
        // 显示后端返回的错误信息
        const errorMsg = result.message || "请求失败";
        return Promise.reject(new Error(errorMsg));
    }
    return Promise.resolve(result.data);
},error=>{
    console.error('请求错误:', error);
    const errorMsg = error.response?.data?.message || error.message || "网络请求失败";
    return Promise.reject(new Error(errorMsg));
});
export default service;