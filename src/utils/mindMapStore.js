// 自定义状态管理系统 - 思维导图数据管理

class MindMapStore {
  constructor() {
    this.state = {
      mindMapData: {
        id: 'root',
        text: '中心主题',
        children: [],
        expanded: true,
        x: 0,
        y: 0,
        width: 200,
        height: 60,
        style: {
          backgroundColor: '#ffffff',
          borderColor: '#409EFF',
          textColor: '#303133',
          fontSize: 16,
          fontWeight: 'bold'
        }
      },
      selectedNodes: [],
      theme: 'light', // light, dark, business, tech
      canvas: {
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        width: window.innerWidth,
        height: window.innerHeight
      },
      connectionStyle: {
        color: '#909399',
        thickness: 2,
        type: 'bezier' // bezier, straight
      }
    };
    
    this.listeners = [];
    this.loadFromLocalStorage();
  }

  // 订阅状态变化
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // 更新状态
  updateState(newState) {
    this.state = { ...this.state, ...newState };
    this.notifyListeners();
    this.saveToLocalStorage();
  }

  // 通知所有订阅者
  notifyListeners() {
    this.listeners.forEach(listener => listener(this.state));
  }

  // 保存到本地存储
  saveToLocalStorage() {
    try {
      localStorage.setItem('mindMapData', JSON.stringify(this.state.mindMapData));
      localStorage.setItem('mindMapTheme', this.state.theme);
      localStorage.setItem('mindMapConnectionStyle', JSON.stringify(this.state.connectionStyle));
    } catch (e) {
      console.error('Failed to save mind map data:', e);
    }
  }

  // 从本地存储加载
  loadFromLocalStorage() {
    try {
      const savedData = localStorage.getItem('mindMapData');
      const savedTheme = localStorage.getItem('mindMapTheme');
      const savedConnectionStyle = localStorage.getItem('mindMapConnectionStyle');

      if (savedData) {
        this.state.mindMapData = JSON.parse(savedData);
      }
      if (savedTheme) {
        this.state.theme = savedTheme;
      }
      if (savedConnectionStyle) {
        this.state.connectionStyle = JSON.parse(savedConnectionStyle);
      }
    } catch (e) {
      console.error('Failed to load mind map data:', e);
    }
  }

  // 清空思维导图
  clearMindMap() {
    this.updateState({
      mindMapData: {
        id: 'root',
        text: '中心主题',
        children: [],
        expanded: true,
        x: 0,
        y: 0,
        width: 200,
        height: 60,
        style: {
          backgroundColor: '#ffffff',
          borderColor: '#409EFF',
          textColor: '#303133',
          fontSize: 16,
          fontWeight: 'bold'
        }
      },
      selectedNodes: []
    });
  }

  // 导入思维导图数据
  importMindMap(data) {
    this.updateState({
      mindMapData: data,
      selectedNodes: []
    });
  }

  // 导出思维导图数据
  exportMindMap() {
    return JSON.stringify(this.state.mindMapData, null, 2);
  }

  // 添加节点
  addNode(parentId, position = 'right') {
    const newNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: '新节点',
      children: [],
      expanded: true,
      x: 0,
      y: 0,
      width: 150,
      height: 50,
      style: {
        backgroundColor: '#ffffff',
        borderColor: '#67C23A',
        textColor: '#303133',
        fontSize: 14,
        fontWeight: 'normal'
      }
    };

    const parentNode = this.findNodeById(parentId, this.state.mindMapData);
    if (parentNode) {
      parentNode.children.push(newNode);
      this.updateState({ mindMapData: { ...this.state.mindMapData } });
      return newNode;
    }
    return null;
  }

  // 删除节点
  deleteNode(nodeId) {
    if (nodeId === 'root') return false;

    const parentNode = this.findParentNode(nodeId, this.state.mindMapData);
    if (parentNode) {
      parentNode.children = parentNode.children.filter(node => node.id !== nodeId);
      this.updateState({
        mindMapData: { ...this.state.mindMapData },
        selectedNodes: this.state.selectedNodes.filter(id => id !== nodeId)
      });
      return true;
    }
    return false;
  }

  // 批量删除节点
  batchDeleteNodes(nodeIds) {
    nodeIds.forEach(nodeId => this.deleteNode(nodeId));
  }

  // 合并节点
  mergeNodes(nodeIds) {
    if (nodeIds.length < 2) return false;

    const firstNode = this.findNodeById(nodeIds[0], this.state.mindMapData);
    if (!firstNode) return false;

    const mergedText = nodeIds
      .map(id => {
        const node = this.findNodeById(id, this.state.mindMapData);
        return node ? node.text : '';
      })
      .filter(text => text)
      .join('\n');

    firstNode.text = mergedText;

    // 删除其他节点
    nodeIds.slice(1).forEach(nodeId => this.deleteNode(nodeId));

    this.updateState({
      mindMapData: { ...this.state.mindMapData },
      selectedNodes: [nodeIds[0]]
    });

    return true;
  }

  // 拆分节点
  splitNode(nodeId, separator = '\n') {
    const node = this.findNodeById(nodeId, this.state.mindMapData);
    if (!node) return false;

    const texts = node.text.split(separator).filter(text => text.trim());
    if (texts.length <= 1) return false;

    // 保留第一个文本，其余创建为子节点
    node.text = texts[0].trim();
    
    texts.slice(1).forEach(text => {
      const newNode = {
        id: `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        text: text.trim(),
        children: [],
        expanded: true,
        x: 0,
        y: 0,
        width: 150,
        height: 50,
        style: { ...node.style }
      };
      node.children.push(newNode);
    });

    this.updateState({ mindMapData: { ...this.state.mindMapData } });
    return true;
  }

  // 查找节点
  findNodeById(nodeId, currentNode = this.state.mindMapData) {
    if (currentNode.id === nodeId) return currentNode;
    
    for (const child of currentNode.children) {
      const found = this.findNodeById(nodeId, child);
      if (found) return found;
    }
    
    return null;
  }

  // 查找父节点
  findParentNode(nodeId, currentNode = this.state.mindMapData, parent = null) {
    if (currentNode.id === nodeId) return parent;
    
    for (const child of currentNode.children) {
      const found = this.findParentNode(nodeId, child, currentNode);
      if (found) return found;
    }
    
    return null;
  }

  // 更新节点文本
  updateNodeText(nodeId, text) {
    const node = this.findNodeById(nodeId);
    if (node) {
      node.text = text;
      this.updateState({ mindMapData: { ...this.state.mindMapData } });
      return true;
    }
    return false;
  }

  // 更新节点样式
  updateNodeStyle(nodeId, style) {
    const node = this.findNodeById(nodeId);
    if (node) {
      node.style = { ...node.style, ...style };
      this.updateState({ mindMapData: { ...this.state.mindMapData } });
      return true;
    }
    return false;
  }

  // 批量更新节点样式
  batchUpdateNodeStyle(nodeIds, style) {
    nodeIds.forEach(nodeId => this.updateNodeStyle(nodeId, style));
  }

  // 切换节点展开/折叠
  toggleNodeExpanded(nodeId) {
    const node = this.findNodeById(nodeId);
    if (node) {
      node.expanded = !node.expanded;
      this.updateState({ mindMapData: { ...this.state.mindMapData } });
      return true;
    }
    return false;
  }

  // 移动节点
  moveNode(nodeId, newParentId, position = -1) {
    if (nodeId === 'root' || nodeId === newParentId) return false;

    const node = this.findNodeById(nodeId);
    const newParent = this.findNodeById(newParentId);
    const oldParent = this.findParentNode(nodeId);

    if (!node || !newParent || !oldParent) return false;

    // 从原父节点移除
    oldParent.children = oldParent.children.filter(n => n.id !== nodeId);

    // 添加到新父节点
    if (position >= 0 && position < newParent.children.length) {
      newParent.children.splice(position, 0, node);
    } else {
      newParent.children.push(node);
    }

    this.updateState({ mindMapData: { ...this.state.mindMapData } });
    return true;
  }

  // 选择节点
  selectNode(nodeId, multiple = false) {
    let selectedNodes = multiple 
      ? [...this.state.selectedNodes, nodeId]
      : [nodeId];
    
    // 去重
    selectedNodes = [...new Set(selectedNodes)];
    
    this.updateState({ selectedNodes });
  }

  // 取消选择节点
  deselectNode(nodeId) {
    this.updateState({
      selectedNodes: this.state.selectedNodes.filter(id => id !== nodeId)
    });
  }

  // 清空选择
  clearSelection() {
    this.updateState({ selectedNodes: [] });
  }

  // 切换节点选择
  toggleNodeSelection(nodeId) {
    if (this.state.selectedNodes.includes(nodeId)) {
      this.deselectNode(nodeId);
    } else {
      this.selectNode(nodeId, true);
    }
  }

  // 设置主题
  setTheme(theme) {
    this.updateState({ theme });
  }

  // 更新连接线样式
  updateConnectionStyle(style) {
    this.updateState({
      connectionStyle: { ...this.state.connectionStyle, ...style }
    });
  }

  // 更新画布状态
  updateCanvas(canvasState) {
    this.updateState({ canvas: { ...this.state.canvas, ...canvasState } });
  }

  // 一键居中
  centerCanvas() {
    this.updateState({
      canvas: {
        ...this.state.canvas,
        offsetX: 0,
        offsetY: 0,
        scale: 1
      }
    });
  }

  // 获取所有节点
  getAllNodes(currentNode = this.state.mindMapData) {
    let nodes = [currentNode];
    currentNode.children.forEach(child => {
      nodes = nodes.concat(this.getAllNodes(child));
    });
    return nodes;
  }
}

// 导出单例实例
export default new MindMapStore();