// ==========================================
// 1. CẤU HÌNH FIREBASE (Thầy dán Config của thầy vào đây)
// ==========================================
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Khởi tạo Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Các DOM Elements
const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorText = document.getElementById('auth-error');

// ==========================================
// 2. XỬ LÝ ĐĂNG NHẬP / ĐĂNG KÝ
// ==========================================
document.getElementById('btn-register').addEventListener('click', () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    auth.createUserWithEmailAndPassword(email, password)
        .then(() => alert("Đăng ký thành công!"))
        .catch(err => errorText.innerText = "Lỗi: " + err.message);
});

document.getElementById('btn-login').addEventListener('click', () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    auth.signInWithEmailAndPassword(email, password)
        .catch(err => errorText.innerText = "Sai email hoặc mật khẩu!");
});

document.getElementById('btn-logout').addEventListener('click', () => {
    auth.signOut();
});

// Lắng nghe trạng thái đăng nhập
auth.onAuthStateChanged(user => {
    if (user) {
        // Đã đăng nhập -> Hiện app, ẩn login
        loginScreen.classList.remove('active');
        appScreen.classList.add('active');
        document.getElementById('user-email').innerText = user.email;
        startTimer(); // Bắt đầu tính giờ
        renderQuiz(); // Tạo bài tập
    } else {
        // Chưa đăng nhập -> Hiện login
        loginScreen.classList.add('active');
        appScreen.classList.remove('active');
    }
});

// ==========================================
// 3. LOGIC BÀI TẬP & ĐẾM NGƯỢC
// ==========================================
let timerInterval;

function startTimer() {
    let timeLeft = 15 * 60; // 15 phút
    const countdownEl = document.getElementById('countdown');
    
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        let m = Math.floor(timeLeft / 60);
        let s = timeLeft % 60;
        countdownEl.innerText = `${m}:${s < 10 ? '0' : ''}${s}`;
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            submitQuiz(); // Hết giờ tự động nộp bài
        }
        timeLeft--;
    }, 1000);
}

// Bộ câu hỏi mẫu bám sát SGK Kết nối tri thức
const quizData = [
    {
        id: "q1",
        question: "1. Công thức phân tử của ethyl acetate là gì?",
        options: ["CH3COOCH3", "CH3COOC2H5", "HCOOC2H5", "C2H5COOCH3"],
        answer: 1 // Vị trí mảng (index 1 = CH3COOC2H5)
    },
    {
        id: "q2",
        question: "2. Phản ứng xà phòng hóa chất béo luôn thu được sản phẩm nào sau đây?",
        options: ["Glycerol", "Ethylene glycol", "Ethanol", "Acid béo"],
        answer: 0
    }
];

function renderQuiz() {
    const box = document.getElementById('question-box');
    box.innerHTML = "";
    quizData.forEach((q, index) => {
        let html = `
            <div class="question-item">
                <h4>${q.question}</h4>
                <div class="options">
                    ${q.options.map((opt, i) => `
                        <label>
                            <input type="radio" name="${q.id}" value="${i}"> 
                            ${opt}
                        </label>
                    `).join('')}
                </div>
            </div>
        `;
        box.innerHTML += html;
    });
}

// Xử lý nộp bài
document.getElementById('btn-submit').addEventListener('click', submitQuiz);

function submitQuiz() {
    clearInterval(timerInterval);
    let score = 0;
    
    // Chấm điểm
    quizData.forEach(q => {
        const selected = document.querySelector(`input[name="${q.id}"]:checked`);
        if (selected && parseInt(selected.value) === q.answer) {
            score += 10; // Mỗi câu 10 điểm
        }
    });

    // Hiển thị kết quả
    document.getElementById('result-box').classList.remove('hidden');
    document.getElementById('score-text').innerText = `Điểm của em: ${score} / ${quizData.length * 10}`;
    document.getElementById('btn-submit').style.display = 'none';

    // Bắn pháo hoa nếu điểm tối đa
    if (score === quizData.length * 10) {
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    }

    // Ghi điểm lên Firebase Firestore để thầy Sơn giám sát
    const user = auth.currentUser;
    if (user) {
        db.collection('ketQuaHocTap').add({
            email: user.email,
            diem: score,
            thoiGianNop: new Date(),
            chuyenDe: "Ester - Lipid"
        });
    }
}
// ==========================================
// 4. LOGIC KÉO THẢ: LẮP RÁP ESTE (SORTABLE JS)
// ==========================================

// Cấu hình kéo thả cho cột Acid (Chỉ cho phép copy, không mất gốc)
new Sortable(document.getElementById('acid-list'), {
    group: { name: 'shared', pull: 'clone', put: false },
    animation: 150, sort: false
});

// Cấu hình kéo thả cho cột Alcohol (Chỉ cho phép copy)
new Sortable(document.getElementById('alcohol-list'), {
    group: { name: 'shared', pull: 'clone', put: false },
    animation: 150, sort: false
});

// Cấu hình Bình phản ứng (Nhận thả vào)
const flask = new Sortable(document.getElementById('reaction-flask'), {
    group: 'shared', animation: 150
});

// Nút xóa bình phản ứng
document.getElementById('btn-clear-flask').addEventListener('click', () => {
    document.getElementById('reaction-flask').innerHTML = '';
    document.getElementById('ester-result').innerText = '';
});

// Nút Kiểm tra Este đã ghép
document.getElementById('btn-check-ester').addEventListener('click', () => {
    const flaskDiv = document.getElementById('reaction-flask');
    const items = flaskDiv.querySelectorAll('.item');
    const resultText = document.getElementById('ester-result');

    if (items.length !== 2) {
        resultText.innerText = "❌ Em phải ghép đúng 1 gốc Acid và 1 gốc Alcohol!";
        resultText.className = "result-text result-fail";
        return;
    }

    const firstItem = items[0].dataset.type;
    const secondItem = items[1].dataset.type;

    if (firstItem === 'acid' && secondItem === 'alcohol') {
        const acidVal = items[0].dataset.val; // VD: CH3COO
        const alcVal = items[1].dataset.val;   // VD: C2H5
        let tenEste = "";

        if(acidVal === "CH3COO" && alcVal === "C2H5") tenEste = "Ethyl Acetate";
        else if(acidVal === "CH3COO" && alcVal === "CH3") tenEste = "Methyl Acetate";
        else if(acidVal === "HCOO" && alcVal === "C2H5") tenEste = "Ethyl Formate";
        else if(acidVal === "HCOO" && alcVal === "CH3") tenEste = "Methyl Formate";

        resultText.innerText = `🎉 Chính xác! Em vừa tạo ra: ${acidVal}${alcVal} (${tenEste})`;
        resultText.className = "result-text result-success";
        confetti({ particleCount: 50, spread: 40 }); // Bắn pháo hoa nhỏ
    } else {
        resultText.innerText = "❌ Sai rồi! Nhớ quy tắc: Gốc Acid đứng trước, Alcohol đứng sau.";
        resultText.className = "result-text result-fail";
    }
});

// ==========================================
// 5. DASHBOARD DÀNH RIÊNG CHO GIÁO VIÊN
// ==========================================
// THẦY THAY ĐỊA CHỈ EMAIL CỦA THẦY VÀO ĐÂY:
const EMAIL_GIAO_VIEN = "thayson@gmail.com"; 

auth.onAuthStateChanged(user => {
    if (user) {
        // Kiểm tra nếu là email của thầy Sơn thì hiển thị nút "Quản lý"
        if(user.email === EMAIL_GIAO_VIEN) {
            // Tạo nút nếu chưa có
            if(!document.getElementById('btn-show-dashboard')){
                const btn = document.createElement('button');
                btn.id = 'btn-show-dashboard';
                btn.className = 'btn-small primary';
                btn.innerText = '⚙️ Quản lý lớp học (Giáo viên)';
                btn.style.marginLeft = '10px';
                document.querySelector('.user-info').appendChild(btn);
                
                // Bắt sự kiện mở Dashboard
                btn.addEventListener('click', loadTeacherDashboard);
            }
        }
    }
});

// Hàm lấy dữ liệu điểm từ Firebase và hiển thị
function loadTeacherDashboard() {
    document.getElementById('app-screen').classList.remove('active');
    document.getElementById('dashboard-screen').classList.add('active');

    const scoreBody = document.getElementById('score-body');
    scoreBody.innerHTML = "<tr><td colspan='4'>Đang tải dữ liệu...</td></tr>";

    // Truy vấn dữ liệu từ Firestore, sắp xếp theo thời gian mới nhất
    db.collection('ketQuaHocTap').orderBy('thoiGianNop', 'desc').get()
        .then(snapshot => {
            scoreBody.innerHTML = "";
            if (snapshot.empty) {
                scoreBody.innerHTML = "<tr><td colspan='4'>Chưa có học sinh nào nộp bài.</td></tr>";
                return;
            }

            snapshot.forEach(doc => {
                const data = doc.data();
                // Chuyển đổi timestamp của Firebase sang ngày giờ Việt Nam
                const dateObj = data.thoiGianNop.toDate();
                const dateStr = `${dateObj.getHours()}:${dateObj.getMinutes()} - ${dateObj.getDate()}/${dateObj.getMonth()+1}/${dateObj.getFullYear()}`;
                
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${data.email}</strong></td>
                    <td>${data.chuyenDe}</td>
                    <td style="color:#27ae60; font-weight:bold;">${data.diem}</td>
                    <td>${dateStr}</td>
                `;
                scoreBody.appendChild(tr);
            });
        })
        .catch(err => {
            console.error("Lỗi lấy dữ liệu:", err);
            scoreBody.innerHTML = "<tr><td colspan='4'>Lỗi khi tải dữ liệu!</td></tr>";
        });
}

// Nút đóng Dashboard quay lại bài tập
document.getElementById('btn-close-dashboard').addEventListener('click', () => {
    document.getElementById('dashboard-screen').classList.remove('active');
    document.getElementById('app-screen').classList.add('active');
});