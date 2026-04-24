// ========== STORAGE MANAGEMENT ==========
// Key untuk menyimpan data di localStorage
const STORAGE_KEY = 'sipencat_transactions';
const DELETED_KEY = 'sipencat_deleted_transactions';

// Fungsi untuk mengambil semua transaksi
function getTransactions() {
    const transactions = localStorage.getItem(STORAGE_KEY);
    return transactions ? JSON.parse(transactions) : [];
}

// Fungsi untuk menyimpan transaksi
function saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Fungsi untuk mengambil transaksi yang dihapus
function getDeletedTransactions() {
    const deleted = localStorage.getItem(DELETED_KEY);
    return deleted ? JSON.parse(deleted) : [];
}

// Fungsi untuk menyimpan transaksi yang dihapus
function saveDeletedTransactions(deletedTransactions) {
    localStorage.setItem(DELETED_KEY, JSON.stringify(deletedTransactions));
}

// ========== FORMATTERS ==========
// Format angka ke Rupiah
function formatRupiah(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
}

// Format tanggal untuk display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

// ========== INDEX PAGE FUNCTIONS ==========
// Fungsi untuk menampilkan daftar transaksi di halaman utama
function displayTransactions(transactions = null) {
    const transactionList = document.getElementById('transactionList');
    if (!transactionList) return;

    // Jika tidak ada parameter, ambil semua transaksi
    if (!transactions) {
        transactions = getTransactions();
    }

    // Urutkan berdasarkan tanggal terbaru
    transactions.sort((a, b) => new Date(b.dateISO) - new Date(a.dateISO));

    if (transactions.length === 0) {
        transactionList.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #999;">
                <i class="fas fa-receipt" style="font-size: 48px; margin-bottom: 16px;"></i>
                <p>Belum ada transaksi</p>
                <p style="font-size: 12px;">Tekan tombol Menerima atau Membayar untuk memulai</p>
            </div>
        `;
        updateSummary(transactions);
        return;
    }

    let html = '';
    transactions.forEach(trans => {
        const isIncome = trans.type === 'pemasukan';
        const amountFormatted = formatRupiah(trans.jumlah);
        
        html += `
            <div class="transaction-card" data-id="${trans.id}">
                <div class="transaction-date">${trans.tanggal} • ${trans.jam}</div>
                <div class="transaction-details">
                    <span class="${isIncome ? 'income' : 'expense'}">
                        ${isIncome ? '+' : '-'} ${amountFormatted}
                    </span>
                    <button class="delete-transaction-btn" data-id="${trans.id}" style="background: none; border: none; color: #999; cursor: pointer; padding: 4px 8px;">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
                <div class="transaction-desc">${trans.nama} ${trans.keterangan !== '-' ? '• ' + trans.keterangan : ''}</div>
            </div>
        `;
    });

    transactionList.innerHTML = html;
    updateSummary(transactions);

    // Tambahkan event listener untuk tombol hapus
    document.querySelectorAll('.delete-transaction-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteTransaction(id);
        });
    });
}

// Fungsi untuk menghapus transaksi
function deleteTransaction(id) {
    if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
        let transactions = getTransactions();
        const deletedTransaction = transactions.find(t => t.id === id);
        
        if (deletedTransaction) {
            // Hapus dari transaksi aktif
            transactions = transactions.filter(t => t.id !== id);
            saveTransactions(transactions);
            
            // Simpan ke riwayat terhapus
            const deletedTransactions = getDeletedTransactions();
            deletedTransaction.deletedAt = new Date().toISOString();
            deletedTransactions.push(deletedTransaction);
            saveDeletedTransactions(deletedTransactions);
            
            // Refresh tampilan
            displayTransactions();
            
            // Tampilkan notifikasi
            showNotification('Transaksi berhasil dihapus', 'success');
        }
    }
}

// Fungsi untuk update ringkasan (total menerima, total membayar, saldo)
function updateSummary(transactions) {
    const totalTerimaEl = document.getElementById('totalTerima');
    const totalBayarEl = document.getElementById('totalBayar');
    const saldoEl = document.getElementById('saldo');
    
    if (!totalTerimaEl) return;
    
    let totalTerima = 0;
    let totalBayar = 0;
    
    transactions.forEach(trans => {
        if (trans.type === 'pemasukan') {
            totalTerima += trans.jumlah;
        } else if (trans.type === 'pengeluaran') {
            totalBayar += trans.jumlah;
        }
    });
    
    const saldo = totalTerima - totalBayar;
    
    totalTerimaEl.textContent = formatRupiah(totalTerima);
    totalBayarEl.textContent = formatRupiah(totalBayar);
    saldoEl.textContent = formatRupiah(saldo);
    
    // Warna saldo (positif hijau, negatif merah)
    if (saldo >= 0) {
        saldoEl.style.color = '#4CAF50';
    } else {
        saldoEl.style.color = '#f44336';
    }
}

// Fungsi filter transaksi
function filterTransactions(filter) {
    let transactions = getTransactions();
    
    if (filter === 'pemasukan') {
        transactions = transactions.filter(t => t.type === 'pemasukan');
    } else if (filter === 'pengeluaran') {
        transactions = transactions.filter(t => t.type === 'pengeluaran');
    }
    
    displayTransactions(transactions);
    
    // Update active state pada filter chip
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
        if (chip.dataset.filter === filter) {
            chip.classList.add('active');
        }
    });
}

// ========== MENU PAGE FUNCTIONS ==========
// Fungsi untuk menampilkan riwayat transaksi yang dihapus
function displayDeletedTransactions() {
    const contentBody = document.getElementById('contentBody');
    if (!contentBody) return;
    
    const deletedTransactions = getDeletedTransactions();
    
    if (deletedTransactions.length === 0) {
        contentBody.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #999;">
                <i class="fas fa-trash-alt" style="font-size: 48px; margin-bottom: 16px;"></i>
                <p>Belum ada transaksi yang dihapus</p>
            </div>
        `;
        return;
    }
    
    // Urutkan berdasarkan waktu penghapusan terbaru
    deletedTransactions.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
    
    let html = '<div class="deleted-transactions">';
    deletedTransactions.forEach(trans => {
        const isIncome = trans.type === 'pemasukan';
        const amountFormatted = formatRupiah(trans.jumlah);
        const deletedDate = new Date(trans.deletedAt).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <div class="deleted-card">
                <div class="deleted-date">Dihapus pada: ${deletedDate}</div>
                <div class="deleted-date">Tanggal transaksi: ${trans.tanggal} • ${trans.jam}</div>
                <div class="deleted-desc">${trans.nama}</div>
                <div class="deleted-amount ${isIncome ? 'income' : 'expense'}">
                    ${isIncome ? '+' : '-'} ${amountFormatted}
                </div>
                <div class="deleted-desc" style="font-size: 12px; color: #999;">${trans.keterangan !== '-' ? trans.keterangan : ''}</div>
            </div>
        `;
    });
    html += '</div>';
    html += '<p class="info-note">*Data yang dihapus akan tersimpan di sini. Hapus riwayat dengan membersihkan data browser.</p>';
    
    contentBody.innerHTML = html;
}

// ========== NOTIFICATION ==========
function showNotification(message, type = 'info') {
    // Cek apakah elemen notifikasi sudah ada
    let notification = document.querySelector('.custom-notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.className = 'custom-notification';
        document.body.appendChild(notification);
        
        // Tambahkan style untuk notifikasi
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-size: 14px;
            z-index: 1000;
            opacity: 0;
            transition: opacity 0.3s ease;
            pointer-events: none;
        `;
    }
    
    // Set warna berdasarkan tipe
    if (type === 'success') {
        notification.style.backgroundColor = '#4CAF50';
    } else if (type === 'error') {
        notification.style.backgroundColor = '#f44336';
    } else {
        notification.style.backgroundColor = '#2196F3';
    }
    
    notification.textContent = message;
    notification.style.opacity = '1';
    
    setTimeout(() => {
        notification.style.opacity = '0';
    }, 3000);
}

// ========== SIDEBAR TOGGLE (untuk mobile) ==========
function initSidebarToggle() {
    const menuButton = document.getElementById('menuButton');
    const sidebar = document.getElementById('sidebar');
    const closeMenuBtn = document.getElementById('closeMenuBtn');
    
    if (menuButton && sidebar) {
        menuButton.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }
    
    if (closeMenuBtn && sidebar) {
        closeMenuBtn.addEventListener('click', () => {
            sidebar.classList.remove('open');
        });
    }
    
    // Klik di luar sidebar untuk menutup (mobile)
    if (sidebar) {
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 480 && sidebar.classList.contains('open')) {
                if (!sidebar.contains(e.target) && !menuButton?.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }
}

// ========== SEARCH FUNCTION ==========
function initSearch() {
    const searchButton = document.getElementById('searchButton');
    if (searchButton) {
        searchButton.addEventListener('click', () => {
            const keyword = prompt('Cari transaksi (masukkan nama atau keterangan):');
            if (keyword && keyword.trim()) {
                const transactions = getTransactions();
                const filtered = transactions.filter(t => 
                    t.nama.toLowerCase().includes(keyword.toLowerCase()) ||
                    t.keterangan.toLowerCase().includes(keyword.toLowerCase())
                );
                displayTransactions(filtered);
                
                if (filtered.length === 0) {
                    showNotification('Tidak ditemukan transaksi dengan kata kunci tersebut', 'info');
                } else {
                    showNotification(`Ditemukan ${filtered.length} transaksi`, 'success');
                }
            }
        });
    }
}

// ========== INITIALIZE ALL PAGES ==========
document.addEventListener('DOMContentLoaded', () => {
    // Inisialisasi sidebar toggle
    initSidebarToggle();
    
    // Inisialisasi search
    initSearch();
    
    // Deteksi halaman saat ini berdasarkan URL atau elemen yang ada
    const currentPage = window.location.pathname.split('/').pop();
    
    // Halaman Index
    if (currentPage === 'index.html' || currentPage === '' || currentPage === '/') {
        // Tampilkan semua transaksi
        displayTransactions();
        
        // Inisialisasi filter chips
        const filterSemua = document.getElementById('filterSemua');
        if (filterSemua) {
            filterSemua.addEventListener('click', () => displayTransactions());
        }
        
        // Tombol Menerima dan Membayar sudah di-handle di HTML masing-masing
    }
    
    // Halaman Menu
    if (currentPage === 'menu.html') {
        // Inisialisasi menu transaksi yang dihapus
        const transaksiHapusMenu = document.getElementById('transaksiHapusMenu');
        if (transaksiHapusMenu) {
            // Event handler sudah ada di menu.html, tapi kita tambahkan untuk memuat data
            const originalClick = transaksiHapusMenu.onclick;
            transaksiHapusMenu.addEventListener('click', () => {
                displayDeletedTransactions();
            });
        }
    }
    
    // Halaman Form Pemasukan & Pengeluaran
    if (currentPage === 'pemasukkan.html' || currentPage === 'pengeluaran.html') {
        // Validasi input jumlah uang tidak boleh negatif
        const jumlahInput = document.getElementById('jumlahUang');
        if (jumlahInput) {
            jumlahInput.addEventListener('input', (e) => {
                if (parseFloat(e.target.value) < 0) {
                    e.target.value = 0;
                }
            });
        }
    }
});

// ========== EXPORT FUNCTIONS FOR GLOBAL USE ==========
// (Untuk dipanggil dari HTML jika diperlukan)
window.sipencat = {
    getTransactions,
    saveTransactions,
    deleteTransaction,
    formatRupiah,
    showNotification
};

