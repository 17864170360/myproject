<template>
  <div class="rich-editor-container">
    <!-- 工具栏 -->
    <div class="editor-toolbar">
      <!-- 基础格式 -->
      <div class="toolbar-group">
        <button v-ripple @click="format('bold')" :class="{ active: isFormatActive('bold') }">
          <i class="el-icon-bold"></i>
        </button>
        <button v-ripple @click="format('italic')" :class="{ active: isFormatActive('italic') }">
          <i class="el-icon-italic"></i>
        </button>
        <button v-ripple @click="format('underline')" :class="{ active: isFormatActive('underline') }">
          <i class="el-icon-underline"></i>
        </button>
        <button v-ripple @click="format('strikeThrough')" :class="{ active: isFormatActive('strikeThrough') }">
          <i class="el-icon-delete"></i>
        </button>
      </div>
      
      <!-- 标题 -->
      <div class="toolbar-group">
        <select v-ripple @change="setHeading($event.target.value)">
          <option value="">正文</option>
          <option value="h1">标题1</option>
          <option value="h2">标题2</option>
          <option value="h3">标题3</option>
          <option value="h4">标题4</option>
          <option value="h5">标题5</option>
          <option value="h6">标题6</option>
        </select>
      </div>
      
      <!-- 列表 -->
      <div class="toolbar-group">
        <button v-ripple @click="insertUnorderedList">
          <i class="el-icon-list"></i>
        </button>
        <button v-ripple @click="insertOrderedList">
          <i class="el-icon-s-order"></i>
        </button>
      </div>
      
      <!-- 对齐方式 -->
      <div class="toolbar-group">
        <button v-ripple @click="format('justifyLeft')">
          <i class="el-icon-caret-left"></i>
        </button>
        <button v-ripple @click="format('justifyCenter')">
          <i class="el-icon-caret-right"></i>
        </button>
        <button v-ripple @click="format('justifyRight')">
          <i class="el-icon-caret-bottom"></i>
        </button>
      </div>
      
      <!-- 链接和图片 -->
      <div class="toolbar-group">
        <button v-ripple @click="insertLink">
          <i class="el-icon-link"></i>
        </button>
        <button v-ripple @click="insertImage">
          <i class="el-icon-picture"></i>
        </button>
      </div>
      
      <!-- 表格 -->
      <div class="toolbar-group">
        <button v-ripple @click="insertTable">
          <i class="el-icon-menu"></i>
        </button>
      </div>
      
      <!-- 代码块 -->
      <div class="toolbar-group">
        <button v-ripple @click="insertCodeBlock">
          <i class="el-icon-document"></i>
        </button>
      </div>
      
      <!-- 撤销/重做 -->
      <div class="toolbar-group">
        <button v-ripple @click="undo" :disabled="!canUndo">
          <i class="el-icon-back"></i>
        </button>
        <button v-ripple @click="redo" :disabled="!canRedo">
          <i class="el-icon-right"></i>
        </button>
      </div>
      
      <!-- 格式刷 -->
      <div class="toolbar-group">
        <button v-ripple @click="toggleFormatPainter" :class="{ active: formatPainterActive }">
          <i class="el-icon-brush"></i>
        </button>
      </div>
      
      <!-- 导出 -->
      <div class="toolbar-group">
        <button v-ripple @click="exportHTML">
          <i class="el-icon-download"></i> HTML
        </button>
        <button v-ripple @click="exportPlainText">
          <i class="el-icon-download"></i> 纯文本
        </button>
      </div>
    </div>
    
    <!-- 编辑区域 -->
    <div 
      ref="editor" 
      class="editor-content"
      contenteditable
      @input="handleInput"
      @keydown="handleKeydown"
      @mouseup="handleMouseUp"
      @focus="handleFocus"
      @blur="handleBlur"
    ></div>
    
    <!-- 状态栏 -->
    <div class="editor-status">
      <span>字数: {{ wordCount }}</span>
      <span>行数: {{ lineCount }}</span>
      <span v-if="currentUser">当前用户: {{ currentUser.name }}</span>
    </div>
    
    <!-- 浮动工具栏 -->
    <div 
      v-if="showFloatingToolbar" 
      class="floating-toolbar"
      :style="floatingToolbarStyle"
    >
      <button v-ripple @click="format('bold')" :class="{ active: isFormatActive('bold') }">
        <i class="el-icon-bold"></i>
      </button>
      <button v-ripple @click="format('italic')" :class="{ active: isFormatActive('italic') }">
        <i class="el-icon-italic"></i>
      </button>
      <button v-ripple @click="format('underline')" :class="{ active: isFormatActive('underline') }">
        <i class="el-icon-underline"></i>
      </button>
      <button v-ripple @click="insertLink">
        <i class="el-icon-link"></i>
      </button>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import webSocketService from '@/utils/websocket'

export default {
  name: 'RichEditor',
  data() {
    return {
      showFloatingToolbar: false,
      floatingToolbarStyle: {},
      formatPainterActive: false,
      copiedFormat: null,
      wordCount: 0,
      lineCount: 0,
      editorId: Date.now()
    };
  },
  computed: {
    ...mapState('editor', [
      'content',
      'history',
      'historyIndex',
      'maxHistory',
      'currentUser',
      'onlineUsers'
    ]),
    canUndo() {
      return this.historyIndex > 0;
    },
    canRedo() {
      return this.historyIndex < this.history.length - 1;
    }
  },
  mounted() {
    // 初始化编辑器
    this.initEditor();
    // 初始化用户
    this.initUser().then(user => {
      // 初始化WebSocket连接
      this.initWebSocket();
    });
    // 监听选区变化
    document.addEventListener('selectionchange', this.handleSelectionChange);
  },
  beforeDestroy() {
    document.removeEventListener('selectionchange', this.handleSelectionChange);
    webSocketService.close();
  },
  methods: {
    ...mapActions('editor', [
      'initUser',
      'saveHistory',
      'handleRemoteChange'
    ]),
    initEditor() {
      // 设置默认内容
      this.$refs.editor.innerHTML = '<p>开始编辑...</p>';
      // 保存初始状态
      this.saveHistory(this.$refs.editor.innerHTML);
    },
    
    initWebSocket() {
      // 连接WebSocket服务器
      webSocketService.connect();
      
      // 订阅消息
      webSocketService.subscribe((data) => {
        this.handleRemoteChange(data);
      });
    },
    
    handleInput(e) {
      const content = this.$refs.editor.innerHTML;
      this.updateStats();
      this.saveHistory(content);
      this.broadcastChange(content);
    },
    
    handleKeydown(e) {
      // 处理快捷键
      if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
          case 'b':
            e.preventDefault();
            this.format('bold');
            break;
          case 'i':
            e.preventDefault();
            this.format('italic');
            break;
          case 'u':
            e.preventDefault();
            this.format('underline');
            break;
          case 'z':
            e.preventDefault();
            if (e.shiftKey) {
              this.redo();
            } else {
              this.undo();
            }
            break;
        }
      }
    },
    
    handleMouseUp() {
      this.handleSelectionChange();
    },
    
    handleFocus() {
      this.handleSelectionChange();
    },
    
    handleBlur() {
      setTimeout(() => {
        if (!document.activeElement.closest('.rich-editor-container')) {
          this.showFloatingToolbar = false;
        }
      }, 100);
    },
    
    handleSelectionChange() {
      const selection = window.getSelection();
      if (!selection.rangeCount) {
        this.showFloatingToolbar = false;
        return;
      }
      
      const range = selection.getRangeAt(0);
      const editor = this.$refs.editor;
      
      // 检查选区是否在编辑器内
      if (!editor.contains(range.commonAncestorContainer)) {
        this.showFloatingToolbar = false;
        return;
      }
      
      // 检查是否有选中内容
      if (range.collapsed) {
        this.showFloatingToolbar = false;
        return;
      }
      
      // 计算浮动工具栏位置
      const rect = range.getBoundingClientRect();
      this.floatingToolbarStyle = {
        left: `${rect.left + rect.width / 2}px`,
        top: `${rect.top - 50}px`
      };
      this.showFloatingToolbar = true;
    },
    
    format(command, value = null) {
      document.execCommand(command, false, value);
      this.$refs.editor.focus();
      this.saveHistory();
      this.broadcastChange();
    },
    
    isFormatActive(command) {
      return document.queryCommandState(command);
    },
    
    setHeading(level) {
      if (!level) {
        this.format('formatBlock', '<p>');
      } else {
        this.format('formatBlock', `<${level}>`);
      }
      this.saveHistory();
      this.broadcastChange();
    },
    
    insertUnorderedList() {
      this.format('insertUnorderedList');
    },
    
    insertOrderedList() {
      this.format('insertOrderedList');
    },
    
    insertLink() {
      const url = prompt('请输入链接地址:');
      if (url) {
        this.format('createLink', url);
      }
    },
    
    insertImage() {
      const url = prompt('请输入图片URL:');
      if (url) {
        this.format('insertImage', url);
      }
    },
    
    insertTable() {
      const rows = parseInt(prompt('行数:')) || 2;
      const cols = parseInt(prompt('列数:')) || 2;
      
      let tableHTML = '<table border="1" cellpadding="5" cellspacing="0">';
      for (let i = 0; i < rows; i++) {
        tableHTML += '<tr>';
        for (let j = 0; j < cols; j++) {
          tableHTML += '<td>单元格</td>';
        }
        tableHTML += '</tr>';
      }
      tableHTML += '</table>';
      
      this.insertHTML(tableHTML);
    },
    
    insertCodeBlock() {
      const code = prompt('请输入代码:');
      if (code) {
        const codeHTML = `<pre><code>${code}</code></pre>`;
        this.insertHTML(codeHTML);
      }
    },
    
    insertHTML(html) {
      document.execCommand('insertHTML', false, html);
      this.saveHistory();
      this.broadcastChange();
    },
    
    undo() {
      if (this.canUndo) {
        this.historyIndex--;
        this.restoreHistory();
      }
    },
    
    redo() {
      if (this.canRedo) {
        this.historyIndex++;
        this.restoreHistory();
      }
    },
    
    saveHistory(content) {
      this.$store.dispatch('editor/saveHistory', content);
    },
    
    restoreHistory() {
      const state = this.history[this.historyIndex];
      if (state) {
        this.$refs.editor.innerHTML = state.content;
        this.updateStats();
      }
    },
    
    toggleFormatPainter() {
      this.formatPainterActive = !this.formatPainterActive;
      if (this.formatPainterActive) {
        // 复制当前格式
        this.copiedFormat = this.getCurrentFormat();
      } else {
        // 应用格式
        if (this.copiedFormat) {
          this.applyFormat(this.copiedFormat);
          this.copiedFormat = null;
        }
      }
    },
    
    getCurrentFormat() {
      const format = {};
      const commands = ['bold', 'italic', 'underline', 'strikeThrough', 'justifyLeft', 'justifyCenter', 'justifyRight'];
      commands.forEach(cmd => {
        format[cmd] = this.isFormatActive(cmd);
      });
      return format;
    },
    
    applyFormat(format) {
      Object.keys(format).forEach(cmd => {
        if (format[cmd]) {
          this.format(cmd);
        }
      });
    },
    
    updateStats() {
      const content = this.$refs.editor.textContent;
      this.wordCount = content.trim().length;
      this.lineCount = this.$refs.editor.getElementsByTagName('p').length;
    },
    
    broadcastChange(content) {
      const data = {
        editorId: this.editorId,
        content: content,
        user: this.currentUser,
        timestamp: Date.now()
      };
      webSocketService.send(data);
    },
    
    handleRemoteChange(data) {
      // 处理远程修改
      if (data.editorId !== this.editorId) {
        this.$store.dispatch('editor/handleRemoteChange', data);
        this.$refs.editor.innerHTML = data.content;
        this.updateStats();
        // 显示修改者信息
        this.$message.info(`${data.user.name} 正在编辑文档`);
      }
    },
    
    exportHTML() {
      const content = this.$refs.editor.innerHTML;
      this.downloadFile(content, 'document.html', 'text/html');
    },
    
    exportPlainText() {
      const content = this.$refs.editor.textContent;
      this.downloadFile(content, 'document.txt', 'text/plain');
    },
    
    downloadFile(content, filename, type) {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    
    getRandomColor() {
      const letters = '0123456789ABCDEF';
      let color = '#';
      for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
      }
      return color;
    }
  }
};
</script>

<style scoped>
.rich-editor-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border: 1px solid #e6e6e6;
  border-radius: 4px;
  overflow: hidden;
}

.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e6e6e6;
}

.toolbar-group {
  display: flex;
  gap: 5px;
  align-items: center;
}

.toolbar-group button {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  background-color: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.toolbar-group button:hover {
  background-color: #ecf5ff;
  border-color: #c6e2ff;
}

.toolbar-group button.active {
  background-color: #409eff;
  color: #fff;
  border-color: #409eff;
}

.toolbar-group button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.toolbar-group select {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  cursor: pointer;
}

.editor-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  font-size: 16px;
  line-height: 1.6;
  min-height: 500px;
}

.editor-content:focus {
  outline: none;
}

.editor-content p {
  margin: 0 0 1em 0;
}

.editor-content h1 {
  font-size: 2em;
  font-weight: bold;
  margin: 0.67em 0;
}

.editor-content h2 {
  font-size: 1.5em;
  font-weight: bold;
  margin: 0.83em 0;
}

.editor-content h3 {
  font-size: 1.17em;
  font-weight: bold;
  margin: 1em 0;
}

.editor-content h4 {
  font-size: 1em;
  font-weight: bold;
  margin: 1.33em 0;
}

.editor-content h5 {
  font-size: 0.83em;
  font-weight: bold;
  margin: 1.67em 0;
}

.editor-content h6 {
  font-size: 0.67em;
  font-weight: bold;
  margin: 2.33em 0;
}

.editor-content ul, .editor-content ol {
  margin: 1em 0;
  padding-left: 40px;
}

.editor-content table {
  border-collapse: collapse;
  margin: 1em 0;
}

.editor-content table td, .editor-content table th {
  border: 1px solid #ddd;
  padding: 8px;
}

.editor-content pre {
  background-color: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
}

.editor-content code {
  background-color: #f5f7fa;
  padding: 2px 4px;
  border-radius: 4px;
  font-family: monospace;
}

.editor-status {
  padding: 10px;
  background-color: #f5f7fa;
  border-top: 1px solid #e6e6e6;
  font-size: 14px;
  color: #606266;
  display: flex;
  gap: 20px;
}

.floating-toolbar {
  position: fixed;
  display: flex;
  gap: 5px;
  padding: 8px;
  background-color: rgba(255, 255, 255, 0.95);
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  transform: translateX(-50%);
}

.floating-toolbar button {
  padding: 6px 10px;
  border: 1px solid #dcdfe6;
  background-color: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.floating-toolbar button:hover {
  background-color: #ecf5ff;
  border-color: #c6e2ff;
}

.floating-toolbar button.active {
  background-color: #409eff;
  color: #fff;
  border-color: #409eff;
}
</style>