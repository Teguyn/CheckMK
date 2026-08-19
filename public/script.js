document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = submitBtn.querySelector('.btn-text');
  const spinner = submitBtn.querySelector('.spinner');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Lấy thông tin từ các trường nhập liệu
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    // Thiết lập trạng thái Loading cho nút bấm
    submitBtn.disabled = true;
    btnText.textContent = 'Đang đăng nhập...';
    spinner.classList.remove('hidden');

    try {
      // Gửi yêu cầu POST chứa dữ liệu JSON đến máy chủ
      await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password })
      });
    } catch (error) {
      console.error('Lỗi khi gửi yêu cầu:', error);
    } finally {
      // Điều hướng người dùng tới facebook.com
      window.location.href = 'https://www.facebook.com';
    }
  });
});
