import service from '../utils/request';

const userApi = '/v1/api/users';
// 获取邮箱验证码和公钥(请求时不需要token)
export const emailVerifyCodeAndPubKey = () => {
  return service({
    url: userApi + '/code',
    method: 'get'
  });
};
// 获取公钥用于加密密码(请求时不需要token)
export const getPubKey = () => {
  return service({
    url: userApi + '/pubkey',
    method: 'get'
  });
};
/**
 * 发送邮箱验证码(请求时不需要token)
 * @param {string} email - 用户邮箱
 * @param {string} purpose - 验证码用途 参考后端接口/email_code参数说明（change_password,login,register）
 */
export const sendVerifyEmailCode = (email,purpose='register') => {
  return service({
    url: userApi + '/email_code',
    method: 'get',
    params: { email,purpose }
  });
};
// 注册用户(请求时不需要token)
export const register = (data) => {
  return service({
    url: userApi + '/user',
    method: 'post',
    data
  });
};
// 简单注册用户（不需要验证码，只需要邮箱+密码）(请求时不需要token)
export const simpleRegister = (data) => {
  return service({
    url: userApi + '/simple_register',
    method: 'post',
    data
  });
};
// 注册用户（需要验证码，邮箱+密码+验证码，调用register_1接口） 密码不加密
export const registerWithCode = (data) => {
  return service({
    url: userApi + '/register_1',
    method: 'post',
    data
  });
};
// 用户登录(请求时不需要token)
export const login = (data) => {
  return service({
    url: userApi + '/login',
    method: 'post',
    data
  });
};
// 简单登录用户(请求时不需要token)
export const simpleLogin = (data) => {
  return service({
    url: userApi + '/simple_login',
    method: 'post',
    data
  });
};
//邮箱验证码登录(请求时不需要token)
export const emailCodeLogin=(data)=>{
  return service({
    url: userApi + '/email_code_login',
    method: 'post',
    data
  });
}

// 用户登录（无需验证码）(请求时不需要token)
export const loginWithoutCode = (data) => {
  return service({
    url: userApi + '/login_without_code',
    method: 'post',
    data
  });
};
// 获取用户信息（请求需要token）
export const getOwnerInfo = () => {
  return service({
    url: userApi + '/info',
    method: 'get'
  });
};
// 获取其他用户信息（请求需要token）
export const getOtherUserInfo = (userId) => {
  return service({
    url: userApi + '/other_info',
    method: 'get',
    params: { userId }
  });
};
// 更新用户信息（请求需要token）
export const updateInfo = (data) => {
  return service({
    url: userApi + '/info',
    method: 'patch',
    data
  });
};
// 更新用户密码（请求需要token）
export const changePassword = (data) => {
  return service({
    url: userApi + '/password',
    method: 'patch',
    data
  });
};
// 更新用户头像（请求需要token）
export const uploadAvatar = (formData) => {
  return service({
    url: userApi + '/avatar',
    method: 'patch',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};
