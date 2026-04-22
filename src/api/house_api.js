import service from '../utils/request';

const houseApi = '/v1/api/houses';

/**
 * 发布房屋
 * @param {Object} houseInfo - 房屋信息
 * @param {Array} files - 房屋图片文件数组
 * @returns {Promise} 发布结果
 * 
 * 必填字段：
 * - title: 房屋标题
 * - address: 房屋地址 {province, city, district, town, street, other}
 * - rent: 租金
 * - payment_cycle: 支付周期（天数，默认30）
 * - deposit: 押金
 * - room_details: 房间详情 {bedrooms, livingRooms, bathrooms, other}
 * - images: 房屋图片URL列表
 * - facilities: 房屋设施列表
 * - location: 定位信息 {longitude, latitude, source}
 * 
 * 可选字段：
 * - description: 房屋描述
 * - area: 房屋面积
 * - type: 房屋类型
 */
export const publishHouse = (houseInfo, files) => {
  const formData = new FormData();
  // 添加房屋信息
  formData.append('house_info', JSON.stringify(houseInfo));
  // 添加图片文件
  if (files && files.length > 0) {
    files.forEach(file => {
      formData.append('house_images', file);
    });
  }
  return service({
    url: houseApi + '/publish',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

/**
 * 更新房屋信息
 * @param {Object} houseInfo - 房屋信息
 * @param {Array} files - 房屋图片文件数组
 * @returns {Promise} 更新结果
 */
export const updateHouse = (houseInfo, files) => {
  const formData = new FormData();
  
  // 添加房屋信息
  formData.append('house_info', JSON.stringify(houseInfo));
  
  // 添加图片文件
  if (files && files.length > 0) {
    files.forEach(file => {
      formData.append('house_images', file);
    });
  }
  
  return service({
    url: houseApi + '/update',
    method: 'put',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

/**
 * 查询房屋详情
 * @param {string|number} houseId - 房屋ID
 * @returns {Promise} 房屋详情
 */
export const queryHouse = (houseId) => {
  return service({
    url: houseApi + '/query',
    method: 'get',
    params: { house_id: houseId }
  });
};

/**
 * 删除房屋
 * @param {string|number} houseId - 房屋ID
 * @returns {Promise} 删除结果
 */
export const deleteHouse = (houseId) => {
  return service({
    url: houseApi + '/delete',
    method: 'delete',
    data: { house_id: houseId }
  });
};

/**
 * 查询房东的房屋列表
 * @param {string|number} landlordId - 房东ID
 * @param {Object} params - 查询参数
 * @param {number} params.pageNum - 页码
 * @param {number} params.pageSize - 每页大小
 * @returns {Promise} 房屋列表
 */
export const queryLandlordHouses = (landlordId, params = {}) => {
  return service({
    url: houseApi + '/list',
    method: 'get',
    params: {
      landlord_id: landlordId,
      ...params
    }
  });
};

/**
 * 获取主页推荐的房屋列表
 * @param {Object} params - 查询参数
 * @param {number} params.pageNum - 页码
 * @param {number} params.pageSize - 每页大小
 * @returns {Promise} 房屋列表
 */
export const getRecommendedHouses = (params = {}) => {
  return service({
    url: houseApi + '/push',
    method: 'get',
    params: params
  });
};

/**
 * 更新房屋状态
 * @param {Object} data - 房屋状态信息
 * @param {string|number} data.house_id - 房屋ID
 * @param {string} data.status - 房屋状态（可用/已下架）
 * @returns {Promise} 更新结果
 */
export const updateHouseStatus = (data) => {
  return service({
    url: houseApi + '/status',
    method: 'put',
    data: data
  });
};

/**
 * 房屋模糊搜索
 * @param {string} keyword - 搜索关键词
 * @param {Object} params - 查询参数
 * @param {number} params.pageNum - 页码
 * @param {number} params.pageSize - 每页大小
 * @returns {Promise} 搜索结果
 */
export const searchHouses = (keyword, params = {}) => {
  return service({
    url: houseApi + '/search',
    method: 'get',
    params: {
      keyword: keyword,
      ...params
    }
  });
};

/**
 * 房屋精准搜索
 * @param {string} keyword - 搜索关键词（可选）
 * @param {Object} searchParams - 搜索参数
 * @param {number} searchParams.rent - 租金
 * @param {string} searchParams.payment_cycle - 付款周期
 * @param {number} searchParams.deposit - 押金
 * @param {string} searchParams.room_details - 房间详情
 * @param {number} searchParams.area - 面积
 * @param {string} searchParams.type - 类型
 * @param {string} searchParams.facilities - 设施
 * @param {Object} params - 分页参数
 * @param {number} params.pageNum - 页码
 * @param {number} params.pageSize - 每页大小
 * @returns {Promise} 搜索结果
 */
export const preciseSearchHouses = (keyword, searchParams, params = {}) => {
  return service({
    url: houseApi + '/precise_search',
    method: 'get',
    params: {
      keyword: keyword,
      ...searchParams,
      ...params
    }
  });
};
