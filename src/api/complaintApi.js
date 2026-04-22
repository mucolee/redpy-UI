import service from '../utils/request';

const houseComplaintApi = '/v1/api/house/complaint';
/**
 * 投诉相关API
 */
export const complaintApi = {
  

  /**
   * 查询我的投诉列表
   * @param {Object} params 查询参数
   * @param {number} params.pageNum 页码
   * @param {number} params.pageSize 页大小
   * @param {string} params.status 投诉状态（可选）
   * @returns {Promise}
   */
  getMyComplaints: (params) => {
    return service({
      url: houseComplaintApi + '/my',
      method: 'get',
      params
    });
  },

  /**
   * 查询投诉详情
   * @param {number} id 投诉ID
   * @returns {Promise}
   */
  getComplaintDetail: (id) => {
    return service({
      url: houseComplaintApi + `/detail/${id}`,
      method: 'get'
    });
  },

  /**
   * 上传投诉图片并提交投诉
   * @param {Array<File>} files 图片文件数组
   * @param {Object} info 投诉信息
   * @returns {Promise}
   */
  submitComplaintWithImages: (files, info) => {
    const formData = new FormData();
    // 添加多个图片文件
    files.forEach(file => {
      formData.append('image', file);
    });
    formData.append('info', JSON.stringify(info));
    return service({
      url: houseComplaintApi,
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  }
};

export default complaintApi;