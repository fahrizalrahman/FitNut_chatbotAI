class ChatApp {
    constructor() {
        this.currentChatId = null;
        this.conversation = [];
        this.chats = this.loadFromStorage();
        this.isOpen = false;
        this.isHistoryOpen = false;
        
        this.chatWindow = document.getElementById('chat-window');
        this.chatBox = document.getElementById('chat-box-widget');
        this.historyPanel = document.getElementById('history-panel');
        this.historyList = document.getElementById('history-list-widget');
        this.input = document.getElementById('user-input-widget');
        this.notificationDot = document.getElementById('notification-dot');
        
        this.init();
    }
    
    init() {
        // Mobile nav toggle
        document.getElementById('nav-toggle').addEventListener('click', () => {
            document.getElementById('nav-links').classList.toggle('open');
        });
        
        // Navbar scroll effect
        window.addEventListener('scroll', () => {
            const navbar = document.getElementById('navbar');
            if (window.scrollY > 50) {
                navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
            } else {
                navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.05)';
            }
        });
        
        // Close notification after first open
        if (this.chats.length === 0) {
            this.notificationDot.classList.add('show');
        }
        
        this.renderHistory();
        this.startNewChat();
    }
    
    // ─── STORAGE ───
    loadFromStorage() {
        try {
            const data = localStorage.getItem('fitnut_chats_v2');
            return data ? JSON.parse(data) : [];
        } catch {
            return [];
        }
    }
    
    saveToStorage() {
        localStorage.setItem('fitnut_chats_v2', JSON.stringify(this.chats));
    }
    
    // ─── UI TOGGLES ───
    toggleChat() {
        this.isOpen = !this.isOpen;
        this.chatWindow.classList.toggle('open', this.isOpen);
        this.notificationDot.classList.remove('show');
        
        if (this.isOpen) {
            setTimeout(() => this.input.focus(), 300);
        }
    }
    
    toggleHistory() {
        this.isHistoryOpen = !this.isHistoryOpen;
        this.historyPanel.classList.toggle('open', this.isHistoryOpen);
    }
    
    // ─── CHAT MANAGEMENT ───
    startNewChat() {
        const id = Date.now().toString();
        const newChat = {
            id,
            title: 'Chat Baru',
            timestamp: new Date().toISOString(),
            messages: []
        };
        
        this.chats.unshift(newChat);
        this.saveToStorage();
        this.loadChat(id);
        this.renderHistory();
    }
    
    loadChat(id) {
        const chat = this.chats.find(c => c.id === id);
        if (!chat) return;
        
        this.currentChatId = id;
        this.conversation = [...chat.messages];
        
        this.renderMessages();
        this.renderHistory();
        if (this.isHistoryOpen) this.toggleHistory();
    }
    
    deleteChat(e, id) {
        e.stopPropagation();
        if (!confirm('Hapus chat ini?')) return;
        
        this.chats = this.chats.filter(c => c.id !== id);
        this.saveToStorage();
        
        if (this.currentChatId === id) {
            this.chats.length > 0 ? this.loadChat(this.chats[0].id) : this.startNewChat();
        } else {
            this.renderHistory();
        }
    }
    
    updateChatTitle(firstMessage) {
        const chat = this.chats.find(c => c.id === this.currentChatId);
        if (chat && chat.title === 'Chat Baru') {
            chat.title = firstMessage.length > 30 ? firstMessage.substring(0, 30) + '...' : firstMessage;
            this.saveToStorage();
            this.renderHistory();
        }
    }
    
    // ─── RENDERING ───
    renderHistory() {
        this.historyList.innerHTML = '';
        
        if (this.chats.length === 0) {
            this.historyList.innerHTML = '<div style="padding: 20px; text-align: center; color: #999; font-size: 0.85rem;">Belum ada riwayat</div>';
            return;
        }
        
        this.chats.forEach(chat => {
            const item = document.createElement('div');
            item.className = `history-item-widget ${chat.id === this.currentChatId ? 'active' : ''}`;
            item.onclick = () => this.loadChat(chat.id);
            
            const date = new Date(chat.timestamp).toLocaleDateString('id-ID', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
            });
            
            item.innerHTML = `
                <div class="history-item-title">${this.escapeHtml(chat.title)}</div>
                <div class="history-item-date">${date}</div>
                <button class="history-delete-btn" title="Hapus">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            
            item.querySelector('.history-delete-btn').onclick = (e) => this.deleteChat(e, chat.id);
            this.historyList.appendChild(item);
        });
    }
    
    renderMessages() {
        this.chatBox.innerHTML = '';
        
        if (this.conversation.length === 0) {
            this.chatBox.innerHTML = `
                <div class="welcome-chat">
                    <div class="welcome-chat-icon">🥗</div>
                    <h4>Halo! Saya FitNut AI</h4>
                    <p>Asisten gizi dan kebugaran profesional Anda. Ada yang bisa saya bantu?</p>
                </div>
            `;
            return;
        }
        
        this.conversation.forEach(msg => {
            this.appendMessageToDOM(msg.role === 'user' ? 'user' : 'bot', msg.text);
        });
    }
    
    appendMessageToDOM(role, text) {
        const div = document.createElement('div');
        div.classList.add('message-widget');
        div.classList.add(role === 'user' ? 'user-message-widget' : 'bot-message-widget');
        
        if (role === 'bot') {
            div.innerHTML = marked.parse(text);
        } else {
            div.textContent = text;
        }
        
        this.chatBox.appendChild(div);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // ─── MESSAGE HANDLING ───
    async handleSubmit(e) {
        e.preventDefault();
        
        const userMessage = this.input.value.trim();
        if (!userMessage) return;
        
        // Update title jika pesan pertama
        const chat = this.chats.find(c => c.id === this.currentChatId);
        if (chat && chat.messages.filter(m => m.role === 'user').length === 0) {
            this.updateChatTitle(userMessage);
        }
        
        // Tampilkan user message
        this.appendMessageToDOM('user', userMessage);
        this.input.value = '';
        this.conversation.push({ role: 'user', text: userMessage });
        
        // Simpan
        chat.messages = [...this.conversation];
        this.saveToStorage();
        
        // Loading
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'message-widget bot-message-widget loading-widget';
        loadingDiv.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sedang mengetik...';
        loadingDiv.id = 'loading-widget';
        this.chatBox.appendChild(loadingDiv);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
        
        try {
            const response = await fetch('http://localhost:3000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversation: this.conversation })
            });
            
            const loading = document.getElementById('loading-widget');
            if (loading) loading.remove();
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json();
            
            this.appendMessageToDOM('bot', data.result);
            this.conversation.push({ role: 'model', text: data.result });
            
            chat.messages = [...this.conversation];
            this.saveToStorage();
            
       } catch (error) {
    const loading = document.getElementById('loading-widget');
    if (loading) loading.remove();
    
    console.error('Error:', error);
    
    let errorMsg;
    if (error.message.includes('429') || error.message.includes('Too Many Requests')) {
        errorMsg = '⏳ Server AI sedang sibuk (terlalu banyak permintaan). Silakan tunggu 10-20 detik, lalu coba kirim ulang.';
    } else if (error.message.includes('503')) {
        errorMsg = '😅 Server AI sedang overload. Mohon tunggu sebentar ya!';
    } else {
        errorMsg = 'Maaf, terjadi kesalahan koneksi. Pastikan server berjalan di port 3000.';
    }
        
    this.appendMessageToDOM('bot', errorMsg);
}
    }
}

// Inisialisasi
const chatApp = new ChatApp();