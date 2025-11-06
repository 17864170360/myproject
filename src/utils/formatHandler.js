/**
 * 格式处理工具类
 * 用于处理文本格式的解析和转换
 */
class FormatHandler {
  constructor() {
    this.formatMap = {
      bold: { tag: 'strong', style: null },
      italic: { tag: 'em', style: null },
      underline: { tag: 'u', style: null },
      strikeThrough: { tag: 's', style: null },
      color: { tag: 'span', style: 'color' },
      fontSize: { tag: 'span', style: 'font-size' },
      textAlign: { tag: 'p', style: 'text-align' },
      heading: { tag: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], style: null }
    }
  }
  
  /**
   * 解析选区格式
   * @param {Selection} selection - 选区对象
   */
  parseSelectionFormat(selection) {
    if (!selection.rangeCount) return {}
    
    const range = selection.getRangeAt(0)
    const commonAncestor = range.commonAncestorContainer
    const element = commonAncestor.nodeType === 1 ? commonAncestor : commonAncestor.parentNode
    
    const format = {}
    
    // 检查基础格式
    const baseFormats = ['bold', 'italic', 'underline', 'strikeThrough']
    baseFormats.forEach(fmt => {
      format[fmt] = document.queryCommandState(fmt)
    })
    
    // 检查颜色
    const color = document.queryCommandValue('foreColor')
    if (color) {
      format.color = color
    }
    
    // 检查字体大小
    const fontSize = document.queryCommandValue('fontSize')
    if (fontSize) {
      format.fontSize = fontSize
    }
    
    // 检查对齐方式
    const textAlign = this.getComputedStyle(element, 'text-align')
    if (textAlign) {
      format.textAlign = textAlign
    }
    
    // 检查标题
    let heading = ''
    let current = element
    while (current && current.tagName) {
      if (/^H[1-6]$/.test(current.tagName)) {
        heading = current.tagName.toLowerCase()
        break
      }
      current = current.parentNode
    }
    if (heading) {
      format.heading = heading
    }
    
    return format
  }
  
  /**
   * 获取计算样式
   * @param {Element} element - DOM元素
   * @param {string} property - 样式属性
   */
  getComputedStyle(element, property) {
    const computedStyle = window.getComputedStyle(element)
    return computedStyle.getPropertyValue(property)
  }
  
  /**
   * 应用格式到选区
   * @param {Object} format - 格式信息
   */
  applyFormat(format) {
    // 应用基础格式
    const baseFormats = ['bold', 'italic', 'underline', 'strikeThrough']
    baseFormats.forEach(fmt => {
      if (format[fmt]) {
        document.execCommand(fmt, false, null)
      } else {
        document.execCommand(fmt, false, null)
      }
    })
    
    // 应用颜色
    if (format.color) {
      document.execCommand('foreColor', false, format.color)
    }
    
    // 应用字体大小
    if (format.fontSize) {
      document.execCommand('fontSize', false, format.fontSize)
    }
    
    // 应用对齐方式
    if (format.textAlign) {
      document.execCommand('justify' + format.textAlign.charAt(0).toUpperCase() + format.textAlign.slice(1), false, null)
    }
    
    // 应用标题
    if (format.heading) {
      document.execCommand('formatBlock', false, `<${format.heading}>`)
    }
  }
  
  /**
   * 转换HTML为纯文本
   * @param {string} html - HTML内容
   */
  htmlToPlainText(html) {
    const temp = document.createElement('div')
    temp.innerHTML = html
    return temp.textContent || temp.innerText || ''
  }
  
  /**
   * 转换纯文本为HTML
   * @param {string} text - 纯文本内容
   */
  plainTextToHtml(text) {
    const temp = document.createElement('div')
    temp.textContent = text
    return temp.innerHTML
  }
  
  /**
   * 清理HTML格式
   * @param {string} html - HTML内容
   */
  cleanHtml(html) {
    const temp = document.createElement('div')
    temp.innerHTML = html
    
    // 移除所有脚本
    const scripts = temp.getElementsByTagName('script')
    while (scripts.length > 0) {
      scripts[0].remove()
    }
    
    // 移除所有样式
    const styles = temp.getElementsByTagName('style')
    while (styles.length > 0) {
      styles[0].remove()
    }
    
    // 移除所有事件属性
    const elements = temp.getElementsByTagName('*')
    for (let i = 0; i < elements.length; i++) {
      const element = elements[i]
      const attributes = [...element.attributes]
      attributes.forEach(attr => {
        if (attr.name.startsWith('on')) {
          element.removeAttribute(attr.name)
        }
      })
    }
    
    return temp.innerHTML
  }
  
  /**
   * 折叠HTML内容
   * @param {string} html - HTML内容
   * @param {number} maxLength - 最大长度
   */
  collapseHtml(html, maxLength = 100) {
    const plainText = this.htmlToPlainText(html)
    if (plainText.length <= maxLength) {
      return html
    }
    
    const collapsedText = plainText.substring(0, maxLength) + '...'
    return `<div>${collapsedText}</div>`
  }
  
  /**
   * 展开HTML内容
   * @param {string} html - HTML内容
   */
  expandHtml(html) {
    // 简单实现，实际需要根据折叠标记处理
    return html
  }
  
  /**
   * 转换HTML为Markdown
   * @param {string} html - HTML内容
   */
  htmlToMarkdown(html) {
    const temp = document.createElement('div')
    temp.innerHTML = html
    
    // 简单转换实现
    let markdown = ''
    
    // 处理标题
    const headings = temp.querySelectorAll('h1, h2, h3, h4, h5, h6')
    headings.forEach(heading => {
      const level = heading.tagName.charAt(1)
      markdown += `${'#'.repeat(level)} ${heading.textContent}\n\n`
    })
    
    // 处理段落
    const paragraphs = temp.querySelectorAll('p')
    paragraphs.forEach(p => {
      markdown += `${p.textContent}\n\n`
    })
    
    // 处理列表
    const uls = temp.querySelectorAll('ul')
    uls.forEach(ul => {
      const lis = ul.querySelectorAll('li')
      lis.forEach(li => {
        markdown += `- ${li.textContent}\n`
      })
      markdown += '\n'
    })
    
    const ols = temp.querySelectorAll('ol')
    ols.forEach(ol => {
      const lis = ol.querySelectorAll('li')
      lis.forEach((li, index) => {
        markdown += `${index + 1}. ${li.textContent}\n`
      })
      markdown += '\n'
    })
    
    // 处理粗体和斜体
    const strongs = temp.querySelectorAll('strong, b')
    strongs.forEach(strong => {
      strong.outerHTML = `**${strong.textContent}**`
    })
    
    const ems = temp.querySelectorAll('em, i')
    ems.forEach(em => {
      em.outerHTML = `*${em.textContent}*`
    })
    
    return markdown.trim()
  }
  
  /**
   * 转换Markdown为HTML
   * @param {string} markdown - Markdown内容
   */
  markdownToHtml(markdown) {
    // 简单转换实现
    let html = markdown
    
    // 处理标题
    html = html.replace(/^(#{1,6})\s+(.+)$/gm, (match, hashes, text) => {
      const level = hashes.length
      return `<h${level}>${text}</h${level}>`
    })
    
    // 处理粗体和斜体
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')
    
    // 处理列表
    html = html.replace(/^-\s+(.+)$/gm, '<li>$1</li>')
    html = html.replace(/^(\d+)\.\s+(.+)$/gm, '<li>$2</li>')
    html = html.replace(/(<li>.+?<\/li>)+/g, '<ul>$&</ul>')
    
    // 处理段落
    html = html.replace(/^(?!<h|<ul|<ol|<li).+$/gm, '<p>$&</p>')
    
    return html
  }
}

// 创建单例实例
const formatHandler = new FormatHandler()

export default formatHandler