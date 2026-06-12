/**
 * 手牌交互管理
 * 处理选牌、出牌等交互
 */
export class HandCards {
  constructor() {
    this.container = document.getElementById('hand-cards');
    this.selectedCardIds = new Set();
    this.onCardClick = null;
    this.onSelectionChange = null;
  }

  /**
   * 渲染手牌
   */
  render(cards) {
    if (!this.container) return;

    this.container.innerHTML = '';
    this.selectedCardIds.clear();

    if (!cards || cards.length === 0) return;

    for (const card of cards) {
      const cardEl = card.toHTMLElement();
      cardEl.dataset.cardId = card.id;

      // 绑定点击事件
      cardEl.addEventListener('click', (e) => {
        this.handleCardClick(card, cardEl, e);
      });

      this.container.appendChild(cardEl);
    }
  }

  /**
   * 处理牌点击
   */
  handleCardClick(card, cardEl, event) {
    event.stopPropagation();

    const cardId = card.id;

    if (this.selectedCardIds.has(cardId)) {
      this.selectedCardIds.delete(cardId);
      cardEl.classList.remove('selected');
      card.selected = false;
    } else {
      this.selectedCardIds.add(cardId);
      cardEl.classList.add('selected');
      card.selected = true;
    }

    if (this.onSelectionChange) {
      this.onSelectionChange(Array.from(this.selectedCardIds));
    }
  }

  /**
   * 设置选中的牌
   */
  setSelected(cardIds) {
    this.selectedCardIds = new Set(cardIds);

    // 更新UI
    const cardEls = this.container.querySelectorAll('.card');
    cardEls.forEach(el => {
      const id = el.dataset.cardId;
      if (this.selectedCardIds.has(id)) {
        el.classList.add('selected');
      } else {
        el.classList.remove('selected');
      }
    });

    if (this.onSelectionChange) {
      this.onSelectionChange(Array.from(this.selectedCardIds));
    }
  }

  /**
   * 获取选中的牌ID
   */
  getSelectedIds() {
    return Array.from(this.selectedCardIds);
  }

  /**
   * 清除选择
   */
  clearSelection() {
    this.selectedCardIds.clear();

    const cardEls = this.container.querySelectorAll('.card');
    cardEls.forEach(el => {
      el.classList.remove('selected');
    });

    if (this.onSelectionChange) {
      this.onSelectionChange([]);
    }
  }

  /**
   * 移除已出的牌
   */
  removePlayedCards(cardIds) {
    const cardEls = this.container.querySelectorAll('.card');
    cardEls.forEach(el => {
      if (cardIds.includes(el.dataset.cardId)) {
        el.remove();
      }
    });

    // 从选中集合移除
    for (const id of cardIds) {
      this.selectedCardIds.delete(id);
    }
  }

  /**
   * 更新手牌 (重新渲染)
   */
  update(cards) {
    this.render(cards);
  }

  /**
   * 启用/禁用交互
   */
  setEnabled(enabled) {
    if (!this.container) return;

    const cardEls = this.container.querySelectorAll('.card');
    cardEls.forEach(el => {
      if (enabled) {
        el.classList.remove('disabled');
        el.style.pointerEvents = 'auto';
      } else {
        el.classList.add('disabled');
        el.style.pointerEvents = 'none';
      }
    });
  }

  /**
   * 高亮提示的牌
   */
  highlightCards(cardIds) {
    const cardEls = this.container.querySelectorAll('.card');
    cardEls.forEach(el => {
      const id = el.dataset.cardId;
      if (cardIds.includes(id)) {
        el.style.animation = 'pulse 0.5s ease-in-out 2';
        setTimeout(() => {
          el.style.animation = '';
        }, 1000);
      }
    });
  }
}
