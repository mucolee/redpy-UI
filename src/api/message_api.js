import service from '../utils/request';

const messageApi = '/v1/api/messages';

/**
 * 消息相关API
 */
export const messageApiMethods = {
  /**
   * 获取未读消息数量
   * @returns {Promise} 未读消息数量
   * 后端接口：GET /v1/api/messages/unread_count
   * 返回格式：{ chat_unread_count: number, notification_unread_count: number, total_unread_count: number }
   */
  getUnreadCount: () => {
    return service({
      url: `${messageApi}/unread_count`,
      method: 'get'
    });
  }
};
