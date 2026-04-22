import service from '../utils/request';

// 预约看房API接口

/**
 * 创建预约看房行程
 * @param {Object} data 预约数据
 * @param {number} data.house_id 房源ID
 * @param {string} data.appointment_date 预约日期（YYYY-MM-DD）
 * @param {string} data.appointment_time 预约时间段
 * @returns {Promise} 预约结果
 * 后端接口：POST /v1/api/itinerary
 * 返回格式：{ itinerary: {...}, landlord_id: number }
 */
export const createItinerary = (data) => {
  return service({
    url: '/v1/api/itinerary',
    method: 'post',
    data
  });
};

/**
 * 租客查询自己的预约行程列表
 * @returns {Promise} 行程列表
 * 后端接口：GET /v1/api/itinerary/my
 * 返回格式：{ itineraries: [...] }
 */
export const getMyItineraries = () => {
  return service({
    url: '/v1/api/itinerary/my',
    method: 'get'
  });
};

/**
 * 房东查询自己的预约列表
 * @returns {Promise} 行程列表
 * 后端接口：GET /v1/api/itinerary/landlord
 * 返回格式：{ itineraries: [...] }
 */
export const getLandlordItineraries = () => {
  return service({
    url: '/v1/api/itinerary/landlord',
    method: 'get'
  });
};

/**
 * 房东处理预约（确认或拒绝）
 * @param {Object} data 处理数据
 * @param {number} data.itinerary_id 行程ID
 * @param {string} data.status 处理结果（已确认/已拒绝）
 * @param {string} data.remark 处理备注
 * @returns {Promise} 处理结果
 * 后端接口：PUT /v1/api/itinerary/handle
 * 返回格式：{ itinerary: {...} }
 */
export const handleItinerary = (data) => {
  return service({
    url: '/v1/api/itinerary/handle',
    method: 'put',
    data
  });
};

/**
 * 租客取消预约
 * @param {number} itinerary_id 行程ID
 * @returns {Promise} 取消结果
 * 后端接口：PUT /v1/api/itinerary/cancel
 * 返回格式：{ itinerary: {...} }
 */
export const cancelItinerary = (itinerary_id) => {
  return service({
    url: '/v1/api/itinerary/cancel',
    method: 'put',
    data: { itinerary_id }
  });
};
