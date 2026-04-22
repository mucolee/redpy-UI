import request from '../../../utils/request.js';

// 房屋审核相关API
export const houseAuditApi = {
  // 获取房屋列表
  getHouseList: (params) => {
    return request({
      url: '/v1/api/admin/houses',
      method: 'get',
      params
    });
  },

  // 搜索房屋
  searchHouses: (params) => {
    return request({
      url: '/v1/api/admin/houses/search',
      method: 'get',
      params
    });
  },

  // 获取房屋详情
  getHouseDetail: (houseId) => {
    return request({
      url: `/v1/api/admin/houses/${houseId}`,
      method: 'get'
    });
  },

  // 审核房屋
  auditHouse: (houseId, data) => {
    return request({
      url: `/v1/api/admin/houses/${houseId}/audit`,
      method: 'put',
      data
    });
  }
};

// 数据可视化相关API
export const dashboardApi = {
  // 获取仪表盘数据
  getDashboardData: () => {
    return request({
      url: '/v1/api/admin/dashboard',
      method: 'get'
    });
  }
};

// 投诉处理相关API
export const complaintApi = {
  // 获取投诉列表
  getComplaintList: (params) => {
    return request({
      url: '/v1/api/admin/complaints',
      method: 'get',
      params
    });
  },

  // 搜索投诉
  searchComplaints: (params) => {
    return request({
      url: '/v1/api/admin/complaints/search',
      method: 'get',
      params
    });
  },

  // 获取投诉详情
  getComplaintDetail: (complaintId) => {
    return request({
      url: `/v1/api/admin/complaints/${complaintId}`,
      method: 'get'
    });
  },

  // 处理投诉
  handleComplaint: (complaintId, data) => {
    return request({
      url: `/v1/api/admin/complaints/${complaintId}/handle`,
      method: 'put',
      data
    });
  }
};
