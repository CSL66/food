// 转盘应用
class DinnerWheel {
    constructor() {
        this.wheel = document.getElementById('wheel');
        this.spinButton = document.getElementById('spinButton');
        this.resultDiv = document.getElementById('result');
        this.newOptionInput = document.getElementById('newOption');
        this.addOptionButton = document.getElementById('addOption');
        this.resetButton = document.getElementById('resetOptions');
        this.pointerRotator = document.getElementById('pointerRotator');

        // 默认选项
        this.defaultOptions = [
            '🍜 面条',
            '🍚 米饭',
            '🍔 汉堡',
            '🍕 披萨',
            '🍣 寿司',
            '🥗 沙拉',
            '🍖 烧烤',
            '🥟 饺子'
        ];

        this.options = [...this.defaultOptions];
        this.isSpinning = false;
        this.currentRotation = 0;

        this.init();
    }

    init() {
        this.spinButton.addEventListener('click', () => this.spin());
        this.addOptionButton.addEventListener('click', () => this.addOption());
        this.resetButton.addEventListener('click', () => this.resetOptions());
        this.newOptionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addOption();
            }
        });

        this.updateWheel();
    }

    spin() {
        if (this.isSpinning) return;

        this.isSpinning = true;
        this.spinButton.disabled = true;
        this.resultDiv.textContent = '转盘旋转中...';

        // 计算随机角度 (多转几圈 + 随机角度)
        const minSpins = 5; // 最少转5圈
        const maxSpins = 8; // 最多转8圈
        const spins = minSpins + Math.random() * (maxSpins - minSpins);
        const randomAngle = Math.random() * 360;
        const totalRotation = spins * 360 + randomAngle;

        this.currentRotation += totalRotation;

        // 根据圈数动态设置过渡时长，并应用旋转到指针（让指针转动，盘面静止）
        const baseDuration = 3; // 基础秒数
        const duration = baseDuration + (spins - minSpins); // spins=5->3s, 8->6s
        const easing = 'cubic-bezier(0.22, 1, 0.36, 1)'; // 由快到慢的 ease-out 风格

        if (this.pointerRotator) {
            this.pointerRotator.style.transition = `transform ${duration}s ${easing}`;
            // 强制回流以确保 transition 生效（在某些浏览器中必要）
            // eslint-disable-next-line no-unused-expressions
            this.pointerRotator.offsetWidth;
            this.pointerRotator.style.transform = `translate(-50%, -50%) rotate(${this.currentRotation}deg)`;
        } else {
            this.wheel.style.transition = `transform ${duration}s ${easing}`;
            // eslint-disable-next-line no-unused-expressions
            this.wheel.offsetWidth;
            this.wheel.style.transform = `rotate(${this.currentRotation}deg)`;
        }

        // 计算结果（指针旋转时以指针角度为准，选择与标签中心最近的扇区以避免对齐偏差）
        setTimeout(() => {
            const pointerAngle = ((this.currentRotation % 360) + 360) % 360; // 0-360，顺时针，从顶部开始
            const labels = Array.from(this.wheel.querySelectorAll('.wheel-label'));
            if (labels.length === this.options.length) {
                // 选择与指针角度差最小的标签
                let bestIndex = 0;
                let bestDiff = 360;
                const segmentAngleLocal = 360 / this.options.length;
                for (let i = 0; i < this.options.length; i++) {
                    const centerAngle = (i * segmentAngleLocal + segmentAngleLocal / 2) % 360;
                    let diff = Math.abs(((pointerAngle - centerAngle + 540) % 360) - 180); // 最小角差
                    diff = Math.abs(diff - 180);
                    if (diff < bestDiff) {
                        bestDiff = diff;
                        bestIndex = i;
                    }
                }

                this.resultDiv.textContent = `今晚吃：${this.options[bestIndex]} 🎉`;
            } else {
                // 兜底：按等分扇区计算
                const segmentAngle = 360 / this.options.length;
                const selectedIndex = Math.floor(pointerAngle / segmentAngle) % this.options.length;
                this.resultDiv.textContent = `今晚吃：${this.options[selectedIndex]} 🎉`;
            }

            this.isSpinning = false;
            this.spinButton.disabled = false;
        }, 4000); // 4秒后显示结果
    }

    addOption() {
        const newOption = this.newOptionInput.value.trim();
        if (!newOption) {
            alert('请输入食物选项！');
            return;
        }

        if (this.options.length >= 12) {
            alert('最多只能添加12个选项！');
            return;
        }

        // 添加emoji如果没有的话
        const optionWithEmoji = newOption.includes(' ') ? newOption : `🍽️ ${newOption}`;
        this.options.push(optionWithEmoji);

        this.newOptionInput.value = '';
        this.updateWheel();
        this.showMessage('选项已添加！');
    }

    resetOptions() {
        this.options = [...this.defaultOptions];
        this.updateWheel();
        this.resultDiv.textContent = '';
        this.showMessage('已重置为默认选项！');
    }

    updateWheel() {
        // 使用 conic-gradient 渲染完整圆盘，并在圆周上放置标签
        // 颜色池
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7dc6f', '#bb8fce', '#85c1e9', '#f8c471', '#82e0aa'];
        const len = this.options.length;

        // 生成渐变（用度数明确每个扇区范围），从顶部开始对齐
        const segmentAngle = 360 / len;
        const stops = [];
        for (let i = 0; i < len; i++) {
            const startDeg = i * segmentAngle;
            const endDeg = (i + 1) * segmentAngle;
            stops.push(`${colors[i % colors.length]} ${startDeg}deg ${endDeg}deg`);
        }
        // 从顶部（-90deg）开始与标签对齐
        this.wheel.style.background = `conic-gradient(from -90deg, ${stops.join(',')})`;

        // 清除旧标签
        const oldLabels = this.wheel.querySelectorAll('.wheel-label');
        oldLabels.forEach(l => l.remove());

        // 创建标签，放在圆周上
        const rect = this.wheel.getBoundingClientRect();
        const radius = rect.width / 2;
        const labelRadius = radius * 0.68; // 标签距离圆心的距离
        for (let i = 0; i < len; i++) {
            const centerAngle = i * segmentAngle + segmentAngle / 2; // 从0开始（顶部为0）
            const angle = centerAngle - 90; // 转为以顶部为0的角度
            const rad = angle * Math.PI / 180;
            const x = radius + Math.cos(rad) * labelRadius;
            const y = radius + Math.sin(rad) * labelRadius;

            const label = document.createElement('div');
            label.className = 'wheel-label';
            label.textContent = this.options[i];
            label.style.left = `${x}px`;
            label.style.top = `${y}px`;
            // 让文字朝外，可调整为水平显示：rotate(angle + 90)
            label.style.transform = `translate(-50%, -50%) rotate(${angle + 90}deg)`;
            // 存储中心角，便于后续精确匹配
            label.dataset.centerAngle = centerAngle;
            this.wheel.appendChild(label);
        }
    }

    showMessage(message) {
        const originalText = this.resultDiv.textContent;
        this.resultDiv.textContent = message;
        setTimeout(() => {
            if (this.resultDiv.textContent === message) {
                this.resultDiv.textContent = originalText;
            }
        }, 2000);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new DinnerWheel();
});
