const template = document.createElement('template');

template.innerHTML = `
  <style>
    :host {
      --enter-chat-width: 300px;
      --enter-chat-height: 300px;
      --enter-chat-button-bg: #111827;
      --enter-chat-button-color: #ffffff;
      --enter-chat-button-border: 0;
      --enter-chat-button-radius: 999px;
      --enter-chat-button-padding: 0.85rem 1.4rem;
      --enter-chat-button-font: 600 1rem/1.1 system-ui, sans-serif;
      --enter-chat-button-shadow: 0 10px 30px rgba(17, 24, 39, 0.18);
      display: inline-block;
      inline-size: var(--enter-chat-width);
      block-size: var(--enter-chat-height);
    }

    .stage {
      position: relative;
      inline-size: 100%;
      block-size: 100%;
      overflow: hidden;
    }

    button {
      position: absolute;
      inset-inline-start: 0;
      inset-block-start: 0;
      margin: 0;
      padding: var(--enter-chat-button-padding);
      border: var(--enter-chat-button-border);
      border-radius: var(--enter-chat-button-radius);
      background: var(--enter-chat-button-bg);
      color: var(--enter-chat-button-color);
      font: var(--enter-chat-button-font);
      box-shadow: var(--enter-chat-button-shadow);
      cursor: pointer;
      transition:
        transform 240ms ease-out,
        box-shadow 240ms ease-out,
        background-color 240ms ease-out,
        color 240ms ease-out;
      will-change: transform;
    }

    button:hover {
      box-shadow: 0 14px 36px rgba(17, 24, 39, 0.24);
    }
  </style>
  <div class="stage">
    <button type="button" part="button">Enter Chat</button>
  </div>
`;

class EnterChat extends HTMLElement {
  static get observedAttributes() {
    return ['viewbox'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
    this.stage = this.shadowRoot.querySelector('.stage');
    this.button = this.shadowRoot.querySelector('button');
    this.pointerThreshold = 110;
    this.position = { x: 0, y: 0 };
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.resizeObserver = new ResizeObserver(() => this.resetPosition());
  }

  connectedCallback() {
    this.applyViewBox();
    this.stage.addEventListener('pointermove', this.handlePointerMove);
    this.stage.addEventListener('pointerleave', this.handlePointerLeave);
    this.resizeObserver.observe(this.stage);
    requestAnimationFrame(() => this.resetPosition());
  }

  disconnectedCallback() {
    this.stage.removeEventListener('pointermove', this.handlePointerMove);
    this.stage.removeEventListener('pointerleave', this.handlePointerLeave);
    this.resizeObserver.disconnect();
  }

  attributeChangedCallback(name) {
    if (name === 'viewbox') {
      this.applyViewBox();
      this.resetPosition();
    }
  }

  applyViewBox() {
    const { width, height } = this.parseViewBox(this.getAttribute('viewbox'));
    this.style.setProperty('--enter-chat-width', `${width}px`);
    this.style.setProperty('--enter-chat-height', `${height}px`);
  }

  parseViewBox(value) {
    const fallback = { width: 300, height: 300 };
    if (!value) {
      return fallback;
    }

    const numbers = value.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];

    if (numbers.length >= 4) {
      return {
        width: Math.max(120, numbers[2]),
        height: Math.max(120, numbers[3])
      };
    }

    if (numbers.length === 2) {
      return {
        width: Math.max(120, numbers[0]),
        height: Math.max(120, numbers[1])
      };
    }

    if (numbers.length === 1) {
      const size = Math.max(120, numbers[0]);
      return { width: size, height: size };
    }

    return fallback;
  }

  resetPosition() {
    const stageRect = this.stage.getBoundingClientRect();
    const buttonRect = this.button.getBoundingClientRect();
    const maxX = Math.max(stageRect.width - buttonRect.width, 0);
    const maxY = Math.max(stageRect.height - buttonRect.height, 0);

    this.position = {
      x: maxX / 2,
      y: maxY / 2
    };

    this.renderPosition();
  }

  handlePointerLeave() {
    this.resetPosition();
  }

  handlePointerMove(event) {
    const stageRect = this.stage.getBoundingClientRect();
    const buttonRect = this.button.getBoundingClientRect();
    const buttonCenterX = buttonRect.left + buttonRect.width / 2;
    const buttonCenterY = buttonRect.top + buttonRect.height / 2;
    const deltaX = buttonCenterX - event.clientX;
    const deltaY = buttonCenterY - event.clientY;
    const distance = Math.hypot(deltaX, deltaY);

    if (distance >= this.pointerThreshold) {
      return;
    }

    const angle = distance > 0 ? Math.atan2(deltaY, deltaX) : Math.random() * Math.PI * 2;
    const step = Math.max(10, (this.pointerThreshold - distance) * 0.35);
    const maxX = Math.max(stageRect.width - buttonRect.width, 0);
    const maxY = Math.max(stageRect.height - buttonRect.height, 0);

    this.position = {
      x: this.clamp(this.position.x + Math.cos(angle) * step, 0, maxX),
      y: this.clamp(this.position.y + Math.sin(angle) * step, 0, maxY)
    };

    this.renderPosition();
  }

  renderPosition() {
    this.button.style.transform = `translate(${this.position.x}px, ${this.position.y}px)`;
  }

  clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
}

customElements.define('enter-chat', EnterChat);
