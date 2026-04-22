import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.eventHandlers = new Map();
  }

  /**
   * 连接WebSocket服务
   * @param {string} token - 用户Token
   * @param {string} url - WebSocket服务地址
   * @returns {Promise} 连接结果
   */
  connect(token, url = import.meta.env.WEBSOCKET_URL||'ws://localhost:7023') {
    return new Promise((resolve, reject) => {
      try {
        // 创建Socket连接
        this.socket = io(url, {
          query: { token },
          transports: ['websocket', 'polling'], // 降级支持polling
          timeout: 10000, // 连接超时10秒
          reconnection: true, // 启用自动重连
          reconnectionAttempts: 3, // 重连3次
          reconnectionDelay: 1000, // 重连延迟1秒
          reconnectionDelayMax: 5000 // 最大重连延迟5秒
        });
        // 连接成功
        this.socket.on('connect', () => {
          console.log('WebSocket连接成功');
          this.isConnected = true;
        });
        // 连接成功事件
        this.socket.on('connected', (data) => {
          console.log('WebSocket连接成功:', data);
          this.isConnected = true;
          resolve(data);
        });
        // 连接错误
        this.socket.on('connect_error', (error) => {
          console.error('WebSocket连接错误:', error.message);
          this.isConnected = false;
          // 只在第一次连接失败时reject
          if (!this.hasConnected) {
            reject(new Error('WebSocket连接失败: ' + error.message));
          }
        });
        // 认证错误
        this.socket.on('auth_error', (error) => {
          console.error('WebSocket认证失败:', error);
          this.isConnected = false;
          reject(new Error('WebSocket认证失败'));
        });
        // 断开连接
        this.socket.on('disconnect', (reason) => {
          console.log('WebSocket断开连接:', reason);
          this.isConnected = false;
        });
        // 通用错误
        this.socket.on('error', (error) => {
          console.error('WebSocket错误:', error);
        });
        // 监听所有事件
        this.socket.onAny((event, data) => {
          if (this.eventHandlers.has(event)) {
            const handlers = this.eventHandlers.get(event);
            handlers.forEach(handler => handler(data));
          }
        });
        // 设置连接超时
        setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('WebSocket连接超时'));
          }
        }, 10000);
      } catch (error) {
        console.error('WebSocket连接失败:', error);
        reject(error);
      }
    });
  }

  /**
   * 断开WebSocket连接
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.eventHandlers.clear();
    }
  }

  /**
   * 发送消息
   * @param {string} event - 事件名
   * @param {Object} data - 消息数据
   * @returns {Promise} 发送结果
   */
  emit(event, data) {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.isConnected) {
        reject(new Error('WebSocket未连接'));
        return;
      }

      try {
        this.socket.emit(event, data, (response) => {
          if (response && response.error) {
            reject(response.error);
          } else {
            resolve(response);
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 监听事件
   * @param {string} event - 事件名
   * @param {Function} handler - 事件处理函数
   */
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  /**
   * 移除事件监听
   * @param {string} event - 事件名
   * @param {Function} handler - 事件处理函数
   */
  off(event, handler) {
    if (this.eventHandlers.has(event)) {
      const handlers = this.eventHandlers.get(event);
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * 发送聊天消息
   * @param {Object} data - 消息数据
   * @returns {Promise} 发送结果
   */
  sendChatMessage(data) {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.isConnected) {
        reject(new Error('WebSocket未连接'));
        return;
      }
      try {
        // 监听发送成功事件
        const successHandler = (response) => {
          this.off('send_chat_msg_success', successHandler);
          // 处理发送成功响应
          resolve({ message: { id: response.messageId, ...data, from_user_id: localStorage.getItem('id') || 1, send_time: new Date().toISOString() } });
        };
        // 监听错误事件
        const errorHandler = (error) => {
          this.off('error', errorHandler);
          reject(error);
        };
        // 添加事件监听
        this.on('send_chat_msg_success', successHandler);//监听发送成功事件
        this.on('error', errorHandler);//监听错误事件
        // 发送消息
        this.socket.emit('send_chat_msg', data);
        // 设置超时
        setTimeout(() => {
          this.off('send_chat_msg_success', successHandler);// 移除发送成功事件监听
          this.off('error', errorHandler);// 移除错误事件监听
          reject(new Error('发送消息超时'));
        }, 5000);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 标记消息已读
   * @param {Object} data - 标记数据
   * @returns {Promise} 标记结果
   */
  markMessageRead(data) {
    return this.emit('mark_msg_read', data);
  }

  /**
   * 获取聊天会话列表
   * @param {Object} params - 查询参数
   * @returns {Promise} 会话列表
   */
  getChatSessions(params) {
    return new Promise((resolve, reject) => {
      const handler = (data) => {
        this.off('chat_sessions', handler);
        clearTimeout(timeout);
        resolve(data);
      };
      //异常捕获
      const errorHandler = (error) => {
        this.off('error', errorHandler);
        clearTimeout(timeout);
        reject(error);
      };
      this.on('chat_sessions', handler);
      this.on('error', errorHandler);
      this.emit('get_chat_sessions', params);
      // 设置超时
      const timeout = setTimeout(() => {
        this.off('chat_sessions', handler);
        this.off('error', errorHandler);
        reject(new Error('获取聊天会话超时'));
      }, 5000);
    });
  }

  /**
   * 获取聊天历史记录
   * @param {Object} params - 查询参数
   * @param {string} params.to_user_id - 对方用户ID
   * @param {string} params.house_id - 房源ID
   * @param {number} params.page - 页码
   * @param {number} params.pageSize - 每页大小
   * @returns {Promise} 聊天历史记录
   */
  getChatHistory(params) {
    return new Promise((resolve, reject) => {
      const handler = (data) => {
        this.off('chat_history', handler);
        clearTimeout(timeout);
        resolve(data);
      };
      const errorHandler = (error) => {
        this.off('error', errorHandler);
        clearTimeout(timeout);
        reject(error);
      };
      this.on('chat_history', handler);// 监听聊天历史记录事件
      this.on('error', errorHandler);// 监听错误事件
      this.emit('get_chat_history', params);// 发送获取聊天历史记录请求
      // 设置超时
      const timeout = setTimeout(() => {
        this.off('chat_history', handler);
        this.off('error', errorHandler);
        reject(new Error('获取聊天历史超时'));
      }, 5000);
    });
  }

  /**
   * 获取系统通知列表
   * @param {Object} params - 查询参数
   * @returns {Promise} 通知列表
   */
  getSystemNotifications(params) {
    return new Promise((resolve, reject) => {
      const handler = (data) => {
        this.off('sys_notices', handler);
        clearTimeout(timeout);
        resolve(data);
      };

      const errorHandler = (error) => {
        this.off('error', errorHandler);
        clearTimeout(timeout);
        reject(error);
      };

      this.on('sys_notices', handler);
      this.on('error', errorHandler);
      this.emit('get_sys_notices', params);

      // 设置超时
      const timeout = setTimeout(() => {
        this.off('sys_notices', handler);
        this.off('error', errorHandler);
        reject(new Error('获取系统通知超时'));
      }, 5000);
    });
  }

  /**
   * 标记系统通知已读
   * @param {Object} data - 标记数据
   * @returns {Promise} 标记结果
   */
  markSystemNotificationRead(data) {
    return this.emit('mark_sys_notice_read', data);
  }
}

// 导出单例
export default new SocketService();
