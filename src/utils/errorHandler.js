/**
 * 异常处理工具类
 * 用于处理编辑器的各种异常场景
 */
class ErrorHandler {
  constructor() {
    this.errorListeners = []
    this.errorLog = []
    this.maxLogSize = 100
  }
  
  /**
   * 注册错误监听器
   * @param {Function} listener - 错误监听器
   */
  registerListener(listener) {
    this.errorListeners.push(listener)
  }
  
  /**
   * 移除错误监听器
   * @param {Function} listener - 错误监听器
   */
  removeListener(listener) {
    this.errorListeners = this.errorListeners.filter(l => l !== listener)
  }
  
  /**
   * 触发错误事件
   * @param {Object} error - 错误对象
   */
  triggerError(error) {
    // 记录错误日志
    this.logError(error)
    
    // 通知所有监听器
    this.errorListeners.forEach(listener => {
      try {
        listener(error)
      } catch (e) {
        console.error('错误监听器执行失败:', e)
      }
    })
  }
  
  /**
   * 记录错误日志
   * @param {Object} error - 错误对象
   */
  logError(error) {
    const errorEntry = {
      type: error.type || 'unknown',
      message: error.message || '未知错误',
      stack: error.stack || '',
      timestamp: Date.now(),
      context: error.context || {}
    }
    
    this.errorLog.push(errorEntry)
    
    // 限制日志大小
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog.shift()
    }
    
    console.error('编辑器错误:', errorEntry)
  }
  
  /**
   * 处理选区丢失异常
   * @param {Object} context - 上下文信息
   */
  handleSelectionLoss(context) {
    const error = {
      type: 'selection_loss',
      message: '选区丢失',
      context: context
    }
    this.triggerError(error)
    
    // 尝试恢复选区
    try {
      if (context.lastSelection) {
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(context.lastSelection)
        return true
      }
    } catch (e) {
      console.error('恢复选区失败:', e)
    }
    
    return false
  }
  
  /**
   * 处理格式冲突异常
   * @param {Object} context - 上下文信息
   */
  handleFormatConflict(context) {
    const error = {
      type: 'format_conflict',
      message: '格式冲突',
      context: context
    }
    this.triggerError(error)
    
    // 尝试解决冲突
    try {
      // 简单的冲突解决策略：使用最后修改的格式
      if (context.newFormat && context.element) {
        // 移除所有格式
        this.clearFormatting(context.element)
        // 应用新格式
        this.applyFormatting(context.element, context.newFormat)
        return true
      }
    } catch (e) {
      console.error('解决格式冲突失败:', e)
    }
    
    return false
  }
  
  /**
   * 处理图片上传失败异常
   * @param {Object} context - 上下文信息
   */
  handleImageUploadError(context) {
    const error = {
      type: 'image_upload_error',
      message: '图片上传失败',
      context: context
    }
    this.triggerError(error)
    
    // 尝试恢复
    try {
      if (context.tempImage) {
        // 移除临时图片
        context.tempImage.remove()
      }
      
      // 显示错误提示
      this.showNotification('图片上传失败，请重试', 'error')
      return true
    } catch (e) {
      console.error('处理图片上传失败异常:', e)
    }
    
    return false
  }
  
  /**
   * 处理大文本性能异常
   * @param {Object} context - 上下文信息
   */
  handleLargeTextPerformance(context) {
    const error = {
      type: 'large_text_performance',
      message: '大文本性能问题',
      context: context
    }
    this.triggerError(error)
    
    // 尝试优化
    try {
      // 建议用户分块编辑
      this.showNotification('文档过大，建议分块编辑以提高性能', 'warning')
      return true
    } catch (e) {
      console.error('处理大文本性能异常:', e)
    }
    
    return false
  }
  
  /**
   * 清理格式
   * @param {Element} element - 要清理格式的元素
   */
  clearFormatting(element) {
    // 移除所有样式
    element.removeAttribute('style')
    
    // 移除所有格式标签
    const formatTags = ['b', 'i', 'u', 's', 'strong', 'em', 'span']
    formatTags.forEach(tag => {
      const children = element.getElementsByTagName(tag)
      while (children.length > 0) {
        const child = children[0]
        const parent = child.parentNode
        while (child.firstChild) {
          parent.insertBefore(child.firstChild, child)
        }
        parent.removeChild(child)
      }
    })
  }
  
  /**
   * 应用格式
   * @param {Element} element - 要应用格式的元素
   * @param {Object} format - 格式信息
   */
  applyFormatting(element, format) {
    if (format.bold) {
      const strong = document.createElement('strong')
      while (element.firstChild) {
        strong.appendChild(element.firstChild)
      }
      element.appendChild(strong)
    }
    
    if (format.italic) {
      const em = document.createElement('em')
      while (element.firstChild) {
        em.appendChild(element.firstChild)
      }
      element.appendChild(em)
    }
    
    if (format.underline) {
      const u = document.createElement('u')
      while (element.firstChild) {
        u.appendChild(element.firstChild)
      }
      element.appendChild(u)
    }
    
    if (format.color) {
      element.style.color = format.color
    }
    
    if (format.fontSize) {
      element.style.fontSize = format.fontSize
    }
  }
  
  /**
   * 显示通知
   * @param {string} message - 消息内容
   * @param {string} type - 消息类型
   */
  showNotification(message, type = 'info') {
    // 这里可以替换为项目的通知组件
    console.log(`${type.toUpperCase()}: ${message}`)
  }
  
  /**
   * 获取错误日志
   */
  getErrorLog() {
    return [...this.errorLog]
  }
  
  /**
   * 清空错误日志
   */
  clearErrorLog() {
    this.errorLog = []
  }
}

// 创建单例实例
const errorHandler = new ErrorHandler()

export default errorHandler